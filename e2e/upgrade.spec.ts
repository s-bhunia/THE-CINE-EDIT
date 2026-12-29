import { test, expect, type Page } from '@playwright/test';
import { gotoStaged, settleAt } from './helpers';

const DESKTOP = { width: 1366, height: 768 };
const PHONE = { width: 390, height: 844 };

const clippedPanels = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.pin')].map(
      (pin) => pin.scrollHeight - pin.clientHeight,
    ),
  );

test('a page file that fails once is fetched again', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  let failures = 0;
  await page.route('**/ContactRoute-*.js', (route) =>
    failures++ === 0 ? route.abort() : route.continue(),
  );
  await gotoStaged(page);
  await page.getByRole('link', { name: 'Contact', exact: true }).click();
  await expect(page.getByRole('heading', { name: /ready to cut/i })).toBeVisible();
});

test('a page that never arrives offers a retry and keeps the site around it', async ({
  page,
}) => {
  await page.setViewportSize(DESKTOP);
  await page.route('**/ContactRoute-*.js', (route) => route.abort());
  await gotoStaged(page);
  await page.getByRole('link', { name: 'Contact', exact: true }).click();
  await expect(page.getByRole('progressbar', { name: /loading page/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /try again/i })).toBeVisible({
    timeout: 12000,
  });
  await expect(page.locator('[data-site-header]')).toBeVisible();
});

test('the splash waits for the hero clip, then offers a way in', async ({
  page,
  browserName,
}) => {
  test.skip(browserName === 'webkit', 'WebKit loads media outside request interception');
  await page.route('**/loop-*.mp4*', () => {});
  await page.goto('/');
  await page.waitForTimeout(6000);
  await expect(page.locator('[data-app-loader]')).toBeVisible();
  await page.getByRole('button', { name: /enter now/i }).click({ timeout: 15000 });
  await expect(page.locator('[data-app-loader]')).toHaveCount(0);
  await expect(page.locator('[data-hero-plate] img').first()).toBeVisible();
});

test('the hero clip is never swapped for a low-quality one', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'connection', { value: { downlink: 0.4 } }),
  );
  await gotoStaged(page);
  const source = await page
    .locator('[data-hero-plate] video')
    .evaluate((node: HTMLVideoElement) => node.currentSrc);
  expect(source).toMatch(/loop-(1080p|tall)\.mp4/);
});

