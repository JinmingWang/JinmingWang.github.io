import type { DemoOptions, Language } from '../types';
import { createScope } from './lifecycle';
import manifest from './urban-manifest.json';
import { enableInspection, type Position } from './playground';
import './urban.css';

const modes = ['trajectories', 'walks', 'graph'] as const;
const labels = {
    en: { sample: 'Sample', loading: 'Loading…', magnify: 'Hold to magnify', previous: 'Previous Sample',
        next: 'Next Sample', trajectories: 'Trajectories', walks: 'Walks', graph: 'Graph' },
    zh: { sample: '样本', loading: '加载中…', magnify: '按住拖动放大', previous: '上一个样本',
        next: '下一个样本', trajectories: '轨迹', walks: '路径', graph: '路网图' },
};

export function createDemo(options: DemoOptions) {
    const scope = createScope(options);
    const { canvas, canvas_context: ctx, listen } = scope;
    const width = canvas.width = manifest.width;
    const height = canvas.height = manifest.height;
    const tools = document.createElement('div');
    tools.className = 'lab-tools urban';
    tools.innerHTML = `
        <div class="urban-view"></div>
        <div class="lab-readout"><span></span><output for="urban-index"></output></div>
        <div class="lab-mode">${modes.map(() => '<button type="button"></button>').join('')}</div>
        <div class="lab-actions">
            <button type="button" class="urban-previous"></button>
            <input id="urban-index" type="range" min="1" value="1" max="${manifest.sample_count}">
            <button type="button" class="primary"></button>
        </div>`;
    const view = tools.querySelector('.urban-view')!;
    view.append(canvas);
    options.container.append(tools);
    const buttons = tools.querySelectorAll<HTMLButtonElement>('.lab-mode button');
    const hint = tools.querySelector('.lab-readout span')!;
    const output = tools.querySelector('output')!;
    const slider = tools.querySelector('input')!;
    const [previous, next] = tools.querySelectorAll<HTMLButtonElement>('.lab-actions button');
    let mode: typeof modes[number] = 'trajectories';
    let image: HTMLImageElement | undefined;
    let cancelImage: (() => void) | undefined;
    let lens: Position | null = null;

    function draw() {
        ctx.fillStyle = '#1e1e1e';
        ctx.fillRect(0, 0, width, height);
        if (!image) return;
        ctx.drawImage(image, 0, 0);
        if (!lens) return;
        // The magnified patch comes from the same WebP, never a second request.
        const x = width * lens.x, y = height * lens.y;
        ctx.save();
        ctx.fillStyle = '#07111f66';
        ctx.fillRect(0, 0, width, height);
        ctx.beginPath();
        ctx.arc(x, y, 68, 0, Math.PI * 2);
        ctx.strokeStyle = '#e4fbff';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.clip();
        ctx.translate(x, y);
        ctx.scale(2, 2);
        ctx.drawImage(image, -x, -y);
        ctx.restore();
    }
    function translate(language: Language) {
        const text = labels[language];
        hint.textContent = image ? text.magnify : text.loading;
        slider.setAttribute('aria-label', text.sample);
        output.value = `${text.sample} ${slider.value} / ${manifest.sample_count}`;
        previous.setAttribute('aria-label', text.previous);
        previous.title = text.previous;
        next.textContent = text.next;
        buttons.forEach((button, i) => {
            button.textContent = text[modes[i]];
            button.setAttribute('aria-pressed', String(mode === modes[i]));
        });
        canvas.setAttribute('aria-label', `${output.value} · ${text[mode]} · ${text.magnify}`);
    }
    function load() {
        cancelImage?.();
        image = undefined;
        delete canvas.dataset.frame;
        view.classList.remove('loaded');
        translate(scope.getCurrentLanguage());
        const frame = `${slider.valueAsNumber - 1}-${mode}`;
        cancelImage = scope.loadImage(`demos/urban/${frame}.webp`, loaded => {
            image = loaded;
            draw();
            canvas.dataset.frame = frame;
            view.classList.add('loaded');
            translate(scope.getCurrentLanguage());
        });
    }
    function step(delta: number) {
        slider.valueAsNumber = 1 + (slider.valueAsNumber - 1 + delta + manifest.sample_count) % manifest.sample_count;
        load();
    }
    buttons.forEach((button, i) => listen(button, 'click', () => {
        if (mode === modes[i]) return;
        mode = modes[i];
        load();
    }));
    listen(previous, 'click', () => step(-1));
    listen(next, 'click', () => step(1));
    listen(slider, 'input', load);
    enableInspection(scope, position => { lens = position; draw(); });
    scope.onLanguageChange(translate);
    draw();
    load();
    return scope.instance;
}
