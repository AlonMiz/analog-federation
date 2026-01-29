import { test, expect, Page } from '@playwright/test';

/**
 * Test for 504 Outdated Optimize Dep errors
 *
 * This test starts the dev servers and checks for 504 errors in the browser console.
 * The 504 errors happen when Vite re-optimizes dependencies after the initial crawl,
 * causing pending requests with old version hashes to fail.
 */

test.describe('504 Outdated Optimize Dep Fix', () => {
  let consoleErrors: string[] = [];

  test.beforeEach(async ({ page }) => {
    consoleErrors = [];

    // Capture console errors
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    // Capture network errors
    page.on('response', (response) => {
      if (response.status() === 504) {
        consoleErrors.push(`504 error: ${response.url()}`);
      }
    });

    // Capture request failures
    page.on('requestfailed', (request) => {
      const failure = request.failure();
      if (failure) {
        consoleErrors.push(
          `Request failed: ${request.url()} - ${failure.errorText}`,
        );
      }
    });
  });

  test('host page loads without 504 errors', async ({ page }) => {
    // Navigate to the host page
    await page.goto('http://localhost:4200', { waitUntil: 'networkidle' });

    // Wait a bit for any delayed errors
    await page.waitForTimeout(5000);

    // Check for 504 errors
    const has504Errors = consoleErrors.some(
      (error) =>
        error.includes('504') || error.includes('Outdated Optimize Dep'),
    );

    if (has504Errors) {
      console.log('Console errors:', consoleErrors);
    }

    expect(has504Errors).toBe(false);
  });

  test('remote-ng page loads without 504 errors', async ({ page }) => {
    await page.goto('http://localhost:4201', { waitUntil: 'networkidle' });
    await page.waitForTimeout(5000);

    const has504Errors = consoleErrors.some(
      (error) =>
        error.includes('504') || error.includes('Outdated Optimize Dep'),
    );

    if (has504Errors) {
      console.log('Console errors:', consoleErrors);
    }

    expect(has504Errors).toBe(false);
  });

  test('remote-react page loads without 504 errors', async ({ page }) => {
    await page.goto('http://localhost:4202', { waitUntil: 'networkidle' });
    await page.waitForTimeout(5000);

    const has504Errors = consoleErrors.some(
      (error) =>
        error.includes('504') || error.includes('Outdated Optimize Dep'),
    );

    if (has504Errors) {
      console.log('Console errors:', consoleErrors);
    }

    expect(has504Errors).toBe(false);
  });

  test('host page with MFE loads without 504 errors', async ({ page }) => {
    // Navigate to the MFE page which loads remote modules
    await page.goto('http://localhost:4200/mfe', { waitUntil: 'networkidle' });

    // Wait longer for MFE to load
    await page.waitForTimeout(10000);

    // Check for 504 errors
    const has504Errors = consoleErrors.some(
      (error) =>
        error.includes('504') || error.includes('Outdated Optimize Dep'),
    );

    // Also check for factory errors
    const hasFactoryErrors = consoleErrors.some((error) =>
      error.includes('factory is not a function'),
    );

    if (has504Errors || hasFactoryErrors) {
      console.log('Console errors:', consoleErrors);
    }

    expect(has504Errors).toBe(false);
    expect(hasFactoryErrors).toBe(false);
  });
});