test('the curtain closes over the old page before the new one appears', async ({
  page,
}) => {
  await page.setViewportSize(DESKTOP);
  await gotoStaged(page, '/about');
  await page.waitForTimeout(2500);
  await page.evaluate(() => {
    const seen: string[] = [];
    Object.assign(window, { seen });
    const main = document.querySelector('main')!;
    new MutationObserver(() => {
      const heading = main.querySelector('h1')?.textContent ?? '';
      const drawn = document.querySelector('[data-curtain]') ? 'curtain' : 'bare';
      if (seen.at(-1) !== `${heading}:${drawn}`) seen.push(`${heading}:${drawn}`);
    }).observe(document.body, { childList: true, subtree: true });
  });
  await page.getByRole('link', { name: 'Selects', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Selects' })).toBeVisible();
  const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
  expect(seen).not.toContain('Selects:bare');
  await expect(page.locator('[data-curtain]')).toHaveCount(0);
});

for (const [name, viewport] of [
  ['phone', PHONE],
  ['small phone', { width: 360, height: 640 }],
  ['laptop', DESKTOP],
] as const) {
  test(`no home panel is cut off on a ${name}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await gotoStaged(page);
    expect(Math.max(...(await clippedPanels(page)))).toBeLessThanOrEqual(2);
  });
}

test('a phone on its side gets full, unpinned sections', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await gotoStaged(page);
  const heights = await page
    .locator('.scene')
    .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().height));
  expect(Math.min(...heights)).toBeGreaterThan(380);
  await page.locator('.scene').nth(1).scrollIntoViewIfNeeded();
  await expect(page.locator('.drift-board, .select-tile').first()).toBeVisible();
});

test('the wordmark stays on one line on a tablet', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1180 });
  await gotoStaged(page);
  const height = await page
    .locator('.wordmark')
    .evaluate((node) => node.getBoundingClientRect().height);
  expect(height).toBeLessThan(50);
});

test('the colour wheels leave the screen once the hero is behind', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await gotoStaged(page);
  await settleAt(page, 1.6);
  await expect(page.locator('aside[aria-label="Primary colour grade"]')).toHaveCSS(
    'opacity',
    '0',
  );
});

test('the current menu item stays readable under the mouse', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'no hover on touch');
  await page.setViewportSize(DESKTOP);
  await gotoStaged(page, '/about');
  const about = page.locator('header').getByRole('link', { name: 'About', exact: true });
  await about.hover();
  await expect(about).toHaveCSS('color', 'rgb(18, 10, 11)');
});

test('films are listed and titled by name', async ({ page }) => {
  await gotoStaged(page, '/work/prewedding-film-terrace');
  await expect(page.locator('h1')).toHaveText('Pre-Wedding Film — In Transit');
  await gotoStaged(page, '/work');
  await expect(page.locator('main')).not.toContainText('Private commission');
});

test('the page behind an open photo does not scroll', async ({ page, isMobile }) => {
  test.skip(isMobile, 'mouse wheel only');
  await page.setViewportSize(DESKTOP);
  await gotoStaged(page, '/stills');
  await page.getByRole('button', { name: /open frame 03A/i }).click();
  const before = await page.evaluate(() => window.scrollY);
  await page.mouse.move(600, 400);
  await page.mouse.wheel(0, 900);
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
});

test('showreel controls hide while it plays', async ({ page, browserName, isMobile }) => {
  test.skip(browserName === 'webkit' || isMobile, 'needs a mouse and H.264 playback');
  await page.setViewportSize(DESKTOP);
  await gotoStaged(page);
  await page.getByRole('button', { name: /play showreel/i }).click();
  const controls = page.getByRole('dialog').getByLabel('Seek');
  await expect(controls).toBeVisible();
  await expect
    .poll(
      () =>
        controls.evaluate((node) => getComputedStyle(node.closest('.bottom-0')!).opacity),
      { timeout: 10000 },
    )
    .toBe('0');
});

test('the end of a film offers the next one', async ({ page }) => {
  await gotoStaged(page, '/work/colour-grade-seaside');
  await page
    .locator('article video')
    .evaluate((node) => node.dispatchEvent(new Event('ended')));
  await page.getByRole('link', { name: /play next/i }).click();
  await expect(page).toHaveURL(/prewedding-film-first-light/);
});

test('a stalled film steps down to a lighter version', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'needs H.264 playback');
  await page.route('**/wedding-highlights-reel/{full,mid}.mp4', () => {});
  await gotoStaged(page, '/work/wedding-highlights-reel');
  const video = page.locator('article video');
  await video.evaluate((node: HTMLVideoElement) => {
    node.muted = true;
    void node.play().catch(() => {});
  });
  await expect(page.getByRole('status').filter({ hasText: /buffering/i })).toBeVisible();
  await expect
    .poll(() => video.evaluate((node: HTMLVideoElement) => node.currentTime), {
      timeout: 15000,
    })
    .toBeGreaterThan(0.2);
  expect(await video.evaluate((node: HTMLVideoElement) => node.currentSrc)).toContain(
    'low.mp4',
  );
});

test('the grade slider answers to pointer and keyboard', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await gotoStaged(page);
  await settleAt(page, 4.9);
  const slider = page.getByRole('slider', { name: /compare the ungraded/i });
  await expect.poll(() => slider.inputValue()).toBe('46');
  await slider.focus();
  await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveValue('47');
});

test('every film ships its own link preview', async ({ request }) => {
  const html = await (await request.get('/work/riya-weds-tarun/')).text();
  expect(html).toContain('<title>Riya Weds Tarun — THE CINE EDIT</title>');
  expect(html).toContain('/og/riya-weds-tarun.jpg');
  expect(
    (await request.get('/og/riya-weds-tarun.jpg')).headers()['content-type'],
  ).toContain('image/jpeg');
});

for (const viewport of [
  { width: 1366, height: 768 },
  { width: 1536, height: 730 },
  { width: 1920, height: 1080 },
]) {
  test(`the portrait runs just past the fold, then sticks in full view at ${viewport.width}px`, async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'side by side on wide screens only');
    await page.setViewportSize(viewport);
    await gotoStaged(page, '/about');
    const bottom = async () => {
      const box = await page.locator('.portrait-fit').boundingBox();
      return box!.y + box!.height;
    };
    const arrival = await bottom();
    expect(arrival).toBeGreaterThan(viewport.height);
    expect(arrival).toBeLessThan(viewport.height * 1.16);
    await page.evaluate(() => window.scrollTo(0, 130));
    await expect.poll(bottom).toBeLessThanOrEqual(viewport.height);
  });
}
