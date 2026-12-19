import { test, expect, type Page } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import type { Publications, About, Experiences, Demos, Contact, Profile, Language } from '../src/types';
import { parseHash } from '../src/navigation';
const profile: Profile = JSON.parse(readFileSync('content/profile.json', 'utf8'));
const publications: Publications = JSON.parse(readFileSync('content/publications.json', 'utf8'));
const about: About = JSON.parse(readFileSync('content/about.json', 'utf8'));
const experiences: Experiences = JSON.parse(readFileSync('content/experiences.json', 'utf8'));
const demos: Demos = JSON.parse(readFileSync('content/demos.json', 'utf8'));
const contact: Contact = JSON.parse(readFileSync('content/contact.json', 'utf8'));

async function expectAbout(page: Page, language: Language = 'en') {
    await expect(page.locator('nav a[aria-current="page"]')).toHaveAccessibleName(about.title[language]);
    await expect(page.locator('h1')).toContainText(profile.name[language]);
    await expect(page.locator('.bio-grid .section-header')).toHaveCount(2);
}

async function openDemo(page: Page, demo_index: number) {
    await page.goto('/#demos');
    await page.getByRole('button', { name: 'English', exact: true }).click();
    await page.locator('.demo-section .section-header').nth(demo_index).click();
    const section = demos.sections[demo_index];
    await expect(page).toHaveURL(`/#demos/${section.id}`);
    await expect(page.locator('h1')).toHaveText(section.title.en);
    await expect(page.locator('.demo-hint')).toHaveText(section.hint.en);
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
    await expectAbout(page);
    await page.goto('/');
    await expectAbout(page);
});

test('demo deep links survive reload, wrap in both directions and return to the gallery', async ({ page }) => {
    await page.goto('/#demos/classification');
    await expect(page.locator('.classifier')).toBeVisible();
    await page.reload();
    await expect(page.locator('.classifier')).toBeVisible();
    await page.getByRole('link', { name: 'Previous demo' }).click();
    await expect(page).toHaveURL('/#demos/forest');
    await expect(page.locator('.forest-replay')).toBeVisible();
    await page.getByRole('link', { name: 'Next demo' }).click();
    await expect(page).toHaveURL('/#demos/classification');
    await expect(page.locator('.classifier')).toBeVisible();
    await expect(page.locator('canvas')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL('/#demos');
    await expect(page.locator('#open-classification')).toBeFocused();
    await expect(page.locator('.demo-section')).toHaveCount(demos.sections.length);
});

test('theme selections persist and Escape dismisses the picker without closing a demo', async ({ page }) => {
    await page.goto('/');
    const picker = page.locator('.theme-toggle');
    const themes = page.locator('#themes');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'code');
    for (const [name, id] of [['Retro terminal', 'retro'], ['Neon pop', 'neon'], ['Pixel arcade', 'pixel'], ['Paper', 'paper']]) {
        await picker.click();
        await themes.getByRole('button', { name, exact: true }).click();
        await expect(picker).toHaveAttribute('aria-expanded', 'false');
        await expect(page.locator('html')).toHaveAttribute('data-theme', id);
    }
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'paper');
    await page.locator('nav a[href="#demos"]').click();
    await page.locator('#open-forest').click();
    const step = page.locator('#forest-step');
    await step.fill('24');
    await picker.click();
    await expect(themes.getByRole('button', { name: 'Paper' })).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Escape');
    await expect(themes).toBeHidden();
    await expect(picker).toBeFocused();
    await expect(page).toHaveURL('/#demos/forest');
    await expect(step).toHaveValue('24');
    await page.getByRole('button', { name: '中文', exact: true }).click();
    await picker.click();
    await themes.getByRole('button', { name: '代码' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'code');
    await expect(step).toHaveValue('24');
});

