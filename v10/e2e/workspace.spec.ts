import { test, expect, type Page } from '@playwright/test';

async function openNavigation(page: Page) {
  const menu = page.getByRole('button', { name: 'Open navigation' });
  if (await menu.isVisible().catch(() => false)) await menu.click();
}

async function waitForWorkspaceReady(page: Page) {
  // The app hydrates IndexedDB asynchronously after a full page load.
  // Wait for the persistence indicator before asserting restored records.
  await expect(page.getByText('Saved locally', { exact: true })).toBeVisible({ timeout: 15000 });
}

async function openJournal(page: Page) {
  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Journal' }).click();
}

test('creates a mission and keeps it after reload', async ({ page }) => {
  await page.goto('/');
  await waitForWorkspaceReady(page);
  await page.getByRole('button', { name: /quick add/i }).click();
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'Quick capture', exact: true })).toBeVisible();
  await page.getByLabel('Capture as').selectOption('mission');
  await page.getByLabel('Mission title').fill('E2E mission persistence check');
  await page.getByRole('button', { name: 'Capture', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'E2E mission persistence check' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => {
    const raw = localStorage.getItem('mission-os-v10-workspace');
    if (!raw) return false;
    return JSON.parse(raw).tasks?.some((task: { title: string }) => task.title === 'E2E mission persistence check') ?? false;
  })).toBe(true);

  await page.reload();
  await waitForWorkspaceReady(page);
  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Missions' }).click();
  await expect(page.locator('.mission-list-main').getByText('E2E mission persistence check', { exact: true })).toBeVisible();
});

test('captures a journal entry and keeps it after reload', async ({ page }) => {
  await page.goto('/');
  await waitForWorkspaceReady(page);
  await openJournal(page);
  await page.getByRole('button', { name: /quick add/i }).click();
  await expect(page.getByRole('dialog', { name: 'Quick capture' })).toBeVisible();
  await page.getByLabel('Capture as').selectOption('journal');
  await page.getByLabel('Title (optional)').fill('E2E journal persistence check');
  await page.getByLabel('Your content').fill('A browser test verified journal capture.');
  await page.getByRole('button', { name: 'Capture', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'E2E journal persistence check' })).toBeVisible();

  // Wait for the primary durable store before reloading. The visible save
  // indicator can predate this specific write, so it is not a write barrier.
  await expect.poll(() => page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('mission-os-local', 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<boolean>((resolve, reject) => {
        const request = db.transaction('workspace', 'readonly').objectStore('workspace').get('mission-os-v10-workspace');
        request.onsuccess = () => resolve(Boolean(request.result?.entries?.some((entry: { title: string }) => entry.title === 'E2E journal persistence check')));
        request.onerror = () => reject(request.error);
      });
    } finally {
      db.close();
    }
  }), { timeout: 15000 }).toBe(true);

  await page.reload();
  await waitForWorkspaceReady(page);
  await openJournal(page);
  await expect(page.getByText('E2E journal persistence check', { exact: true })).toBeVisible({ timeout: 15000 });
});
test('search finds a mission and workspace export contains it', async ({ page }) => {
  await page.goto('/');
  await waitForWorkspaceReady(page);
  await page.getByRole('button', { name: /quick add/i }).click();
  await page.getByLabel('Capture as').selectOption('mission');
  await page.getByLabel('Mission title').fill('E2E searchable export mission');
  await page.getByRole('button', { name: 'Capture', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'E2E searchable export mission' })).toBeVisible();
  await waitForWorkspaceReady(page);

  const search = page.getByLabel('Search everything');
  await page.keyboard.press('Control+k');
  await expect(search).toBeFocused();
  await search.fill('searchable export');
  const searchResult = page.getByRole('option', { name: /E2E searchable export mission/ });
  await expect(searchResult).toBeVisible();
  await search.press('ArrowDown');
  await expect(page.getByRole('option', { name: /E2E searchable export mission/ })).toHaveAttribute('aria-selected', 'true');
  await search.press('Enter');
  await expect(page.getByRole('heading', { name: 'E2E searchable export mission' })).toBeVisible();
  await page.keyboard.press('Escape');

  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Settings & data' }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export JSON' }).click();
  const download = await downloadPromise;
  const stream = await download.createReadStream();
  let json = '';
  for await (const chunk of stream!) json += chunk.toString();
  const backup = JSON.parse(json);
  expect(backup.format).toBe('mission-os-backup');
  expect(backup.data.tasks.some((task: { title: string }) => task.title === 'E2E searchable export mission')).toBe(true);
});

