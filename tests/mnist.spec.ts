import { test, expect } from '@playwright/test';

// Regressions for the drawing pipeline, independent of the official MNIST test set.
test('MNIST recognizes sparse strokes at different sizes and offsets on a narrow screen', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 840 });
    await page.goto('/#demos/mnist');
    const pad = page.locator('.mnist-pad canvas');
    const clear = page.getByRole('button', { name: 'Clear', exact: true });
    const classify = page.getByRole('button', { name: 'Classify', exact: true });
    const answer = page.locator('.mnist-answer b');
    await expect(classify).toBeDisabled();
    await expect(page.locator('#mnist-results')).toBeEmpty();
    for (const [digit, strokes] of [
        [1, [[[65, 20], [65, 43]]]],
        [7, [[[5, 6], [88, 6], [36, 94]]]],
        [0, [[[30, 51], [20, 57], [16, 72], [19, 88], [29, 94], [38, 88], [43, 69], [39, 56], [30, 51]]]],
        [4, [[[38, 15], [25, 59], [76, 59]], [[63, 15], [63, 86]]]],
    ] as const) {
        await clear.click();
        await pad.scrollIntoViewIfNeeded();
        const box = (await pad.boundingBox())!;
        for (const stroke of strokes) {
            for (const [index, [x, y]] of stroke.entries()) {
                await page.mouse.move(box.x + x * box.width / 100, box.y + y * box.height / 100);
                if (!index) await page.mouse.down();
            }
            await page.mouse.up();
        }
        await expect(answer).toHaveText(String(digit));
        await expect(page.locator('.mnist-bars span')).toHaveCount(10);
        await expect.poll(() => page.locator('#mnist-results img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(28);
    }
    await clear.click();
    await expect(classify).toBeDisabled();
    await expect(page.locator('#mnist-results')).toBeEmpty();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
