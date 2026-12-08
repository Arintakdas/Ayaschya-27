import { expect, test } from '@playwright/test';

test.describe('Ayaschya 27 Public & Portal Smoke Checks', () => {
  test('Home page renders hero, Doomsday clock, and security headers', async ({ page }) => {
    const response = await page.goto('/');
    expect(response?.status()).toBe(200);

    const headers = response?.headers() || {};
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['content-security-policy']).toContain("object-src 'none'");

    await expect(page.getByRole('heading', { name: /AYASCHYA/i })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Participate Now!' }).first()).toBeVisible();
  });

  test('Events page displays GAMES AND ACTIVITIES', async ({ page }) => {
    await page.goto('/events');
    await expect(page.getByRole('heading', { name: 'GAMES AND ACTIVITIES' })).toBeVisible();
  });

  test('All three login pages render Doomsday Games panel and footer', async ({ page }) => {
    for (const path of ['/student/login', '/admin/login', '/master/login']) {
      const res = await page.goto(path);
      expect(res?.headers()['x-robots-tag']).toContain('noindex');
      await expect(page.getByRole('heading', { name: 'Doomsday Games' })).toBeVisible();
      await expect(page.locator('footer')).toBeVisible();
    }
  });

  test('Unauthenticated access to /admin and /master redirects to their logins', async ({ page }) => {
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin\/login/);

    await page.goto('/master');
    await expect(page).toHaveURL(/\/master\/login/);
  });
});
