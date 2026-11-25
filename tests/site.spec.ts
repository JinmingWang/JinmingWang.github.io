import { test, expect, type Page } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import type { Publications, About, Experiences, Demos, Contact } from '../src/types';
const publications: Publications = JSON.parse(readFileSync('content/publications.json', 'utf8'));
const about: About = JSON.parse(readFileSync('content/about.json', 'utf8'));
const experiences: Experiences = JSON.parse(readFileSync('content/experiences.json', 'utf8'));
const demos: Demos = JSON.parse(readFileSync('content/demos.json', 'utf8'));
const contact: Contact = JSON.parse(readFileSync('content/contact.json', 'utf8'));
import { parseHash } from '../src/navigation';

async function openDemo(page: Page, demo_index: number) {
    await page.goto('/#demos');
    await page.getByRole('button', { name: 'English', exact: true }).click();
    await page.locator('.demo-section .section-header').nth(demo_index).click();
    await expect(page.locator('.demo-mount button').first()).toBeVisible();
}
async function readCanvas(page: Page) {
    return page.locator('canvas').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
}

test('chapter navigation, direct links, refresh, history, and fallback', async ({ page }) => {
    expect(parseHash('#invalid')).toBe('about');
    await page.goto('/#publications');
    await expect(page.locator('h1')).toHaveText('Publications');
    await page.reload();
    await expect(page.locator('h1')).toHaveText('Publications');
    await page.getByRole('link', { name: 'Experiences', exact: true }).click();
    await expect(page.locator('h1')).toHaveText('Experiences');
    await page.goBack();
    await expect(page.locator('h1')).toHaveText('Publications');
    await page.goForward();
    await expect(page.locator('h1')).toHaveText('Experiences');
    await page.goto('/#invalid');
    await expect(page.locator('h1')).toHaveText('About Me');
    await page.goto('/');
    await expect(page.locator('h1')).toHaveText('About Me');
});

