import { expect, test } from '@playwright/test';
import { settle } from './seiten';

// Feedback-Knopf (nur Web) führt zum Feedback-Bildschirm; Senden erst mit Text möglich.
test('Feedback: Reiter, Text, Link zu GitHub', async ({ page, context }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.getByText('HSK 1', { exact: true }).click();
  await settle(page);
  await page.getByText("Los geht's").click();
  await page.getByRole('button', { name: 'Einführung überspringen' }).click();
  await page.getByTestId('feedback-tab').click();
  await expect(page.getByTestId('feedback-text')).toBeVisible();
  await expect(page.getByTestId('feedback-tab')).toHaveCount(0);
  await expect(page.getByTestId('feedback-issue')).toHaveAttribute('aria-disabled', 'true');
  await page.getByTestId('feedback-text').fill('Schrift größer bitte');
  const popup = context.waitForEvent('page');
  await page.getByTestId('feedback-issue').click();
  const url = (await popup).url();
  expect(decodeURIComponent(url)).toContain('du-du/issues/new');
  expect(errors).toEqual([]);
});

test('Feedback unter Ich erreichbar', async ({ page }) => {
  await page.goto('/');
  await page.getByText('HSK 1', { exact: true }).click();
  await settle(page);
  await page.getByText("Los geht's").click();
  await page.getByRole('button', { name: 'Einführung überspringen' }).click();
  await page.getByRole('tab', { name: 'Ich' }).click();
  await page.getByText('Feedback geben').click();
  await expect(page.getByTestId('feedback-text')).toBeVisible();
});