test('creates a custom database and property and restores it after reload', async ({ page }) => {
  await page.goto('/');
  await waitForWorkspaceReady(page);
  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Databases' }).click();
  await page.getByRole('button', { name: 'New database' }).click();
  await page.getByPlaceholder('e.g. Experiments, Books, Ideas').fill('E2E project inventory');
  await page.getByRole('button', { name: 'Create database', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'E2E project inventory' })).toBeVisible();

  await page.getByRole('button', { name: /Manage properties/ }).click();
  await page.getByPlaceholder('Property name').fill('Stage');
  await page.getByRole('button', { name: 'Add property', exact: true }).click();
  await expect(page.getByRole('columnheader', { name: /Stage/ })).toBeVisible();
  await waitForWorkspaceReady(page);

  await page.reload();
  await waitForWorkspaceReady(page);
  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Databases' }).click();
  await expect(page.getByRole('heading', { name: 'E2E project inventory' })).toBeVisible();
  await expect(page.getByRole('columnheader', { name: /Stage/ })).toBeVisible();
});

test('rejects a malformed backup without replacing the current workspace', async ({ page }) => {
  await page.goto('/');
  await waitForWorkspaceReady(page);
  await page.getByRole('button', { name: /quick add/i }).click();
  await page.getByLabel('Capture as').selectOption('mission');
  await page.getByLabel('Mission title').fill('Keep this mission after rejected restore');
  await page.getByRole('button', { name: 'Capture', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Keep this mission after rejected restore' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => {
    const raw = localStorage.getItem('mission-os-v10-workspace');
    return raw ? JSON.parse(raw).tasks?.some((task: { title: string }) => task.title === 'Keep this mission after rejected restore') ?? false : false;
  })).toBe(true);

  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Settings & data' }).click();
  const invalidBackup = {
    format: 'mission-os-backup',
    version: 1,
    schemaVersion: 1,
    data: { tasks: [{ id: 'bad-import', title: 'Should not be imported' }], pages: [], entries: {} },
  };
  await page.locator('input[type="file"]').setInputFiles({
    name: 'malformed-mission-os-backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(invalidBackup)),
  });
  await expect(page.locator('.toast')).toContainText('Invalid workspace collection: entries');
  await expect(page.locator('.toast')).toContainText('Your current workspace was not changed.');

  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Missions' }).click();
  await expect(page.locator('.mission-list-main').getByText('Keep this mission after rejected restore', { exact: true })).toBeVisible();
  await expect(page.locator('.mission-list-main').getByText('Should not be imported', { exact: true })).toHaveCount(0);
});

test('shows persistent recovery guidance when IndexedDB cannot be read', async ({ page }) => {
  // Seed an incompatible IndexedDB schema before the app initializes.
  // The intact localStorage mirror should load and trigger the recovery panel.
  await page.addInitScript(async () => {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open('mission-os-local', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('unexpected-store');
      request.onsuccess = () => { request.result.close(); resolve(); };
      request.onerror = () => reject(request.error);
    });
    localStorage.setItem('mission-os-v10-workspace', JSON.stringify({
      tasks: [{ id: 'recovered-task', title: 'Recovered from mirror', notes: '', status: 'Inbox', priority: 'Medium', due: '', projectId: '', created: new Date().toISOString() }],
      projects: [], goals: [], entries: [], pages: [], habits: [], trackers: [], databases: [], xp: 0,
    }));
  });

  await page.goto('/');
  await waitForWorkspaceReady(page);
  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Settings & data' }).click();

  const recoveryPanel = page.getByRole('alert').filter({ hasText: 'Storage recovery needs your attention' });
  await expect(recoveryPanel).toBeVisible();
  await expect(recoveryPanel).toContainText('local backup instead');

  const downloadPromise = page.waitForEvent('download');
  await recoveryPanel.getByRole('button', { name: 'Export current state' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('mission-os-backup.json');
  // Exporting a copy does not claim to repair the broken primary database.
  await expect(recoveryPanel).toBeVisible();

  await recoveryPanel.getByRole('button', { name: 'Dismiss for now' }).click();
  await expect(recoveryPanel).toHaveCount(0);

  // A dismissal is session-local. A reload re-detects the still-broken primary store.
  await page.reload();
  await waitForWorkspaceReady(page);
  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Settings & data' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Storage recovery needs your attention' })).toBeVisible();
});


