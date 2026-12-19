import type { DemoOptions, Language } from '../types';
import { createScope } from './lifecycle';
import { enableInspection } from './playground';
import { imageSample, modes, plotSample, type Mode, type Sample } from './diffusion-data';
import './diffusion.css';

const labels = {
    en: {
        data: 'Data type', image: 'Image', points: '2D points', signal: 'Signal', trajectory: 'Trajectory',
        denoise: 'Denoise', add: 'Add noise', pause: 'Pause', reset: 'Reset', time: 'Diffusion timestep',
        hold: 'Hold to see original', original: 'Original data', clean: 'Clean', noise: 'Noise',
        loading: 'Loading image…', failed: 'Image unavailable. Try another data type, then select Image again to retry.',
        samples: { image: 'RGB image · 350 × 350', points: 'Two spirals · 1,200 points',
            signal: 'Waveform · 160 samples', trajectory: 'Simulated route · 32 positions' },
    },
    zh: {
        data: '数据类型', image: '图像', points: '二维点', signal: '信号', trajectory: '轨迹',
        denoise: '播放去噪', add: '播放加噪', pause: '暂停', reset: '重置', time: '扩散时间步',
        hold: '按住对照原始数据', original: '原始数据', clean: '原始', noise: '噪声',
        loading: '图像加载中…', failed: '图像演示加载失败。可先体验其他类型，再切回图像重试。',
        samples: { image: 'RGB 图像 · 350 × 350', points: '双螺旋 · 1,200 个点',
            signal: '波形 · 160 个采样值', trajectory: '模拟路线 · 32 个位置' },
    },
};
const max_t = 500;
const duration = 6500;
type Direction = -1 | 0 | 1;

export function createDemo(options: DemoOptions) {
    const scope = createScope(options);
    const { canvas, canvas_context: ctx, listen } = scope;
    const frame = scope.animationFrame();
    const tools = document.createElement('div');
    tools.className = 'lab-tools diffusion';
    tools.innerHTML = `
        <div class="lab-mode" role="group">${modes.map(() => '<button type="button"></button>').join('')}</div>
        <div class="diffusion-image"><span class="diffusion-status" hidden></span></div>
        <div class="lab-readout"><span></span><output aria-live="off" id="diffusion-t-display" for="diffusion-step"></output></div>
        <div class="diffusion-timeline">
            <span></span>
            <input type="range" id="diffusion-step" min="0" max="${max_t}" value="${max_t}">
            <span></span>
        </div>
        <div class="lab-actions">
            <button type="button" class="primary lab-play"></button>
            <button type="button" class="lab-play"></button>
            <button type="button"></button>
        </div>`;
    const image_area = tools.querySelector('.diffusion-image')!;
    image_area.prepend(canvas);
    options.container.append(tools);
    const picker = tools.querySelector('.lab-mode')!;
    const buttons = picker.querySelectorAll('button');
    const status = tools.querySelector<HTMLElement>('.diffusion-status')!;
    const slider = tools.querySelector('input')!;
    const output = tools.querySelector('output')!;
    const hint = tools.querySelector('.lab-readout span')!;
    const [denoise, add, reset] = tools.querySelectorAll<HTMLButtonElement>('.lab-actions button');
    const [clean, noise] = tools.querySelectorAll('.diffusion-timeline span');
    const samples = new Map<Mode, Sample>();
    let mode: Mode = 'image';
    let direction: Direction = 0;
    let comparing = false;
    let loading = false;

    function draw(t: number) {
        slider.valueAsNumber = t;
        output.value = `t = ${t}`;
        image_area.classList.toggle('preview', t >= max_t * .8);
        const sigma = t / max_t;
        samples.get(mode)?.paint(ctx, Math.sqrt(1 - sigma ** 2), sigma);
    }
    function translate(language: Language) {
        const text = labels[language];
        picker.setAttribute('aria-label', text.data);
        buttons.forEach((button, i) => {
            button.textContent = text[modes[i]];
            button.setAttribute('aria-pressed', String(modes[i] === mode));
        });
        denoise.textContent = direction === -1 ? text.pause : text.denoise;
        add.textContent = direction === 1 ? text.pause : text.add;
        denoise.setAttribute('aria-pressed', String(direction === -1));
        add.setAttribute('aria-pressed', String(direction === 1));
        reset.textContent = text.reset;
        slider.setAttribute('aria-label', text.time);
        canvas.setAttribute('aria-label', text.samples[mode] + ' · ' + text.hold);
        hint.textContent = comparing ? text.original : text.samples[mode];
        clean.textContent = text.clean;
        noise.textContent = text.noise;
        status.textContent = loading ? text.loading : text.failed;
    }
    function pause() {
        frame.cancel();
        direction = 0;
        translate(scope.getCurrentLanguage());
    }
    function start(next: -1 | 1) {
        if (direction === next) { pause(); return; }
        frame.cancel();
        direction = next;
        const end = next === 1 ? max_t : 0;
        if (slider.valueAsNumber === end) draw(max_t - end);
        translate(scope.getCurrentLanguage());
        const initial_t = slider.valueAsNumber;
        const start_time = performance.now();
        function tick(time: number) {
            const delta = Math.floor(max_t * Math.max(0, time - start_time) / duration);
            const t = Math.min(max_t, Math.max(0, initial_t + next * delta));
            if (t !== slider.valueAsNumber) draw(t);
            if (t === end) pause();
            else frame.request(tick);
        }
        frame.request(tick);
    }
    function showSample() {
        const sample = samples.get(mode);
        image_area.querySelector('img')?.remove();
        denoise.disabled = add.disabled = reset.disabled = slider.disabled = !sample;
        status.hidden = !!sample;
        status.setAttribute('role', loading || sample ? 'status' : 'alert');
        if (sample) {
            canvas.width = canvas.height = sample.size;
            sample.original.alt = '';
            image_area.append(sample.original);
        } else {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        draw(slider.valueAsNumber);
        translate(scope.getCurrentLanguage());
    }
    function selectMode(next: Mode) {
        pause();
        mode = next;
        if (next !== 'image' && !samples.has(next)) samples.set(next, plotSample(next));
        if (next === 'image' && !samples.has(next) && !loading) {
            loading = true;
            scope.loadImage('demos/SEED.JPG', image => {
                loading = false;
                samples.set('image', imageSample(image));
                if (mode === 'image') showSample();
            }, () => {
                loading = false;
                if (mode === 'image') showSample();
            });
        }
        showSample();
    }
    enableInspection(scope, position => {
        if (comparing === Boolean(position)) return;
        comparing = Boolean(position);
        image_area.classList.toggle('comparing', comparing);
        translate(scope.getCurrentLanguage());
    });
    buttons.forEach((button, i) => listen(button, 'click', () => selectMode(modes[i])));
    listen(denoise, 'click', () => start(-1));
    listen(add, 'click', () => start(1));
    listen(slider, 'input', () => { pause(); draw(slider.valueAsNumber); });
    listen(reset, 'click', () => { pause(); draw(max_t); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }, { signal: scope.signal });
    scope.onLanguageChange(translate);
    selectMode('image');
    return scope.instance;
}
