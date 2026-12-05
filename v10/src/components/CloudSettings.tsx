import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { cloudConfigured, getSupabase } from '../lib/supabase';

type CloudSettingsProps = { data: unknown; onReplace: (data: unknown) => void };

function isWorkspace(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return Array.isArray(record.tasks) && Array.isArray(record.pages) &&
    Array.isArray(record.projects) && Array.isArray(record.entries);
}

export default function CloudSettings({ data, onReplace }: CloudSettingsProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [cloudExists, setCloudExists] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [remoteChanged, setRemoteChanged] = useState(false);

  useEffect(() => {
    if (!cloudConfigured) return;
    const supabase = getSupabase();
    supabase.auth.getSession().then(({ data: result, error }) => {
      if (error) setMessage(error.message);
      setSession(result.session);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setMessage('');
      setRemoteChanged(false);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const refreshCloudVersion = async (userId: string) => {
    const { data: row, error } = await getSupabase().from('user_workspaces')
      .select('updated_at').eq('user_id', userId).maybeSingle();
    if (error) throw error;
    setCloudExists(Boolean(row));
    const remoteVersion = row?.updated_at ?? null;
    setRemoteChanged(Boolean(remoteVersion && lastUpdated && remoteVersion !== lastUpdated));
    return remoteVersion;
  };

  useEffect(() => {
    if (!session) {
      setCloudExists(false);
      setLastUpdated(null);
      setRemoteChanged(false);
      return;
    }
    let cancelled = false;
    getSupabase().from('user_workspaces').select('updated_at')
      .eq('user_id', session.user.id).maybeSingle()
      .then(({ data: row, error }) => {
        if (cancelled) return;
        if (error) setMessage(error.message);
        setCloudExists(Boolean(row));
        // Observing a remote timestamp is not the same as downloading/acknowledging it.
        // Keep the sync baseline empty until the user explicitly downloads the cloud copy.
        setLastUpdated(null);
        setRemoteChanged(false);
      });
    return () => { cancelled = true; };
  }, [session]);

  // Realtime is a change signal only. It never overwrites local data automatically.
  useEffect(() => {
    if (!session) return;
    const channel = getSupabase().channel('workspace-version-' + session.user.id)
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'user_workspaces',
        filter: 'user_id=eq.' + session.user.id,
      }, () => {
        void getSupabase().from('user_workspaces').select('updated_at')
          .eq('user_id', session.user.id).maybeSingle()
          .then(({ data: row, error }) => {
            if (error) { setMessage(error.message); return; }
            const version = row?.updated_at ?? null;
            setCloudExists(Boolean(row));
            setRemoteChanged(Boolean(version && lastUpdated && version !== lastUpdated));
          });
      }).subscribe();
    return () => { void getSupabase().removeChannel(channel); };
  }, [session, lastUpdated]);

  const authenticate = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setMessage('');
    try {
      const supabase = getSupabase();
      if (mode === 'signup') {
        const { data: result, error } = await supabase.auth.signUp({ email: email.trim(), password });
        if (error) throw error;
        setMessage(result.session ? 'Account created. Your cloud workspace is ready to connect.' : 'Account created. Check your email to confirm it, then sign in.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        setMessage('Signed in. Check the cloud version before uploading local changes.');
      }
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Authentication failed.'); }
    finally { setBusy(false); }
  };

  const downloadCloud = async () => {
    if (!session || !window.confirm('Replace this device workspace with the cloud copy? Export a local JSON backup first if needed.')) return;
    setBusy(true); setMessage('');
    try {
      const { data: row, error } = await getSupabase().from('user_workspaces')
        .select('payload, updated_at').eq('user_id', session.user.id).maybeSingle();
      if (error) throw error;
      if (!row || !isWorkspace(row.payload)) throw new Error('No compatible cloud workspace was found.');
      onReplace(row.payload);
      setCloudExists(true); setLastUpdated(row.updated_at); setRemoteChanged(false);
      setMessage('Cloud copy downloaded. This device now has that cloud version as its sync baseline.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not download cloud workspace.'); }
    finally { setBusy(false); }
  };

  const uploadLocal = async () => {
    if (!session) return;
    if (!isWorkspace(data)) { setMessage('Local workspace data is not in the expected format.'); return; }
    if (!window.confirm('Upload this device to the cloud? If the cloud changed since your last download, the upload will be blocked instead of overwriting it.')) return;
    setBusy(true); setMessage('');
    try {
      const supabase = getSupabase();
      const { data: current, error: readError } = await supabase.from('user_workspaces')
        .select('updated_at').eq('user_id', session.user.id).maybeSingle();
      if (readError) throw readError;
      const now = new Date().toISOString();

      if (!current) {
        if (lastUpdated) throw new Error('The cloud copy was removed or is unavailable. Refresh the cloud status before uploading.');
        const { error } = await supabase.from('user_workspaces')
          .insert({ user_id: session.user.id, payload: data, updated_at: now });
        if (error) {
          if (error.code === '23505') throw new Error('A cloud copy was created on another device. Download it first, then review your local changes.');
          throw error;
        }
      } else {
        if (!lastUpdated || current.updated_at !== lastUpdated || remoteChanged) {
          setRemoteChanged(true);
          throw new Error('Sync conflict detected: the cloud changed since this device last downloaded it. Download the cloud copy to review it before uploading. Your local data has not been overwritten.');
        }
        const { data: updated, error } = await supabase.from('user_workspaces')
          .update({ payload: data, updated_at: now })
          .eq('user_id', session.user.id).eq('updated_at', lastUpdated)
          .select('updated_at').maybeSingle();
        if (error) throw error;
        if (!updated) {
          setRemoteChanged(true);
          throw new Error('Another device updated the cloud workspace during upload. Nothing was overwritten. Download the latest cloud copy to review the conflict.');
        }
      }
      setCloudExists(true); setLastUpdated(now); setRemoteChanged(false);
      setMessage('Cloud backup updated. Other devices will be notified that a newer version exists.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not upload workspace.'); }
    finally { setBusy(false); }
  };

  const signOut = async () => {
    setBusy(true);
    try {
      const { error } = await getSupabase().auth.signOut();
      if (error) throw error;
      setMessage('Signed out. Local data remains on this device.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not sign out.'); }
    finally { setBusy(false); }
  };

  if (!cloudConfigured) return <section className="panel cloud-card">
    <div className="eyebrow">CLOUD WORKSPACE · SETUP REQUIRED</div>
    <h3>Connect your private cloud</h3>
    <p>Cloud features are disabled until Supabase is configured. Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>. Only a public publishable/anon key belongs in frontend code. Never use a service_role key here.</p>
    <span className="cloud-status"><i/> Local-only mode</span>
  </section>;

  return <section className="panel cloud-card">
    <div className="eyebrow">CLOUD WORKSPACE · SYNC ENGINE</div>
    <h3>{session ? 'Private workspace connected' : 'Sign in to your workspace'}</h3>
    {!session ? <form className="cloud-auth-form" onSubmit={authenticate}>
      <label>Email<input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required /></label>
      <label>Password<input type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={8} value={password} onChange={e => setPassword(e.target.value)} required /></label>
      <div className="cloud-actions">
        <button className="primary-btn" disabled={busy}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'}</button>
        <button type="button" className="text-action" disabled={busy} onClick={() => setMode(v => v === 'signup' ? 'signin' : 'signup')}>{mode === 'signup' ? 'I already have an account' : 'Create an account'}</button>
      </div>
    </form> : <>
      <p>Signed in as <b>{session.user.email}</b>. Realtime checks only announce remote changes; they never replace local records automatically.</p>
      <div className="cloud-status"><i/>{remoteChanged ? 'Newer cloud version detected' : cloudExists && !lastUpdated ? 'Cloud copy exists · download it before first upload' : cloudExists ? 'Cloud version matches this device baseline' : 'No cloud copy yet'}</div>
      {lastUpdated && <small className="cloud-updated">Last downloaded / acknowledged cloud version: {new Date(lastUpdated).toLocaleString()}</small>}
      {remoteChanged && <p className="cloud-message" role="alert">A different device may have changed the cloud workspace. Download it to review. Local data is untouched.</p>}
      <div className="cloud-actions">
        <button className="secondary-btn" disabled={busy || !cloudExists} onClick={downloadCloud}>Download cloud to device</button>
        <button className="primary-btn" disabled={busy} onClick={uploadLocal}>Upload this device safely</button>
        <button className="text-action" disabled={busy} onClick={signOut}>Sign out</button>
      </div>
      <button className="text-action" disabled={busy} onClick={async()=>{setBusy(true);try{await refreshCloudVersion(session.user.id);setMessage('Cloud version checked.');}catch(error){setMessage(error instanceof Error?error.message:'Could not check cloud version.');}finally{setBusy(false);}}}>Check cloud version</button>
    </>}
    {message && <p className="cloud-message" role="status">{message}</p>}
    <p className="cloud-footnote">This is guarded manual synchronization, not automatic merging. Concurrent cloud changes are detected using compare-and-swap updates. Realtime requires the user_workspaces table to be enabled in Supabase Realtime. No end-to-end encryption is provided. Keep JSON backups.</p>
  </section>;
}