test('all content and publication images survive both languages', async ({ page }) => {
    const browser_errors: string[] = [];
    page.on('pageerror', (error) => browser_errors.push(error.message));
    for (const language_code of ['en', 'zh'] as const) {
        await page.goto('/');
        await page.getByRole('button', { name: language_code === 'en' ? 'English' : '中文', exact: true }).click();
        for (const [chapter_id, chapter_data] of Object.entries({ about, experiences, demos, publications, contact })) {
            await page.locator(`nav a[href="#${chapter_id}"]`).click();
            await expect(page.locator('h1')).toHaveText(chapter_data.title[language_code]);
        }
        await page.locator('nav a[href="#publications"]').click();
        await expect(page.locator('.publication-item')).toHaveCount(4);
        for (const [publication_index, publication] of publications.publications.entries()) {
            const item = page.locator('.publication-item').nth(publication_index);
            await expect(item.locator('.section-header')).toContainText(publication.title[language_code]);
            await expect(item.locator('.publication-abstract p')).toHaveText(publication.abstract[language_code]);
            await expect(item.locator('a')).toHaveAttribute('href', publication.url);
            await item.locator('img').scrollIntoViewIfNeeded();
            await expect.poll(() => item.locator('img').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
        }
        await expect(page.locator('html')).toHaveAttribute('lang', language_code);
    }
    expect(browser_errors).toEqual([]);
});

test('timezone default and keyboard collapsible sections', async ({ browser }) => {
    const context = await browser.newContext({ timezoneId: 'Asia/Shanghai' });
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173');
    await expect(page.locator('h1')).toHaveText('自我介绍');
    const section_button = page.locator('.section-header').first();
    await section_button.focus();
    await page.keyboard.press('Enter');
    await expect(section_button).toHaveAttribute('aria-expanded', 'false');
    await page.keyboard.press('Space');
    await expect(section_button).toHaveAttribute('aria-expanded', 'true');
    await context.close();
});

test('classification regenerates and language changes retain its data', async ({ page }) => {
    await openDemo(page, 0);
    const initial_canvas = await readCanvas(page);
    await page.getByRole('button', { name: '中文', exact: true }).click();
    await expect(page.getByRole('button', { name: '重新生成', exact: true })).toBeVisible();
    expect(await readCanvas(page)).toBe(initial_canvas);
    await page.getByRole('button', { name: '重新生成', exact: true }).click();
    expect(await readCanvas(page)).not.toBe(initial_canvas);
});

test('diffusion slider, reset, and language preserve timestep', async ({ page }) => {
    await openDemo(page, 1);
    await page.getByRole('slider').fill('0');
    await expect(page.locator('#diffusion-t-display')).toHaveText('t = 0');
    const original_canvas = await readCanvas(page);
    await page.getByRole('slider').fill('200');
    expect(await readCanvas(page)).not.toBe(original_canvas);
    await page.getByRole('button', { name: '中文', exact: true }).click();
    await expect(page.getByRole('slider')).toHaveValue('200');
    await page.getByRole('button', { name: '重置', exact: true }).click();
    await expect(page.getByRole('slider')).toHaveValue('500');
});

test('urban trajectories, walks, graph, and sample navigation', async ({ page }) => {
    const data_loaded = page.waitForResponse('**/demos/urban/0-trajectories.webp');
    await openDemo(page, 2);
    expect((await data_loaded).ok()).toBeTruthy();
    await expect(page.locator('canvas')).toHaveAttribute('data-frame', '0-trajectories');
    await expect.poll(async () => (await readCanvas(page)).length).toBeGreaterThan(5000);
    const initial_canvas = await readCanvas(page);
    const walks_loaded = page.waitForResponse('**/demos/urban/0-walks.webp');
    await page.getByRole('button', { name: 'Walks', exact: true }).click();
    await walks_loaded;
    await page.waitForFunction(() => document.querySelector('canvas')?.dataset.frame === '0-walks');
    expect(await readCanvas(page)).not.toBe(initial_canvas);
    await page.getByRole('button', { name: 'Graph', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('canvas')?.dataset.frame === '0-graph');
    const graph_canvas = await readCanvas(page);
    await page.getByRole('button', { name: 'Next Sample', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('canvas')?.dataset.frame === '1-graph');
    expect(await readCanvas(page)).not.toBe(graph_canvas);
    await page.getByRole('button', { name: '中文', exact: true }).click();
    await expect(page.getByRole('button', { name: '下一个样本', exact: true })).toBeVisible();
});

test('MNIST drawing, prediction, translation, and clearing', async ({ page }) => {
    const model_loaded = page.waitForResponse('**/demos/model.json');
    await openDemo(page, 3);
    await model_loaded;
    await page.getByRole('button', { name: 'Clear', exact: true }).click();
    const canvas_box = await page.locator('canvas').boundingBox();
    if (!canvas_box) throw new Error('Missing canvas');
    await page.mouse.move(canvas_box.x + 100, canvas_box.y + 50);
    await page.mouse.down();
    await page.mouse.move(canvas_box.x + 110, canvas_box.y + 200, { steps: 12 });
    await page.mouse.up();
    const drawn_canvas = await readCanvas(page);
    await page.getByRole('button', { name: 'Classify', exact: true }).click();
    await expect(page.locator('#mnist-results')).toContainText('Prediction');
    await page.getByRole('button', { name: '中文', exact: true }).click();
    expect(await readCanvas(page)).toBe(drawn_canvas);
    await expect(page.locator('#mnist-results')).toContainText('预测');
    await page.getByRole('button', { name: '清除', exact: true }).click();
    await expect(page.locator('#mnist-results')).toBeEmpty();
});

test('RL training stops, resumes, resets, and cannot run after closing', async ({ page }) => {
    await openDemo(page, 4);
    await page.getByRole('button', { name: 'Start Training', exact: true }).click();
    await expect.poll(() => page.locator('#rl-stats').innerText()).not.toContain('Steps: 0');
    await page.getByRole('button', { name: 'Stop', exact: true }).click();
    const stopped_stats = await page.locator('#rl-stats').innerText();
    await page.waitForTimeout(180);
    expect(await page.locator('#rl-stats').innerText()).toBe(stopped_stats);
    await page.getByRole('button', { name: '中文', exact: true }).click();
    await expect(page.locator('#rl-stats')).toContainText('步数');
    await page.getByRole('button', { name: '开始训练', exact: true }).click();
    const detached_stats = await page.locator('#rl-stats').elementHandle();
    await page.locator('.demo-section .section-header').nth(4).click();
    const closed_stats = await detached_stats!.textContent();
    await page.waitForTimeout(180);
    expect(await detached_stats!.textContent()).toBe(closed_stats);
    await page.locator('.demo-section .section-header').nth(4).click();
    await expect(page.locator('#rl-stats')).toContainText('步数: 0');
    await page.getByRole('button', { name: '开始训练', exact: true }).click();
    await page.getByRole('button', { name: '重置', exact: true }).click();
    await expect(page.locator('#rl-stats')).toContainText('步数: 0');
    await page.getByRole('button', { name: '清空网格', exact: true }).click();
    await expect(page.getByRole('button', { name: '开始训练', exact: true })).toBeEnabled();
});

test('all demos reopen without duplicate controls or errors', async ({ page }) => {
    const browser_errors: string[] = [];
    page.on('pageerror', (error) => browser_errors.push(error.message));
    await page.goto('/#demos');
    for (let cycle = 0; cycle < 2; cycle++) {
        for (let demo_index = 0; demo_index < demos.sections.length; demo_index++) {
            const header = page.locator('.demo-section .section-header').nth(demo_index);
            await header.click();
            await expect(page.locator('.demo-mount button')).toHaveCount([1, 1, 4, 2, 9, 2][demo_index]);
            await expect(page.locator('canvas')).toHaveCount(1);
            await header.click();
            await expect(page.locator('canvas')).toHaveCount(0);
        }
    }
    await page.locator('.demo-section .section-header').nth(4).click();
    await page.getByRole('button', { name: 'Start Training', exact: true }).click();
    const detached_stats = await page.locator('#rl-stats').elementHandle();
    await page.locator('nav a[href="#about"]').click();
    const closed_stats = await detached_stats!.textContent();
    await page.waitForTimeout(180);
    expect(await detached_stats!.textContent()).toBe(closed_stats);
    expect(browser_errors).toEqual([]);
});

test('asset errors are visible and reopening retries', async ({ page }) => {
    for (const [demo_index, asset_path] of [[1, 'SEED.JPG'], [2, 'urban/0-trajectories.webp'], [3, 'model.json']] as const) {
        await page.route(`**/demos/${asset_path}`, (route) => route.fulfill({ status: 404, body: '' }));
        await openDemo(page, demo_index);
        await expect(page.getByRole('alert')).toBeVisible();
        await page.getByRole('button', { name: '中文', exact: true }).click();
        await expect(page.getByRole('alert')).toContainText('演示加载失败');
        await page.unroute(`**/demos/${asset_path}`);
        await page.locator('.demo-section .section-header').nth(demo_index).click();
        const recovered_response = page.waitForResponse(`**/demos/${asset_path}`);
        await page.locator('.demo-section .section-header').nth(demo_index).click();
        expect((await recovered_response).ok()).toBeTruthy();
        await expect(page.getByRole('alert')).toHaveCount(0);
    }
});

test('mobile layout, scaled canvas interaction, and screenshots', async ({ page }) => {
    await page.goto('/');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1440);
    await page.screenshot({ path: 'test-results/site-desktop.png', fullPage: true, animations: 'disabled' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: 'test-results/site-mobile.png', fullPage: true, animations: 'disabled' });
    for (const chapter_id of ['about', 'experiences', 'publications', 'contact', 'demos']) {
        await page.locator(`nav a[href="#${chapter_id}"]`).click();
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    }
    await page.locator('.demo-section .section-header').nth(4).click();
    await expect(page.getByRole('button', { name: 'Trap', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Trap', exact: true }).click();
    await page.locator('canvas').scrollIntoViewIfNeeded();
    const canvas_box = await page.locator('canvas').boundingBox();
    if (!canvas_box) throw new Error('Missing canvas');
    await page.mouse.click(canvas_box.x + canvas_box.width * 0.75, canvas_box.y + canvas_box.height * 0.65);
    const pixel = await page.locator('canvas').evaluate((canvas: HTMLCanvasElement) => [...canvas.getContext('2d')!.getImageData(284, 244, 1, 1).data]);
    expect(pixel.slice(0, 3)).toEqual([139, 0, 0]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await page.screenshot({ path: 'test-results/demo-mobile.png', fullPage: true, animations: 'disabled' });
});

test('production output excludes source utilities and preserves public assets', () => {
    expect(readdirSync('dist')).not.toContain('batch.pth');
    expect(readdirSync('dist/demos')).not.toContain('batch_data.json');
    expect(readdirSync('dist/demos/urban').filter((file_name) => file_name.endsWith('.webp'))).toHaveLength(96);
    expect(readdirSync('dist')).not.toContain('convert_batch_to_json.py');
    for (const publication of publications.publications) expect(readFileSync(`dist/${publication.image}`).length).toBeGreaterThan(0);
    for (const asset_path of ['model.json', 'urban/0-trajectories.webp', 'SEED.JPG']) expect(readFileSync(`dist/demos/${asset_path}`).length).toBeGreaterThan(0);
});

test('closing cancels a pending demo fetch and Escape closes active sections', async ({ page }) => {
    let releaseResponse: () => void = () => {};
    const response_gate = new Promise<void>((resolve) => { releaseResponse = resolve; });
    await page.route('**/demos/model.json', async (route) => {
        await response_gate;
        await route.fulfill({ status: 200, contentType: 'application/json', body: readFileSync('public/demos/model.json', 'utf8') }).catch(() => {});
    });
    const pending_request = page.waitForRequest('**/demos/model.json');
    await openDemo(page, 3);
    await pending_request;
    const cancelled_request = page.waitForEvent('requestfailed', (request) => request.url().endsWith('/demos/model.json'));
    await page.keyboard.press('Escape');
    await expect(page.locator('canvas')).toHaveCount(0);
    await cancelled_request;
    releaseResponse();
    await expect(page.getByRole('alert')).toHaveCount(0);
    await page.locator('nav a[href="#about"]').click();
    await expect(page.locator('h1')).toHaveText('About Me');
    await page.keyboard.press('Escape');
    for (const section_button of await page.locator('.section-header').all()) await expect(section_button).toHaveAttribute('aria-expanded', 'false');
});

test('urban images load on demand, survive rapid switches, and wrap through all samples', async ({ page }) => {
    const requested_images: string[] = [];
    const requested_batches: string[] = [];
    page.on('request', (request) => {
        if (request.url().includes('/demos/urban/')) requested_images.push(request.url());
        if (request.url().includes('batch_data')) requested_batches.push(request.url());
    });
    await page.goto('/');
    expect(requested_images).toHaveLength(0);
    await openDemo(page, 2);
    await expect(page.locator('canvas')).toHaveAttribute('data-frame', '0-trajectories');
    expect(requested_images).toHaveLength(1);
    await page.getByRole('button', { name: '中文', exact: true }).click();
    await expect(page.getByRole('button', { name: '下一个样本', exact: true })).toBeVisible();
    expect(requested_images).toHaveLength(1);
    await page.getByRole('button', { name: 'English', exact: true }).click();
    await page.getByRole('button', { name: 'Walks', exact: true }).click();
    await page.getByRole('button', { name: 'Graph', exact: true }).click();
    await expect(page.locator('canvas')).toHaveAttribute('data-frame', '0-graph');
    for (let sample_index = 1; sample_index <= 32; sample_index++) {
        await page.getByRole('button', { name: 'Next Sample', exact: true }).click();
        await expect(page.locator('canvas')).toHaveAttribute('data-frame', `${sample_index % 32}-graph`);
    }
    expect(requested_batches).toHaveLength(0);
    await expect(page.getByRole('alert')).toHaveCount(0);
});

test('forest fire replay preserves the recording and step across languages', async ({ page }) => {
    await openDemo(page, 5);
    const slider = page.getByRole('slider');
    const counts = page.locator('.forest-states dd');
    await expect(counts).toHaveText(['1,249', '1', '0']);
    await slider.fill('30');
    await expect(counts).toHaveText(['863', '139', '248']);
    await page.getByRole('button', { name: '中文', exact: true }).click();
    await expect(slider).toHaveValue('30');
    await expect(page.getByText('火势蔓延', { exact: true })).toBeVisible();
    await slider.fill('65');
    await page.getByRole('button', { name: '播放', exact: true }).click();
    await expect(slider).toHaveValue('66');
    await expect(page.getByText('火已熄灭')).toBeVisible();
    await page.getByRole('button', { name: '播放', exact: true }).click();
    await page.getByRole('button', { name: '暂停', exact: true }).click();
    await page.getByRole('button', { name: '重新开始', exact: true }).click();
    await expect(slider).toHaveValue('0');
    await expect(counts).toHaveText(['1,249', '1', '0']);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(slider).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('forest playground uses the shared demo width and stacking breakpoint', async ({ page }) => {
    await openDemo(page, 5);
    for (const width of [1600, 1201, 1200, 390]) {
        await page.setViewportSize({ width, height: 900 });
        const description = (await page.locator('.demo-explanation').boundingBox())!;
        const replay = (await page.locator('.forest-replay').boundingBox())!;
        const map = (await page.locator('.forest-map canvas').boundingBox())!;
        if (width > 1200) {
            expect(replay.x).toBeGreaterThan(description.x + description.width);
            expect(replay.y).toBeCloseTo(description.y);
        } else {
            expect(replay.y).toBeGreaterThan(description.y + description.height);
        }
        const expected_width = width > 1200 ? 350 : Math.min(350, description.width);
        expect(replay.width).toBeCloseTo(expected_width);
        expect(map.width).toBeCloseTo(replay.width);
    }
});

test('JimmyTorch project links to its repository in both languages', async ({ page }) => {
    await page.goto('/#experiences');
    await page.getByRole('button', { name: /JimmyTorch/ }).click();
    const repository = 'https://github.com/JinmingWang/JimmyTorch';
    for (const [language, link_label] of [['English', 'View on GitHub'], ['中文', '查看 GitHub 仓库']]) {
        await page.getByRole('button', { name: language, exact: true }).click();
        const link = page.getByRole('link', { name: link_label, exact: true });
        await expect(link).toBeVisible();
        await expect(link).toHaveAttribute('href', repository);
    }
});