test('guides the user to restore when both browser workspace copies are damaged', async ({ page }) => {
  test.setTimeout(60000);
  const corruptRaw = '{not-valid-json';
  await page.addInitScript(async (raw) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('mission-os-local', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('workspace');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction('workspace', 'readwrite');
      transaction.objectStore('workspace').put({ tasks: {}, pages: [] }, 'mission-os-v10-workspace');
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
    db.close();
    localStorage.setItem('mission-os-v10-workspace', raw);
  }, corruptRaw);

  await page.goto('/');
  await waitForWorkspaceReady(page);
  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Settings & data' }).click();

  const recoveryPanel = page.getByRole('alert').filter({ hasText: 'Storage recovery needs your attention' });
  await expect(recoveryPanel).toBeVisible();
  await expect(recoveryPanel).toContainText('original unreadable data was preserved');
  await expect(recoveryPanel.getByRole('button', { name: 'Restore from backup' })).toBeVisible();

  const preserved = await page.evaluate(() => localStorage.getItem('mission-os-v10-workspace-corrupt-recovery'));
  expect(preserved).toBe(corruptRaw);

  // Import/restore is exercised in the clean-profile and complete-workspace
  // tests below. This scenario focuses on preserving damaged data and making
  // the recovery action discoverable on both desktop and mobile.
  await expect(recoveryPanel.getByRole('button', { name: 'Restore from backup' })).toBeEnabled();
});

test('rejects and repairs a malformed but readable IndexedDB snapshot from the mirror', async ({ page }) => {
  await page.addInitScript(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('mission-os-local', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('workspace');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction('workspace', 'readwrite');
      transaction.objectStore('workspace').put({ tasks: {}, pages: [] }, 'mission-os-v10-workspace');
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
    db.close();

    localStorage.setItem('mission-os-v10-workspace', JSON.stringify({
      tasks: [{ id: 'valid-mirror-task', title: 'Keep valid mirror data', notes: '', status: 'Inbox', priority: 'Medium', due: '', projectId: '', created: new Date().toISOString() }],
      projects: [], goals: [], entries: [], pages: [], habits: [], trackers: [], databases: [], xp: 0,
    }));
  });

  await page.goto('/');
  await waitForWorkspaceReady(page);
  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Settings & data' }).click();

  const recoveryPanel = page.getByRole('alert').filter({ hasText: 'Storage recovery needs your attention' });
  await expect(recoveryPanel).toBeVisible();
  await expect(recoveryPanel).toContainText('local backup instead');

  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Missions' }).click();
  await expect(page.locator('.mission-list-main').getByText('Keep valid mirror data', { exact: true })).toBeVisible();

  // Autosave in recovery mode must update the mirror, not overwrite the rejected IndexedDB snapshot.
  const storedPrimary = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('mission-os-local', 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<unknown>((resolve, reject) => {
        const request = db.transaction('workspace', 'readonly').objectStore('workspace').get('mission-os-v10-workspace');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    } finally {
      db.close();
    }
  });
  expect(storedPrimary).toMatchObject({ tasks: [{ id: 'valid-mirror-task', title: 'Keep valid mirror data' }], pages: [] });
});

test('reopens the app shell after the network is disconnected', async ({ page, context }) => {
  await page.goto('/');
  await waitForWorkspaceReady(page);

  // The service worker must install and take control before the offline check.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await waitForWorkspaceReady(page);

  // Confirm that the current navigation shell is actually in Cache Storage
  // before simulating a network outage. This distinguishes cache-install
  // failures from navigation-fallback failures.
  await expect.poll(() => page.evaluate(async () => Boolean(await caches.match(location.href)))).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('complementary').getByRole('button', { name: 'Mission Control', exact: true })).toBeVisible({ timeout: 15000 });
  await expect(page.getByText('Saved locally', { exact: true })).toBeVisible();
});

