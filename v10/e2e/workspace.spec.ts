import { test, expect, type Page } from '@playwright/test';

async function openNavigation(page: Page) {
  const menu = page.getByRole('button', { name: 'Open navigation' });
  if (await menu.isVisible().catch(() => false)) await menu.click();
}

async function waitForWorkspaceReady(page: Page) {
  // The app hydrates IndexedDB asynchronously after a full page load.
  // Wait for the persistence indicator before asserting restored records.
  await expect(page.getByText('Saved locally')).toBeVisible({ timeout: 15000 });
}

async function openJournal(page: Page) {
  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Journal' }).click();
}

test('creates a mission and keeps it after reload', async ({ page }) => {
  await page.goto('/');
  await waitForWorkspaceReady(page);
  await page.getByRole('button', { name: /quick add/i }).click();
  await expect(page.getByRole('heading', { name: 'New mission' })).toBeVisible();
  await page.getByLabel('Name').fill('E2E mission persistence check');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'E2E mission persistence check' })).toBeVisible();
  await waitForWorkspaceReady(page);

  await page.reload();
  await waitForWorkspaceReady(page);
  await openNavigation(page);
  await page.getByRole('complementary').getByRole('button', { name: 'Missions' }).click();
  await expect(page.getByRole('heading', { name: 'E2E mission persistence check' })).toBeVisible();
});

test('captures a journal entry and keeps it after reload', async ({ page }) => {
  await page.goto('/');
  await waitForWorkspaceReady(page);
  await openJournal(page);
  await page.getByRole('button', { name: 'Capture entry' }).click();
  await expect(page.getByRole('heading', { name: 'Quick capture' })).toBeVisible();
  await page.getByLabel('Title').fill('E2E journal persistence check');
  await page.getByLabel('Your thoughts').fill('A browser test verified journal capture.');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'E2E journal persistence check' })).toBeVisible();
  await waitForWorkspaceReady(page);

  await page.reload();
  await waitForWorkspaceReady(page);
  await openJournal(page);
  await expect(page.getByRole('heading', { name: 'E2E journal persistence check' })).toBeVisible();
});
