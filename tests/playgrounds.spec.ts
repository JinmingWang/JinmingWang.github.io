import { expect, test } from '@playwright/test';

test('classification adds samples by pointer or keyboard and undo restores the fit', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/#demos/classification');
    const output = page.locator('.classifier output');
    const canvas = page.locator('.classifier canvas');
    const undo = page.getByRole('button', { name: 'Undo' });
    await expect(undo).toBeDisabled();
    const initial = await output.textContent();
    await page.getByRole('button', { name: 'Cross', exact: true }).click();
    await canvas.click({ position: { x: 20, y: 40 } });
    await expect(output).toHaveText(/\/ 41$/);
    await canvas.press('ArrowRight');
    await canvas.press('Enter');
    await expect(output).toHaveText(/\/ 42$/);
    await undo.click();
    await undo.click();
    await expect(output).toHaveText(initial!);
    await expect(undo).toBeDisabled();
});

test('diffusion reuses the noise, compares on hold and stops on manual input', async ({ page }) => {
    await page.goto('/#demos/diffusion');
    const denoise = page.getByRole('button', { name: 'Denoise' });
    const slider = page.getByRole('slider');
    const canvas = page.locator('.diffusion canvas');
    await expect(denoise).toBeEnabled();
    await slider.fill('335');
    const initial = await canvas.evaluate((node: HTMLCanvasElement) => node.toDataURL());
    await denoise.click();
    await expect(slider).not.toHaveValue('335');
    await slider.fill('335');
    await expect(denoise).toBeEnabled();
    expect(await canvas.evaluate((node: HTMLCanvasElement) => node.toDataURL())).toBe(initial);
    await canvas.focus();
    await page.keyboard.down('Space');
    await expect(page.locator('.diffusion-image img')).toHaveCSS('opacity', '1');
    await page.keyboard.up('Space');
    await expect(page.locator('.diffusion-image img')).toHaveCSS('opacity', '0');
    await expect(slider).toHaveValue('335');
});

test('urban lens releases without dragging and previous sample wraps around', async ({ page }) => {
    await page.goto('/#demos/urban');
    const canvas = page.locator('.urban canvas');
    await expect(canvas).toHaveAttribute('data-frame', '0-trajectories');
    const pixel = () => canvas.evaluate((node: HTMLCanvasElement) =>
        node.getContext('2d')!.getImageData(20, 20, 1, 1).data[0]);
    const original = await pixel();
    await canvas.hover();
    await page.mouse.down();
    expect(await pixel()).toBeLessThan(original);
    await page.mouse.up();
    expect(await pixel()).toBe(original);
    await page.getByRole('button', { name: 'Previous Sample' }).click();
    await expect(canvas).toHaveAttribute('data-frame', '31-trajectories');
    await page.getByRole('slider').fill('11');
    await expect(canvas).toHaveAttribute('data-frame', '10-trajectories');
});

test('forest timeline and playback speed remain aligned when switching languages', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 820 });
    await page.goto('/#demos/forest');
    const timeline = page.locator('.forest-timeline');
    const speed = page.getByRole('combobox', { name: 'Playback speed' });
    await speed.selectOption('2');
    await timeline.click();
    await expect(page.getByRole('slider')).toHaveValue('33');
    await expect(timeline).toHaveCSS('--progress', '50%');
    await page.getByRole('button', { name: '中文', exact: true }).click();
    await expect(page.getByRole('combobox', { name: '播放速度' })).toHaveValue('2');
    await expect(page.getByRole('slider')).toHaveValue('33');
});
