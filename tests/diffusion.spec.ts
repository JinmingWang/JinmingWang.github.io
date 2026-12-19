import { expect, test } from '@playwright/test';

test('diffusion switches data at a shared timestep and restores each noisy sample', async ({ page }) => {
    await page.goto('/#demos');
    await expect(page.locator('#open-diffusion')).toContainText('Diffusion');
    await page.locator('#open-diffusion').click();
    await expect(page).toHaveURL('/#demos/diffusion');
    await expect(page.locator('h1')).toHaveText('Diffusion');
    const demo = page.locator('.diffusion');
    const slider = demo.getByRole('slider');
    const button = (name: string) => demo.getByRole('button', { name, exact: true });
    const frame = () => demo.locator('canvas').evaluate((node: HTMLCanvasElement) => node.toDataURL());
    await expect(button('Image')).toHaveAttribute('aria-pressed', 'true');
    await expect(slider).toBeEnabled();
    await slider.fill('215');
    const modes = ['Image', '2D points', 'Signal', 'Trajectory'];
    const samples = new Map<string, string>();
    for (const mode of modes) {
        await button(mode).click();
        await expect(button(mode)).toHaveAttribute('aria-pressed', 'true');
        await expect(slider).toHaveValue('215');
        samples.set(mode, await frame());
        await slider.fill('0');
        expect(await frame() !== samples.get(mode), mode).toBe(true);
        await slider.fill('215');
    }
    expect(new Set(samples.values()).size).toBe(modes.length);
    for (const mode of modes) {
        await button(mode).click();
        expect(await frame() === samples.get(mode), mode).toBe(true);
    }
    await expect(demo.locator('canvas')).toHaveCount(1);
});

test('adding and removing noise run in opposite directions and mode changes pause playback', async ({ page }) => {
    await page.goto('/#demos/diffusion');
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    const slider = page.getByRole('slider');
    await button('Signal').click();
    await slider.fill('80');
    await button('Add noise').click();
    await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(80);
    const before_reverse = Number(await slider.inputValue());
    await button('Denoise').click();
    await expect.poll(async () => Number(await slider.inputValue())).toBeLessThan(before_reverse);
    await button('Trajectory').click();
    await expect(button('Pause')).toHaveCount(0);
    const stopped = await slider.inputValue();
    await button('2D points').click();
    await button('Signal').click();
    await expect(slider).toHaveValue(stopped);
    await expect(page.locator('#diffusion-t-display')).toHaveText(`t = ${stopped}`);
    await slider.fill('475');
    await button('Add noise').click();
    await expect(slider).toHaveValue('500');
    await slider.fill('25');
    await button('Denoise').click();
    await expect(slider).toHaveValue('0');
    await button('Reset').click();
    await expect(slider).toHaveValue('500');
    await expect(button('Signal')).toHaveAttribute('aria-pressed', 'true');
});

test('diffusion retains the selected data and original comparison on a narrow Chinese page', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 760 });
    await page.goto('/#demos/diffusion');
    await page.getByRole('button', { name: 'Trajectory', exact: true }).click();
    const slider = page.getByRole('slider');
    await slider.fill('160');
    await page.getByRole('button', { name: '中文', exact: true }).click();
    await expect(page.locator('h1')).toHaveText('扩散');
    await expect(page.getByRole('button', { name: '轨迹', exact: true })).toHaveAttribute('aria-pressed', 'true');
    for (const name of ['图像', '二维点', '信号', '轨迹', '播放加噪', '播放去噪', '重置']) {
        await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
    }
    const original = page.locator('.diffusion-image img');
    await page.locator('.diffusion canvas').hover();
    await page.mouse.down();
    await expect(original).toHaveCSS('opacity', '1');
    await page.mouse.up();
    await expect(original).toHaveCSS('opacity', '0');
    await expect(slider).toHaveValue('160');
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    expect(await page.locator('.diffusion button').evaluateAll(buttons =>
        buttons.every(button => button.scrollWidth <= button.clientWidth + 1))).toBe(true);
});

test('a late image response cannot replace the selected diffusion data', async ({ page }) => {
    const image_url = '**/demos/SEED.JPG';
    let release!: () => void;
    const pending = new Promise<void>(resolve => { release = resolve; });
    await page.route(image_url, async route => {
        await pending;
        await route.continue();
    });
    const requested = page.waitForRequest(image_url);
    const slider = page.getByRole('slider');
    const points = page.getByRole('button', { name: '2D points', exact: true });
    const frame = () => page.locator('.diffusion canvas').evaluate((node: HTMLCanvasElement) => node.toDataURL());
    await page.goto('/#demos/diffusion', { waitUntil: 'domcontentloaded' });
    await requested;
    await points.click();
    await expect(slider).toBeEnabled();
    await slider.fill('310');
    const sample = await frame();
    const response = page.waitForResponse(image_url);
    release();
    await (await response).finished();
    await page.waitForLoadState('load');
    await expect(points).toHaveAttribute('aria-pressed', 'true');
    await expect(slider).toHaveValue('310');
    expect(await frame() === sample).toBe(true);
    await page.getByRole('button', { name: 'Image', exact: true }).click();
    await expect(slider).toBeEnabled();
    expect(await frame() !== sample).toBe(true);
    await expect(page.getByRole('alert')).toHaveCount(0);
});

test('a failed image leaves numeric samples usable and can be retried in place', async ({ page }) => {
    const image_url = '**/demos/SEED.JPG';
    await page.route(image_url, route => route.abort());
    await page.goto('/#demos/diffusion');
    const demo = page.locator('.diffusion');
    const slider = demo.getByRole('slider');
    await expect(demo.getByRole('alert')).toBeVisible();
    await expect(slider).toBeDisabled();
    await demo.getByRole('button', { name: 'Signal', exact: true }).click();
    await expect(demo.getByRole('alert')).toBeHidden();
    await slider.fill('125');
    await page.unroute(image_url);
    await demo.getByRole('button', { name: 'Image', exact: true }).click();
    await expect(slider).toBeEnabled();
    await expect(slider).toHaveValue('125');
    await expect(demo.getByRole('alert')).toBeHidden();
});
