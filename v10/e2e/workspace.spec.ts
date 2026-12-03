import { test, expect } from '@playwright/test';

async function openJournal(page: import('@playwright/test').Page) {
  if (await page.getByRole('button', { name: 'Open navigation' }).isVisible().catch(() => false)) {
    await page.getByRole('button', { name: 'Open navigation' }).click();
  }
  await page.getByRole('complementary').getByRole('button', { name: 'Journal' }).click();
}

test('creates a mission and keeps it after reload', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /quick add/i }).click();
  await expect(page.getByRole('heading', { name: 'New mission' })).toBeVisible();
  await page.getByLabel('Name').fill('E2E mission persistence check');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'E2E mission persistence check' })).toBeVisible();

  await page.reload();
  await page.getByRole('complementary').getByRole('button', { name: 'Missions' }).click();
  await expect(page.getByRole('heading', { name: 'E2E mission persistence check' })).toBeVisible();
});

test('captures a journal entry and keeps it after reload', async ({ page }) => {
  await page.goto('/');
  await openJournal(page);
  await page.getByRole('button', { name: 'Capture entry' }).click();
  await expect(page.getByRole('heading', { name: 'Quick capture' })).toBeVisible();
  await page.getByLabel('Title').fill('E2E journal persistence check');
  await page.getByLabel('Your thoughts').fill('A browser test verified journal capture.');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'E2E journal persistence check' })).toBeVisible();

  await page.reload();
  await openJournal(page);
  await expect(page.getByRole('heading', { name: 'E2E journal persistence check' })).toBeVisible();
});