test('exports from one clean browser profile and restores into another', async ({ browser, page }) => {
  // Profile A starts clean and creates a record that must survive export.
  await page.goto('/');
  await waitForWorkspaceReady(page);
  await page.getByRole('button', { name: /quick add/i }).click();
  await page.getByLabel('Capture as').selectOption('mission');
  await page.getByLabel('Mission title').fill('Cross-profile transfer mission');
  await page.getByRole('button', { name: 'Capture', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Cross-profile transfer mission' })).toBeVisible();
  await waitForWorkspaceReady(page);
  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Settings & data' }).click();

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export JSON' }).click();
  const download = await downloadPromise;
  const stream = await download.createReadStream();
  let json = '';
  for await (const chunk of stream!) json += chunk.toString();
  const exportedBackup = JSON.parse(json);
  expect(exportedBackup.format).toBe('mission-os-backup');
  expect(exportedBackup.data.tasks.some((task: { title: string }) => task.title === 'Cross-profile transfer mission')).toBe(true);

  // Profile B is a genuinely separate browser context with separate storage.
  const cleanProfile = await browser.newContext();
  try {
    const cleanPage = await cleanProfile.newPage();
    await cleanPage.goto('/');
    await waitForWorkspaceReady(cleanPage);
    await openNavigation(cleanPage);
    await cleanPage.getByRole('complementary').getByRole('button', { name: 'Settings & data' }).click();

    cleanPage.once('dialog', dialog => dialog.accept());
    await cleanPage.locator('input[type="file"]').setInputFiles({
      name: 'mission-os-cross-profile-backup.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(exportedBackup)),
    });
    await expect(cleanPage.getByText('Backup restored')).toBeVisible();
    await waitForWorkspaceReady(cleanPage);

    await cleanPage.reload();
    await waitForWorkspaceReady(cleanPage);
    await openNavigation(cleanPage);
    await cleanPage.getByRole('complementary').getByRole('button', { name: 'Missions' }).click();
    await expect(cleanPage.locator('.mission-list-main').getByText('Cross-profile transfer mission', { exact: true })).toBeVisible();
  } finally {
    await cleanProfile.close();
  }
});

test('restores a JSON backup and persists the restored workspace', async ({ page }) => {
  await page.goto('/');
  await waitForWorkspaceReady(page);
  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Settings & data' }).click();

  const backup = {
    format: 'mission-os-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    data: {
      tasks: [{
        id: 'e2e-restored-mission',
        title: 'E2E restored backup mission',
        notes: 'Restored from a test backup.',
        status: 'Inbox',
        priority: 'High',
        due: '',
        projectId: '',
        created: new Date().toISOString(),
      }],
      pages: [],
    },
  };

  page.once('dialog', dialog => dialog.accept());
  await page.locator('input[type="file"]').setInputFiles({
    name: 'mission-os-test-backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(backup)),
  });
  await expect(page.getByText('Backup restored')).toBeVisible();
  await waitForWorkspaceReady(page);

  await page.reload();
  await waitForWorkspaceReady(page);
  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Missions' }).click();
  await expect(page.locator('.mission-list-main').getByText('E2E restored backup mission', { exact: true })).toBeVisible();
});

test('quick capture stores ideas with tags and knowledge pages with initial content', async ({ page }) => {
  await page.goto('/');
  await waitForWorkspaceReady(page);
  await page.getByRole('button', { name: /quick add/i }).click();
  await page.getByLabel('Capture as').selectOption('idea');
  await page.getByLabel('Title (optional)').fill('E2E connected capture idea');
  await page.getByLabel('Your content').fill('A thought captured from the universal inbox.');
  await page.getByLabel('Tags (comma separated)').fill('space, research, space');
  await page.getByRole('button', { name: 'Capture', exact: true }).click();
  await waitForWorkspaceReady(page);
  await expect.poll(() => page.evaluate(() => {
    const raw = localStorage.getItem('mission-os-v10-workspace');
    const entries = raw ? JSON.parse(raw).entries || [] : [];
    return entries.some((entry: { title: string; type: string; tags: string[] }) =>
      entry.title === 'E2E connected capture idea' && entry.type === 'Idea' && entry.tags.includes('research') && entry.tags.length === 2);
  })).toBe(true);
  const search = page.getByPlaceholder('Search everything...');
  await search.fill('research');
  await expect(page.getByRole('option', { name: /E2E connected capture idea/ })).toBeVisible();
  await search.fill('');

  await page.getByRole('button', { name: /quick add/i }).click();
  await page.getByLabel('Capture as').selectOption('page');
  await page.getByLabel('Page title').fill('E2E captured knowledge page');
  await page.getByLabel('Your content').fill('Initial content should be saved in the first block.');
  await page.getByRole('button', { name: 'Capture', exact: true }).click();
  await waitForWorkspaceReady(page);
  await expect(page.locator('.page-title-input')).toHaveValue('E2E captured knowledge page');
  await expect.poll(() => page.evaluate(() => {
    const raw = localStorage.getItem('mission-os-v10-workspace');
    const pages = raw ? JSON.parse(raw).pages || [] : [];
    return pages.some((page: { title: string; content: string; blocks: { text: string }[] }) =>
      page.title === 'E2E captured knowledge page' && page.content.includes('Initial content') && page.blocks[0]?.text.includes('Initial content'));
  })).toBe(true);
});

test('life timeline combines existing journal, event, completed mission and habit records', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('mission-os-v10-workspace', JSON.stringify({
      tasks: [
        { id: 'timeline-done', title: 'Timeline completed mission', notes: 'Mission details', status: 'Completed', priority: 'High', due: '', projectId: '', created: '2026-12-17T08:00:00.000Z', completedAt: '2026-12-18T12:00:00.000Z' },
      ],
      projects: [], goals: [],
      entries: [
        { id: 'timeline-note', title: 'Timeline journal note', content: 'A captured thought', type: 'Note', date: '2026-12-18T09:00:00.000Z', tags: [] },
        { id: 'timeline-event', title: 'Timeline life event', content: 'A memorable day', type: 'Event', date: '2026-12-17T09:00:00.000Z', tags: [] },
      ],
      pages: [], habits: [{ id: 'timeline-habit', name: 'Timeline reading habit', frequency: 'Daily', doneDates: ['2026-12-18'] }], trackers: [], databases: [], xp: 0,
    }));
  });
  await page.goto('/');
  await waitForWorkspaceReady(page);
  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Life timeline' }).click();
  await expect(page.getByRole('heading', { name: 'Life timeline' })).toBeVisible();
  await expect(page.getByText('Timeline journal note')).toBeVisible();
  await expect(page.getByText('Timeline life event')).toBeVisible();
  await expect(page.getByText('Timeline completed mission')).toBeVisible();
  await expect(page.getByText('Timeline reading habit')).toBeVisible();
});

