import { test, expect, Page } from '@playwright/test';

/**
 * Test for 504 Outdated Optimize Dep errors
 *
 * This test starts the dev servers and checks for:
 * 1. 504 errors in network responses
 * 2. JavaScript errors in console
 * 3. Actual page content rendering correctly
 */

interface TestContext {
  consoleErrors: string[];
  consoleLogs: string[];
  networkErrors: string[];
  failedRequests: string[];
}

function setupPageListeners(page: Page, ctx: TestContext) {
  // Capture ALL console messages
  page.on('console', (msg) => {
    const text = msg.text();
    if (msg.type() === 'error') {
      ctx.consoleErrors.push(text);
    }
    ctx.consoleLogs.push(`[${msg.type()}] ${text}`);
  });

  // Capture 504 and other error responses
  page.on('response', (response) => {
    const status = response.status();
    if (status >= 400) {
      ctx.networkErrors.push(`${status}: ${response.url()}`);
    }
  });

  // Capture request failures
  page.on('requestfailed', (request) => {
    const failure = request.failure();
    if (failure) {
      ctx.failedRequests.push(`${request.url()} - ${failure.errorText}`);
    }
  });
}

function logTestResults(testName: string, ctx: TestContext) {
  console.log(`\n=== ${testName} Results ===`);
  console.log(`Console errors: ${ctx.consoleErrors.length}`);
  console.log(`Network errors: ${ctx.networkErrors.length}`);
  console.log(`Failed requests: ${ctx.failedRequests.length}`);

  if (ctx.consoleErrors.length > 0) {
    console.log('\nConsole Errors:');
    ctx.consoleErrors.forEach((e) => console.log(`  - ${e}`));
  }

  if (ctx.networkErrors.length > 0) {
    console.log('\nNetwork Errors:');
    ctx.networkErrors.forEach((e) => console.log(`  - ${e}`));
  }

  if (ctx.failedRequests.length > 0) {
    console.log('\nFailed Requests:');
    ctx.failedRequests.forEach((e) => console.log(`  - ${e}`));
  }
}

test.describe('504 Outdated Optimize Dep Fix', () => {
  test('host page loads and renders correctly', async ({ page }) => {
    const ctx: TestContext = {
      consoleErrors: [],
      consoleLogs: [],
      networkErrors: [],
      failedRequests: [],
    };
    setupPageListeners(page, ctx);

    // Navigate to the host page
    await page.goto('http://localhost:4200', { waitUntil: 'networkidle' });

    // Wait for Angular to bootstrap
    await page.waitForTimeout(3000);

    logTestResults('Host Page', ctx);

    // Check for 504 errors
    const has504Errors = ctx.networkErrors.some((e) => e.startsWith('504:'));
    expect(has504Errors).toBe(false);

    // Check for critical JavaScript errors
    const hasCriticalErrors = ctx.consoleErrors.some(
      (e) =>
        e.includes('Class extends value undefined') ||
        e.includes('is not a constructor') ||
        e.includes('Cannot read properties of undefined') ||
        e.includes('factory is not a function'),
    );
    expect(hasCriticalErrors).toBe(false);

    // Verify page actually rendered - check for Angular app root
    const appRoot = await page.locator('app-root, analog-app').first();
    await expect(appRoot).toBeVisible({ timeout: 10000 });

    // Check that the page has some content (not just a blank page)
    const bodyText = await page.locator('body').textContent();
    expect(bodyText?.length).toBeGreaterThan(10);
  });

  test('remote-ng page loads and renders correctly', async ({ page }) => {
    const ctx: TestContext = {
      consoleErrors: [],
      consoleLogs: [],
      networkErrors: [],
      failedRequests: [],
    };
    setupPageListeners(page, ctx);

    await page.goto('http://localhost:4201', { waitUntil: 'networkidle' });
    await page.waitForTimeout(3000);

    logTestResults('Remote-NG Page', ctx);

    // Check for 504 errors
    const has504Errors = ctx.networkErrors.some((e) => e.startsWith('504:'));
    expect(has504Errors).toBe(false);

    // Check for critical JavaScript errors
    const hasCriticalErrors = ctx.consoleErrors.some(
      (e) =>
        e.includes('Class extends value undefined') ||
        e.includes('is not a constructor') ||
        e.includes('Cannot read properties of undefined') ||
        e.includes('factory is not a function'),
    );
    expect(hasCriticalErrors).toBe(false);

    // Verify page actually rendered
    const appRoot = await page.locator('app-root, analog-app').first();
    await expect(appRoot).toBeVisible({ timeout: 10000 });

    const bodyText = await page.locator('body').textContent();
    expect(bodyText?.length).toBeGreaterThan(10);
  });

  test('remote-react page loads and renders correctly', async ({ page }) => {
    const ctx: TestContext = {
      consoleErrors: [],
      consoleLogs: [],
      networkErrors: [],
      failedRequests: [],
    };
    setupPageListeners(page, ctx);

    await page.goto('http://localhost:4202', { waitUntil: 'networkidle' });
    await page.waitForTimeout(3000);

    logTestResults('Remote-React Page', ctx);

    // Check for 504 errors
    const has504Errors = ctx.networkErrors.some((e) => e.startsWith('504:'));
    expect(has504Errors).toBe(false);

    // Check for critical JavaScript errors
    const hasCriticalErrors = ctx.consoleErrors.some(
      (e) =>
        e.includes('Class extends value undefined') ||
        e.includes('is not a constructor') ||
        e.includes('Cannot read properties of undefined') ||
        e.includes('factory is not a function'),
    );
    expect(hasCriticalErrors).toBe(false);

    // Verify page actually rendered - React app should have a root div
    const root = await page.locator('#root, #app, [data-reactroot]').first();
    await expect(root).toBeVisible({ timeout: 10000 });

    const bodyText = await page.locator('body').textContent();
    expect(bodyText?.length).toBeGreaterThan(10);
  });

  test('host page with MFE loads and renders correctly', async ({ page }) => {
    const ctx: TestContext = {
      consoleErrors: [],
      consoleLogs: [],
      networkErrors: [],
      failedRequests: [],
    };
    setupPageListeners(page, ctx);

    // Navigate to the MFE page which loads remote modules
    await page.goto('http://localhost:4200/mfe', { waitUntil: 'networkidle' });

    // Wait longer for MFE to load
    await page.waitForTimeout(8000);

    logTestResults('Host MFE Page', ctx);

    // Check for 504 errors
    const has504Errors = ctx.networkErrors.some((e) => e.startsWith('504:'));
    expect(has504Errors).toBe(false);

    // Check for critical JavaScript errors
    const hasCriticalErrors = ctx.consoleErrors.some(
      (e) =>
        e.includes('Class extends value undefined') ||
        e.includes('is not a constructor') ||
        e.includes('Cannot read properties of undefined') ||
        e.includes('factory is not a function'),
    );
    expect(hasCriticalErrors).toBe(false);

    // Verify host page rendered
    const appRoot = await page.locator('app-root, analog-app').first();
    await expect(appRoot).toBeVisible({ timeout: 10000 });

    // Check that the page has content
    const bodyText = await page.locator('body').textContent();
    expect(bodyText?.length).toBeGreaterThan(10);

    // Log all console output for debugging
    console.log('\nAll Console Logs:');
    ctx.consoleLogs.forEach((log) => console.log(`  ${log}`));
  });
});
