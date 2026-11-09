import { chromium } from '@playwright/test';
import ts from 'typescript';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

// Run from the repository root: npm run render:urban
const batch_data = JSON.parse(gunzipSync(readFileSync('data/batch_data.json.gz')).toString());
const sample_count = batch_data.trajs.length;
const modes = ['trajectories', 'walks', 'graph'];
const output_dir = 'public/demos/urban';
mkdirSync(output_dir, { recursive: true });
const renderer_source = ts.transpileModule(readFileSync('scripts/urban-renderer.ts', 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None }
}).outputText;
const browser = await chromium.launch({ headless: true });
try {
    const page = await browser.newPage();
    await page.setContent('<canvas></canvas>');
    await page.addScriptTag({ content: renderer_source });
    await page.evaluate((data) => { window.batch_data = data; }, batch_data);
    let total_bytes = 0;
    for (let sample_index = 0; sample_index < sample_count; sample_index++) {
        for (const mode of modes) {
            const image_url = await page.evaluate(({ sample_index, mode }) => {
                const canvas = document.querySelector('canvas');
                renderSample(canvas, window.batch_data, sample_index, mode);
                return canvas.toDataURL('image/webp', 0.75);
            }, { sample_index, mode });
            if (!image_url.startsWith('data:image/webp;')) throw new Error('WebP encoder unavailable');
            const image_bytes = Buffer.from(image_url.split(',')[1], 'base64');
            writeFileSync(`${output_dir}/${sample_index}-${mode}.webp`, image_bytes);
            total_bytes += image_bytes.length;
        }
    }
    writeFileSync('src/demos/urban-manifest.json', JSON.stringify({ sample_count, width: 350, height: 350 }, null, 2) + '\n');
    console.log(`${sample_count * modes.length} WebP images: ${total_bytes} bytes total`);
} finally {
    await browser.close();
}
