import { test, expect } from '@playwright/test';

for (const width of [390, 768, 1440]) {
  test('page loads without missing assets or overflow at ' + width, async ({ page }) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('response', response => {
      if (!response.ok()) errors.push(response.status() + ' ' + response.url());
    });
    page.on('requestfailed', request => errors.push(request.url()));
    await page.setViewportSize({ width, height: 900 });
    await page.goto('./');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Small things.Wild things.');
    const rendering = await page.evaluate(async () => {
      await document.fonts.ready;
      const images = [...document.images].filter(image => image.getAttribute('src'));
      images.forEach(image => { image.loading = 'eager'; });
      const broken = await Promise.all(images.map(image => image.decode().then(() => null, () => image.src)));
      return { broken: broken.filter(Boolean), width: document.documentElement.scrollWidth, fonts: document.fonts.check('20px Instrument') };
    });
    expect(rendering).toEqual({ broken: [], width, fonts: true });
    expect(errors).toEqual([]);
    await expect(page.getByRole('link', { name: 'Enquire through Get Ink' }))
      .toHaveAttribute('href', 'https://www.getink.app/artists/katetattooer');
  });
}

test('gallery filters and dialog keyboard navigation', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Wildlife' }).click();
  await expect(page.locator('.tile:visible')).toHaveCount(2);
  const item = page.locator('.tile:visible .tile-art').first();
  await item.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toHaveAccessibleName('Frog & flower');
  await page.keyboard.press('ArrowRight');
  await expect(dialog).toHaveAccessibleName('Bat & blossoms');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(item).toBeFocused();
  await page.getByRole('button', { name: 'All work' }).click();
  await expect(page.locator('.tile:visible')).toHaveCount(6);
});

test('mobile menu and loupe work with reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const menu = page.getByRole('button', { name: 'Menu' });
  const gallery = page.getByRole('link', { name: 'The work', exact: true });
  await menu.click();
  await expect(gallery).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await expect(gallery).toBeHidden();
  const loupe = page.getByRole('button', { name: 'Reset loupe' });
  await loupe.focus();
  await page.keyboard.press('ArrowRight');
  const window = page.locator('#glass-window');
  await expect(window).toHaveAttribute('cx', '287');
  await expect(window).toHaveAttribute('r', '105');
  await loupe.click();
  await expect(window).toHaveAttribute('cx', '259');
  await page.locator('#specimen').click({ position: { x: 140, y: 130 } });
  await expect(window).not.toHaveAttribute('cx', '259');
  await menu.click();
  await gallery.click();
  await expect(page).toHaveURL(/#work$/);
  await expect(page.locator('#work')).toBeFocused();
});

test('enquiry note validates, previews and copies locally', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./');
  await page.getByRole('link', { name: 'Tell me your idea' }).click();
  await expect(page).toHaveURL(/#enquire$/);
  const preview = page.getByRole('button', { name: 'Preview my note' });
  await preview.click();
  await expect(page.locator('#motif')).toBeFocused();
  await page.locator('#motif').fill('  A beetle with hawthorn flowers  ');
  await page.locator('#size').fill(' ');
  await page.locator('#position').fill('Outer forearm');
  await page.locator('#location').selectOption('Cape Town');
  await preview.click();
  await expect(page.locator('#size')).toBeFocused();
  await page.locator('#size').fill('About 8 cm');
  await preview.click();
  await expect(page.locator('#notes-heading')).toBeFocused();
  await expect(page.getByText('Nothing has been sent.', { exact: false })).toBeVisible();
  await expect(page.locator('#note-result')).toHaveValue(/Preferred location: Cape Town/);
  await page.getByRole('button', { name: 'Copy note' }).click();
  await expect(page.locator('#copy-status')).toHaveText('Copied. Nothing has been sent.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('Idea: A beetle with hawthorn flowers');
  await page.getByRole('button', { name: 'Keep editing' }).click();
  await expect(page.locator('#position')).toHaveValue('Outer forearm');
});

test('essential links, gallery and static loupe remain available without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:' + (process.env.KATE_PORT || '4321') + '/katetattooer/');
  await expect(page.getByRole('link', { name: 'The work', exact: true })).toBeVisible();
  await expect(page.locator('.tile:visible')).toHaveCount(6);
  await expect(page.locator('#glass-window')).toHaveAttribute('r', '105');
  await expect(page.getByRole('link', { name: 'Enquire through Get Ink' })).toBeVisible();
  await context.close();
});