test('all content and publication images survive both languages', async ({ page }) => {
    const browser_errors: string[] = [];
    page.on('pageerror', (error) => browser_errors.push(error.message));
    for (const language_code of ['en', 'zh'] as const) {
        await page.goto('/');
        await page.getByRole('button', { name: language_code === 'en' ? 'English' : '中文', exact: true }).click();
        for (const [chapter_id, chapter_data] of Object.entries({ about, experiences, demos, publications, contact })) {
            await page.locator(`nav a[href="#${chapter_id}"]`).click();
            if (chapter_id === 'about') await expectAbout(page, language_code);
            else await expect(page.locator('h1')).toHaveText(chapter_data.title[language_code]);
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
    await expectAbout(page, 'zh');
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
    await expect(page.getByRole('button', { name: 'Denoise' })).toBeEnabled();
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
    const steps = page.locator('#rl-steps');
    await expect(steps).toHaveText('Steps: 0');
    await page.getByRole('button', { name: 'Start Training', exact: true }).click();
    await expect(steps).toHaveText(/^Steps: [1-9]/);
    await page.getByRole('button', { name: 'Stop', exact: true }).click();
    const stopped_stats = await page.locator('#rl-stats').innerText();
    await page.waitForTimeout(450);
    expect(await page.locator('#rl-stats').innerText()).toBe(stopped_stats);
    await page.getByRole('button', { name: '中文', exact: true }).click();
    await expect(steps).toHaveText(/^步数: [1-9]/);
    const paused_at = await steps.innerText();
    await page.getByRole('button', { name: '开始训练', exact: true }).click();
    await expect(steps).not.toHaveText(paused_at);
    const detached_stats = await page.locator('#rl-stats').elementHandle();
    await page.locator('.demo-back').click();
    await expect(page.locator('#rl-stats')).toHaveCount(0);
    const closed_stats = await detached_stats!.textContent();
    await page.waitForTimeout(450);
    expect(await detached_stats!.textContent()).toBe(closed_stats);
    await page.locator('#open-flight').click();
    await expect(steps).toHaveText('步数: 0');
    await page.getByRole('button', { name: '开始训练', exact: true }).click();
    await expect(steps).toHaveText(/^步数: [1-9]/);
    await page.getByRole('button', { name: '8 字', exact: true }).click();
    await expect(page.locator('canvas')).toHaveAttribute('data-mode', 'eight');
    await page.getByRole('button', { name: '重置', exact: true }).click();
    await expect(steps).toHaveText('步数: 0');
    await expect(page.locator('canvas')).toHaveAttribute('data-mode', 'orbit');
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
            await expect(page.locator('.demo-mount button')).toHaveCount([4, 7, 5, 2, 5, 2][demo_index]);
            await expect(page.locator('canvas')).toHaveCount(1);
            await page.locator('.demo-back').click();
            await expect(page.locator('canvas')).toHaveCount(0);
        }
    }
    await page.locator('.demo-section .section-header').nth(4).click();
    await page.getByRole('button', { name: 'Start Training', exact: true }).click();
    const detached_stats = await page.locator('#rl-stats').elementHandle();
    await page.locator('nav a[href="#about"]').click();
    await expectAbout(page);
    const closed_stats = await detached_stats!.textContent();
    await page.waitForTimeout(450);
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
        await page.locator('.demo-back').click();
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
    await page.locator('#open-flight').click();
    const canvas = page.locator('.rl-flight canvas');
    await expect(canvas).toHaveAttribute('data-mode', 'orbit');
    await canvas.scrollIntoViewIfNeeded();
    const canvas_box = await canvas.boundingBox();
    if (!canvas_box) throw new Error('Missing canvas');
    await canvas.click({ position: { x: canvas_box.width * 0.75, y: canvas_box.height * 0.65 } });
    await expect(canvas).toHaveAttribute('data-mode', 'manual');
    await expect(page.getByRole('button', { name: 'Manual' })).toHaveAttribute('aria-pressed', 'true');
    const manual_canvas = await readCanvas(page);
    await canvas.press('ArrowLeft');
    expect(await readCanvas(page)).not.toBe(manual_canvas);
    await page.getByRole('button', { name: 'Figure 8' }).click();
    await expect(canvas).toHaveAttribute('data-mode', 'eight');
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
    await expectAbout(page);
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
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openDemo(page, 5);
    await page.evaluate(async () => { await document.fonts.ready; });
    for (const width of [1600, 1200, 761, 760, 390]) {
        await page.setViewportSize({ width, height: 900 });
        const description = (await page.locator('.demo-explanation').boundingBox())!;
        const panel = (await page.locator('.demo-canvas-container').boundingBox())!;
        const method = (await page.locator('.demo-method').boundingBox())!;
        const mount = (await page.locator('.demo-mount').boundingBox())!;
        const replay = (await page.locator('.forest-replay').boundingBox())!;
        const map = (await page.locator('.forest-map canvas').boundingBox())!;
        if (width > 760) {
            expect(panel.x).toBeGreaterThan(description.x + description.width);
            expect(panel.y).toBeCloseTo(description.y);
        } else {
            expect(panel.y).toBeGreaterThan(description.y + description.height);
            expect(method.y).toBeGreaterThan(panel.y + panel.height);
        }
        expect(replay.width).toBeCloseTo(mount.width);
        expect(replay.width).toBeLessThanOrEqual(440);
        if (width === 1600) expect(replay.width).toBeCloseTo(440);
        if (width === 390) expect(panel.width).toBeCloseTo(description.width);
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

test('narrow navigation fits in both languages with each theme', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    for (const width of [320, 390, 1001, 1071]) {
        await page.setViewportSize({ width, height: 800 });
        for (const language of ['en', 'zh']) {
            await page.locator(`.language-selector [lang="${language}"]`).click();
            for (const id of ['code', 'retro', 'neon', 'paper', 'pixel']) {
                await page.locator('.theme-toggle').click();
                await page.locator(`#themes [data-theme="${id}"]`).click();
                const layout = await page.evaluate(async () => {
                    await document.fonts.ready;
                    const links = [...document.querySelectorAll('nav a')].map(a => a.getBoundingClientRect());
                    const button = document.querySelector('.language-selector [lang="zh"]')!;
                    return {
                        fits: document.documentElement.scrollWidth <= window.innerWidth,
                        spaced: links.slice(1).every((link, i) => link.left - links[i].right > 3),
                        single_line: button.scrollHeight <= button.clientHeight
                    };
                });
                expect(layout, `${language} / ${id} / ${width}`).toEqual({ fits: true, spaced: true, single_line: true });
            }
        }
    }
});

test('profile photo fits the viewport without navigating or collapsing the current chapter', async ({ page }) => {
    for (const [language, width, height] of [['en', 1440, 900], ['zh', 320, 568]] as const) {
        await page.setViewportSize({ width, height });
        await page.goto('/#publications');
        await page.locator(`.language-selector [lang="${language}"]`).click();
        const paper = page.locator('.publication-item').first();
        await paper.getByRole('button', { name: language === 'en' ? 'Abstract' : '摘要' }).click();
        const avatar = page.getByRole('button', { name: language === 'en' ? 'Enlarge profile photo' : '放大头像' });
        await avatar.click();
        const viewer = page.getByRole('dialog');
        const image = viewer.locator('img');
        await expect(image).toHaveAttribute('src', profile.profilePicture);
        await expect(image).toBeInViewport({ ratio: 0.99 });
        const size = await image.evaluate(async (img: HTMLImageElement) => {
            await img.decode();
            return { width: img.width, ratio: img.width / img.height, original: img.naturalWidth / img.naturalHeight };
        });
        expect(size.width).toBeGreaterThan(Math.min(400, width * .7));
        expect(size.ratio).toBeCloseTo(size.original, 2);
        const close = viewer.getByRole('button', { name: language === 'en' ? 'Close' : '关闭' });
        await expect(close).toBeVisible();
        if (language === 'en') await page.keyboard.press('Escape');
        else await close.click();
        await expect(viewer).toBeHidden();
        await expect(avatar).toBeFocused();
        await avatar.press('Enter');
        await expect(viewer).toBeVisible();
        await page.mouse.click(2, 2);
        await expect(viewer).toBeHidden();
        await expect(page).toHaveURL('/#publications');
        await expect(paper.locator('.publication-abstract')).toBeVisible();
        await page.getByRole('link', { name: profile.name[language], exact: true }).click();
        await expectAbout(page, language);
    }
});

test('paper figures enlarge independently of abstracts and preserve the reader’s position', async ({ page }) => {
    await page.goto('/#publications');
    const paper = page.locator('.publication-item').first();
    await expect(paper.locator('.publication-abstract')).toBeHidden();
    await paper.getByRole('button', { name: 'Abstract' }).click();
    const thumbnail = paper.locator('.figure-preview');
    await thumbnail.click();
    const viewer = page.getByRole('dialog');
    await expect(viewer).toBeVisible();
    await expect(viewer.locator('img')).toHaveAttribute('src', publications.publications[0].image);
    await page.keyboard.press('Escape');
    await expect(viewer).toBeHidden();
    await expect(thumbnail).toBeFocused();
    await expect(paper.locator('.publication-abstract')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(paper.locator('.publication-abstract')).toBeHidden();
});

test('city motion can be paused and follows reduced-motion preferences', async ({ page }) => {
    await page.goto('/');
    const path = page.locator('.city .pulse').first();
    await expect(path).toHaveCSS('animation-play-state', 'running');
    await page.getByRole('button', { name: 'Pause city' }).click();
    await expect(path).toHaveCSS('animation-play-state', 'paused');
    await page.getByRole('button', { name: 'Animate city' }).click();
    await expect(path).toHaveCSS('animation-play-state', 'running');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(path).toHaveCSS('animation-name', 'none');
    await expect(page.locator('.motion-control')).toBeHidden();
});

test('a touch release selects the flight path even when the browser suppresses click', async ({ page }) => {
    await page.goto('/#demos/flight');
    const canvas = page.locator('.rl-flight canvas');
    await canvas.click();
    await expect(canvas).toHaveAttribute('data-mode', 'manual');
    const button = page.locator('#rl-eight');
    const box = (await button.boundingBox())!;
    await button.dispatchEvent('pointerup', {
        pointerType: 'touch', isPrimary: true,
        clientX: box.x + box.width / 2, clientY: box.y + box.height / 2
    });
    await expect(canvas).toHaveAttribute('data-mode', 'eight');
});