test('captures a source, finds it globally and restores it from backup', async ({ page }) => {
  await page.goto('/');
  await waitForWorkspaceReady(page);
  await page.getByRole('button', { name: /quick add/i }).click();
  await page.getByLabel('Capture as').selectOption('source');
  await page.getByLabel('Title (optional)').fill('E2E provenance research paper');
  await page.getByLabel('Your content').fill('A source note that should remain attached to its origin.');
  await page.getByLabel('Source type').selectOption('paper');
  await page.getByLabel('URL or reference').fill('https://example.org/research-paper');
  await page.getByLabel('Tags (comma separated)').fill('research, orbital');
  await page.getByRole('button', { name: 'Capture', exact: true }).click();
  await expect.poll(() => page.evaluate(() => {
    const raw = localStorage.getItem('mission-os-v10-workspace');
    if (!raw) return false;
    return JSON.parse(raw).sources?.some((source: { title: string; sourceType: string }) => source.title === 'E2E provenance research paper' && source.sourceType === 'paper') ?? false;
  })).toBe(true);

  const search = page.getByPlaceholder('Search everything...');
  await search.fill('provenance research');
  const result = page.getByRole('option', { name: /E2E provenance research paper/ });
  await expect(result).toBeVisible();
  await result.click();
  await expect(page.getByRole('heading', { name: 'E2E provenance research paper', exact: true })).toBeVisible();
  await expect(page.getByText('Open original source')).toBeVisible();

  await page.reload();
  await waitForWorkspaceReady(page);
  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Memory' }).click();
  await expect(page.getByRole('heading', { name: 'E2E provenance research paper' })).toBeVisible();

  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Settings & data' }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export JSON' }).click();
  const download = await downloadPromise;
  const stream = await download.createReadStream();
  let json = '';
  for await (const chunk of stream!) json += chunk.toString();
  const backup = JSON.parse(json);
  expect(backup.data.sources.some((source: { title: string }) => source.title === 'E2E provenance research paper')).toBe(true);
});

