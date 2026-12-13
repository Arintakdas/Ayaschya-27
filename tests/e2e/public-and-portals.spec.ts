import { expect, test } from '@playwright/test';

test.describe('Ayaschya 27 Public, Participant Portal & Admin Payment Desk', () => {
  test('Home page renders elevated Bunker OS hero, filter tabs, and security headers', async ({ page }) => {
    const response = await page.goto('/');
    expect(response?.status()).toBe(200);

    const headers = response?.headers() || {};
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['content-security-policy']).toContain("object-src 'none'");

    await expect(page.getByRole('button', { name: /Technical/i })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Participate Now' }).first()).toBeVisible();
  });

  test('Sign-up enters Student Portal, choose games, save summary, and block cross-student access', async ({ page }) => {
    const uniqueEmail = `e2e_${Date.now()}@gcetts.ac.in`;

    await page.goto('/student/login');
    await page.getByRole('button', { name: 'Create Account' }).click();
    await page.fill('#s-name', 'E2E Test Student');
    await page.fill('#s-phone', '9876543210');
    await page.fill('#s-dept', 'CSE');
    await page.fill('#s-email', uniqueEmail);
    await page.fill('#s-pass', 'StrongPassword#27');
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'REGISTER ACCOUNT' }).click();
    await expect(page).toHaveURL(/\/student$/);

    // Choose games & save
    await expect(page.getByRole('heading', { name: 'Choose your games' })).toBeVisible();
    await page.getByRole('button', { name: 'Mark Interested' }).first().click();
    await page.getByRole('button', { name: /Next \(1 Selected\)/i }).click();
    await expect(page.getByRole('heading', { name: 'Registration Summary' })).toBeVisible();

    // Student cannot open Admin or Master portals
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin\/login/);
    await page.goto('/master');
    await expect(page).toHaveURL(/\/master\/login/);
  });

  test('All three login pages render Doomsday Games panel and footer with noindex', async ({ page }) => {
    for (const path of ['/student/login', '/admin/login', '/master/login']) {
      const res = await page.goto(path);
      expect(res?.headers()['x-robots-tag']).toContain('noindex');
      await expect(page.getByRole('heading', { name: 'Doomsday Games' })).toBeVisible();
      await expect(page.locator('footer')).toBeVisible();
    }
  });
});
