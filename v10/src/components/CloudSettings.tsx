import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { cloudConfigured, getSupabase } from '../lib/supabase';

type CloudSettingsProps = {
  data: unknown;
  onReplace: (data: unknown) => void;
};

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
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) {
      setCloudExists(false);
      setLastUpdated(null);
      return;
    }
    let cancelled = false;
    getSupabase().from('user_workspaces').select('updated_at')
      .eq('user_id', session.user.id).maybeSingle()
      .then(({ data: row, error }) => {
        if (cancelled) return;
        if (error) setMessage(error.message);
        setCloudExists(Boolean(row));
        setLastUpdated(row?.updated_at ?? null);
      });
    return () => { cancelled = true; };
  }, [session]);

  const authenticate = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const supabase = getSupabase();
      if (mode === 'signup') {
        const { data: result, error } = await supabase.auth.signUp({ email: email.trim(), password });
        if (error) throw error;
        setMessage(result.session
          ? 'Account created. Your cloud workspace is ready to connect.'
          : 'Account created. Check your email to confirm it, then sign in.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        setMessage('Signed in. Choose whether to download or upload workspace data.');
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const downloadCloud = async () => {
    if (!session || !window.confirm('Replace the workspace on this device with the cloud copy? Export a local backup first if needed.')) return;
    setBusy(true);
    setMessage('');
    try {
      const { data: row, error } = await getSupabase().from('user_workspaces')
        .select('payload, updated_at').eq('user_id', session.user.id).maybeSingle();
      if (error) throw error;
      if (!row || !isWorkspace(row.payload)) throw new Error('No compatible cloud workspace was found.');
      onReplace(row.payload);
      setCloudExists(true);
      setLastUpdated(row.updated_at);
      setMessage('Cloud workspace loaded onto this device.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not download cloud workspace.');
    } finally {
      setBusy(false);
    }
  };

  const uploadLocal = async () => {
    if (!session || !window.confirm('Replace your cloud workspace with the data on this device? This overwrites the cloud copy.')) return;
    setBusy(true);
    setMessage('');
    try {
      if (!isWorkspace(data)) throw new Error('The local workspace data is not in the expected format.');
      const now = new Date().toISOString();
      const { error } = await getSupabase().from('user_workspaces').upsert({
        user_id: session.user.id,
        payload: data,
        updated_at: now,
      }, { onConflict: 'user_id' });
      if (error) throw error;
      setCloudExists(true);
      setLastUpdated(now);
      setMessage('This device was backed up to your private cloud workspace.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not upload workspace.');
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    setBusy(true);
    try {
      const { error } = await getSupabase().auth.signOut();
      if (error) throw error;
      setMessage('Signed out. Your local device data remains on this device.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not sign out.');
    } finally {
      setBusy(false);
    }
  };

  if (!cloudConfigured) return <section className="panel cloud-card">
    <div className="eyebrow">CLOUD WORKSPACE · SETUP REQUIRED</div>
    <h3>Connect your private cloud</h3>
    <p>Cloud features are safely disabled until a Supabase project is configured. Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to your V10 environment. Only the public anon/publishable key belongs here. Never use a service_role key in frontend code.</p>
    <span className="cloud-status"><i/> Local-only mode</span>
  </section>;

  return <section className="panel cloud-card">
    <div className="eyebrow">CLOUD WORKSPACE</div>
    <h3>{session ? 'Private workspace connected' : 'Sign in to your workspace'}</h3>
    {!session ? <form className="cloud-auth-form" onSubmit={authenticate}>
      <label>Email<input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required /></label>
      <label>Password<input type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={8} value={password} onChange={e => setPassword(e.target.value)} required /></label>
      <div className="cloud-actions">
        <button className="primary-btn" disabled={busy}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'}</button>
        <button type="button" className="text-action" disabled={busy} onClick={() => setMode(v => v === 'signup' ? 'signin' : 'signup')}>{mode === 'signup' ? 'I already have an account' : 'Create an account'}</button>
      </div>
    </form> : <>
      <p>Signed in as <b>{session.user.email}</b>. Cloud sync is manual so one device cannot silently overwrite another.</p>
      <div className="cloud-status"><i/>{cloudExists ? 'Cloud backup exists' : 'No cloud backup yet'}</div>
      {lastUpdated && <small className="cloud-updated">Last cloud update: {new Date(lastUpdated).toLocaleString()}</small>}
      <div className="cloud-actions">
        <button className="secondary-btn" disabled={busy || !cloudExists} onClick={downloadCloud}>Download cloud to device</button>
        <button className="primary-btn" disabled={busy} onClick={uploadLocal}>Upload this device to cloud</button>
        <button className="text-action" disabled={busy} onClick={signOut}>Sign out</button>
      </div>
    </>}
    {message && <p className="cloud-message" role="status">{message}</p>}
    <p className="cloud-footnote">Cloud copies are stored in your Supabase project. Keep local JSON backups too. This prototype does not encrypt workspace content end-to-end.</p>
  </section>;
}