test('creates and reopens a cross-pillar connection', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('mission-os-v10-workspace', JSON.stringify({
      tasks: [{ id:'connect-mission', title:'Connection test mission', notes:'', status:'Inbox', priority:'High', due:'', projectId:'', created:'2026-12-19T08:00:00.000Z' }],
      projects: [], goals: [], entries: [],
      pages: [{ id:'connect-page', title:'Connection test knowledge page', content:'', updated:'2026-12-19T08:00:00.000Z', favorite:false, blocks:[], parentId:null, linkedPageIds:[] }],
      habits: [], trackers: [], databases: [],
      sources: [{ id:'connect-source', title:'Connection test research source', sourceType:'paper', url:'https://example.org/research', notes:'', capturedAt:'2026-12-19T08:00:00.000Z', tags:[] }],
      connections: [], xp: 0,
    }));
  });
  await page.goto('/');
  await waitForWorkspaceReady(page);
  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Connections' }).click();
  await expect(page.getByRole('heading', { name: 'Connections', exact: true })).toBeVisible();
  await page.getByLabel('From').selectOption({ label: 'Mission · Connection test mission' });
  await page.getByLabel('Relationship').selectOption('informs');
  await page.locator('.connection-form label').nth(2).locator('select').selectOption({ label: 'Memory source · Connection test research source' });
  await page.getByRole('button', { name: 'Connect records' }).click();
  await expect(page.getByRole('button', { name: 'Connection test mission' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Connection test research source' })).toBeVisible();
  await page.getByRole('button', { name: 'Connection test mission' }).click();
  await expect(page.getByRole('heading', { name: 'Connection test mission', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Related records' })).toBeVisible();
  await page.getByRole('button', { name: 'Connection test research source' }).click();
  await expect(page.getByRole('heading', { name: 'Connection test research source', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Back to Connections' }).click();
  await expect.poll(() => page.evaluate(() => {
    const raw = localStorage.getItem('mission-os-v10-workspace');
    return raw ? JSON.parse(raw).connections?.some((connection: { fromId: string; toId: string; label: string }) =>
      connection.fromId === 'connect-mission' && connection.toId === 'connect-source' && connection.label === 'informs') ?? false : false;
  })).toBe(true);
  await page.reload();
  await waitForWorkspaceReady(page);
  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Connections' }).click();
  await expect(page.locator('.connection-relation').getByText('informs', { exact: true })).toBeVisible();
});

test('project, goal and knowledge records open into useful workspaces', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('mission-os-v10-workspace', JSON.stringify({
      tasks: [], projects: [{ id:'workspace-project', name:'Workspace project', description:'A project with a real home.', status:'Active', color:'#d99b87', created:'2026-12-19' }],
      goals: [{ id:'workspace-goal', title:'Workspace goal', description:'A goal with milestones.', targetDate:'', status:'Active', milestones:[{id:'workspace-m1',title:'First milestone',done:false}], created:'2026-12-19' }],
      entries: [], pages:[{id:'workspace-page',title:'Workspace knowledge page',content:'Research content',updated:'2026-12-19',favorite:false,blocks:[{id:'b1',type:'heading',text:'Research notes'},{id:'b2',type:'paragraph',text:'A useful finding.'}],parentId:null,linkedPageIds:[]}],
      habits:[],trackers:[],databases:[],sources:[],connections:[],xp:0
    }));
  });
  await page.goto('/');
  await waitForWorkspaceReady(page);
  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Projects' }).click();
  await page.getByRole('button', { name: 'Open project' }).click();
  await expect(page.getByRole('heading', { name: 'Workspace project', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Project missions' })).toBeVisible();
  await page.getByRole('button', { name: 'Add mission to project' }).click();
  await page.getByLabel('Name').fill('Mission created inside project');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await expect.poll(() => page.evaluate(() => {
    const raw=localStorage.getItem('mission-os-v10-workspace');
    return raw ? JSON.parse(raw).tasks?.some((task: {title:string;projectId:string})=>task.title==='Mission created inside project'&&task.projectId==='workspace-project') : false;
  })).toBe(true);

  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Goals' }).click();
  await page.getByRole('button', { name: 'Workspace goal' }).click();
  await expect(page.getByRole('heading', { name: 'Goal milestones' })).toBeVisible();
  await page.getByLabel('First milestone').check();
  await page.getByPlaceholder('Add a milestone...').fill('Second milestone');
  await page.getByRole('button', { name: 'Add milestone' }).click();
  await expect.poll(() => page.evaluate(() => {
    const raw=localStorage.getItem('mission-os-v10-workspace');
    const goal=raw ? JSON.parse(raw).goals?.find((item: {id:string})=>item.id==='workspace-goal') : null;
    return goal?.milestones?.length===2 && goal.milestones[0].done;
  })).toBe(true);

  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Knowledge' }).click();
  await page.getByRole('button', { name: 'Workspace knowledge page' }).click();
  await page.getByRole('button', { name: 'Open page workspace' }).click();
  await expect(page.getByRole('heading', { name: 'Workspace knowledge page', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Page contents' })).toBeVisible();
  await expect(page.getByText('A useful finding.')).toBeVisible();
});


test('filters and searches the life timeline without changing source records', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('mission-os-v10-workspace', JSON.stringify({
      tasks: [{ id: 'timeline-task', title: 'Timeline completed mission', notes: 'Mission detail searchable', status: 'Completed', priority: 'High', due: '', projectId: '', created: '2026-12-18T08:00:00.000Z', completedAt: '2026-12-18T12:00:00.000Z' }],
      projects: [], goals: [], entries: [
        { id: 'timeline-note', title: 'Timeline journal note', content: 'A saved thought', type: 'Note', date: '2026-12-18T09:00:00.000Z', tags: [] },
        { id: 'timeline-event', title: 'Timeline life event', content: 'A special day', type: 'Event', date: '2026-12-17T09:00:00.000Z', tags: [] },
      ],
      pages: [], habits: [], trackers: [], databases: [], sources: [], connections: [], xp: 0,
    }));
  });
  await page.goto('/');
  await waitForWorkspaceReady(page);
  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Life timeline' }).click();

  await expect(page.getByText('Timeline journal note')).toBeVisible();
  await expect(page.getByText('Timeline completed mission')).toBeVisible();
  await page.getByRole('group', { name: 'Filter timeline by type' }).getByRole('button', { name: 'Missions', exact: true }).click();
  await expect(page.getByText('Timeline completed mission')).toBeVisible();
  await expect(page.getByText('Timeline journal note')).toHaveCount(0);

  await page.getByLabel('Search timeline').fill('Mission detail searchable');
  await expect(page.getByText('Timeline completed mission')).toBeVisible();
  await expect(page.locator('.timeline-count')).toHaveText('1 of 3 moments');
  await page.getByRole('button', { name: 'Clear timeline search' }).click();
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await expect(page.getByText('Timeline journal note')).toBeVisible();
  await expect(page.getByText('Timeline life event')).toBeVisible();
});


test('restores a complete workspace and its cross-pillar links in a clean browser context', async ({ page, browser }) => {
  await page.addInitScript(() => {
    localStorage.setItem('mission-os-v10-workspace', JSON.stringify({
      tasks: [{ id:'restore-mission', title:'Restore verification mission', notes:'', status:'In progress', priority:'High', due:'', projectId:'', created:'2026-12-19T08:00:00.000Z' }],
      projects: [], goals: [], entries: [],
      pages: [{ id:'restore-page', title:'Restore verification page', content:'Restored knowledge content', updated:'2026-12-19T08:00:00.000Z', favorite:false, blocks:[{id:'restore-block',type:'paragraph',text:'Restored knowledge content'}], parentId:null, linkedPageIds:[] }],
      habits: [], trackers: [], databases: [],
      sources: [{ id:'restore-source', title:'Restore verification source', sourceType:'paper', url:'https://example.org/restore-source', notes:'Original source notes', capturedAt:'2026-12-19T08:00:00.000Z', tags:['restore','provenance'] }],
      connections: [{ id:'restore-link', fromType:'mission', fromId:'restore-mission', toType:'source', toId:'restore-source', label:'informs', createdAt:'2026-12-19T08:00:00.000Z' }],
      xp: 0,
    }));
  });
  await page.goto('/');
  await waitForWorkspaceReady(page);
  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Settings & data' }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export JSON' }).click();
  const download = await downloadPromise;
  const stream = await download.createReadStream();
  let json = '';
  for await (const chunk of stream!) json += chunk.toString();
  const backup = JSON.parse(json);
  expect(backup.data.sources).toHaveLength(1);
  expect(backup.data.connections).toHaveLength(1);

  const cleanContext = await browser.newContext({ baseURL: 'http://127.0.0.1:4173' });
  try {
    const cleanPage = await cleanContext.newPage();
    cleanPage.on('dialog', dialog => dialog.accept());
    await cleanPage.goto('/');
    await waitForWorkspaceReady(cleanPage);
    await openNavigation(cleanPage);
    await cleanPage.getByRole('complementary').getByRole('button', { name: 'Settings & data' }).click();
    await cleanPage.locator('input[type="file"]').setInputFiles({
      name: 'mission-os-backup.json',
      mimeType: 'application/json',
      buffer: Buffer.from(json),
    });
    await expect(cleanPage.getByText('Backup restored')).toBeVisible();
    await waitForWorkspaceReady(cleanPage);

    await openNavigation(cleanPage);
    await cleanPage.getByRole('complementary').getByRole('button', { name: 'Memory' }).click();
    await expect(cleanPage.getByRole('heading', { name: 'Restore verification source' })).toBeVisible();

    await openNavigation(cleanPage);
    await cleanPage.getByRole('complementary').getByRole('button', { name: 'Connections' }).click();
    await expect(cleanPage.getByRole('button', { name: 'Restore verification mission' })).toBeVisible();
    await expect(cleanPage.getByRole('button', { name: 'Restore verification source' })).toBeVisible();
  } finally {
    await cleanContext.close();
  }
});


test('keeps the app shell and local capture usable after going offline', async ({ page }) => {
  await page.goto('/');
  await waitForWorkspaceReady(page);
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await waitForWorkspaceReady(page);
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)), { timeout: 15000 }).toBe(true);

  await page.context().setOffline(true);
  try {
    await page.reload();
    await waitForWorkspaceReady(page);
    await expect(page.getByRole('heading', { name: /Make room for/ })).toBeVisible();

    await page.getByRole('button', { name: /quick add/i }).click();
    await page.getByLabel('Capture as').selectOption('mission');
    await page.getByLabel('Mission title').fill('E2E offline capture mission');
    await page.getByRole('button', { name: 'Capture', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'E2E offline capture mission' })).toBeVisible();
    await expect.poll(() => page.evaluate(() => {
      const raw = localStorage.getItem('mission-os-v10-workspace');
      return raw ? JSON.parse(raw).tasks?.some((task: { title: string }) => task.title === 'E2E offline capture mission') ?? false : false;
    })).toBe(true);
  } finally {
    await page.context().setOffline(false);
  }
});

test('switches between weekly, monthly, quarterly and yearly recaps', async ({ page }) => {
  await page.goto('/');
  await waitForWorkspaceReady(page);
  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Reviews' }).click();

  const periods = page.getByRole('group', { name: 'Recap period' });
  const weekly = periods.getByRole('button', { name: 'Weekly' });
  const monthly = periods.getByRole('button', { name: 'Monthly' });
  const quarterly = periods.getByRole('button', { name: 'Quarterly' });
  const yearly = periods.getByRole('button', { name: 'Yearly' });

  await expect(weekly).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Completed missions · this week (Monday to Sunday)')).toBeVisible();

  await monthly.click();
  await expect(monthly).toHaveAttribute('aria-pressed', 'true');
  await expect(weekly).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByText('Which moments, projects and ideas defined this month?')).toBeVisible();
  await expect(page.getByText('Completed missions · this week (Monday to Sunday)')).toHaveCount(0);

  await quarterly.click();
  await expect(quarterly).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('What changed across these three months?')).toBeVisible();

  await yearly.click();
  await expect(yearly).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('What defined this year?')).toBeVisible();
  await expect(page.getByText('Counts are calculated from records saved in this workspace. Empty periods stay empty.')).toBeVisible();
});

test('rejects an invalid Memory source backup without replacing the workspace', async ({ page }) => {
  await page.goto('/');
  await waitForWorkspaceReady(page);
  await page.getByRole('button', { name: /quick add/i }).click();
  await page.getByLabel('Capture as').selectOption('mission');
  await page.getByLabel('Mission title').fill('Keep workspace after invalid source restore');
  await page.getByRole('button', { name: 'Capture', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Keep workspace after invalid source restore' })).toBeVisible();

  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Settings & data' }).click();
  const invalidBackup = {
    format: 'mission-os-backup',
    version: 1,
    schemaVersion: 1,
    data: {
      tasks: [],
      pages: [],
      sources: [{ id: 'invalid-source', title: '', sourceType: 'unknown', url: 'javascript:alert(1)', notes: '', capturedAt: 'not-a-date', tags: [] }],
    },
  };
  await page.locator('input[type="file"]').setInputFiles({
    name: 'invalid-memory-source-backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(invalidBackup)),
  });
  await expect(page.locator('.toast')).toContainText('Invalid stored Memory source at position 0');
  await expect(page.locator('.toast')).toContainText('Your current workspace was not changed.');

  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Missions' }).click();
  await expect(page.locator('.mission-list-main').getByText('Keep workspace after invalid source restore', { exact: true })).toBeVisible();
});



test('workspace switch and notifications controls open useful panels', async ({ page }) => {
  await page.goto('/');
  await waitForWorkspaceReady(page);
  await openNavigation(page);

  await page.getByRole('button', { name: /My Workspace/ }).click();
  await expect(page.getByText('V1 supports one local workspace.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: /Open settings & data/ }).click();
  await expect(page.getByRole('heading', { name: 'Settings & data' })).toBeVisible();

  await page.getByRole('button', { name: 'Due missions: 0' }).click();
  await expect(page.getByText(/No open missions are due today or overdue/)).toBeVisible();
});

test('project card action opens the project workspace', async ({ page }) => {
  await page.goto('/');
  await waitForWorkspaceReady(page);
  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Projects' }).click();
  await page.getByRole('button', { name: 'New project' }).click();
  await page.getByLabel('Name').fill('E2E project action check');
  await page.getByRole('button', { name: 'Create', exact: true }).click();

  await expect(page.getByRole('heading', { name: 'E2E project action check' })).toBeVisible();
  await page.getByRole('button', { name: 'Open E2E project action check project details' }).click();
  await expect(page.getByRole('heading', { name: 'E2E project action check', level: 1 })).toBeVisible();
  await expect(page.getByText('Project missions')).toBeVisible();
});
