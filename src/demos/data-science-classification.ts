import type { DemoOptions, Language } from '../types';
import { createScope } from './lifecycle';
import { positionOnCanvas, type Position } from './playground';
import './classification.css';

type Sample = Position & { label: 0 | 1 };
type Model = { x: number; y: number; bias: number };

const labels = {
    en: { hint: 'Tap to add', circle: 'Circle', cross: 'Cross', undo: 'Undo', regenerate: 'Regenerate',
        score: 'Training fit', keyboard: 'Select a class, then click or use arrows and Enter to add points.' },
    zh: { hint: '点击图中添加', circle: '圆点', cross: '叉号', undo: '撤销', regenerate: '重新生成',
        score: '训练集正确数', keyboard: '选择类别后点击图中，或用方向键移动并按回车键添加样本。' },
};
const size = 350;
const count = 40;

function generateSamples(): Sample[] {
    // Rotate two partially overlapping clusters so the line has no preferred orientation.
    const theta = Math.random() * Math.PI * 2;
    return Array.from({ length: count }, (_, index) => {
        const label = index % 2 ? 1 : 0;
        const angle = Math.random() * Math.PI * 2;
        const radius = .277 * Math.sqrt(Math.random());
        const offset = label ? .184 : -.184;
        return {
            x: .5 + Math.cos(angle) * radius + Math.cos(theta) * offset,
            y: .5 + Math.sin(angle) * radius + Math.sin(theta) * offset,
            label,
        };
    });
}

function logit(model: Model, { x, y }: Position) {
    return (x - .5) * model.x + (y - .5) * model.y + model.bias;
}

// Batch gradient descent on binary cross-entropy. The line at logit = 0
// is the actual fitted probability threshold of 0.5.
function fit(samples: Sample[]): Model {
    const model = { x: 0, y: 0, bias: 0 };
    const rate = 3 / samples.length;
    for (let epoch = 0; epoch < 120; epoch++) {
        let dx = 0, dy = 0, db = 0;
        for (const sample of samples) {
            const error = sample.label - 1 / (1 + Math.exp(-logit(model, sample)));
            dx += error * (sample.x - .5);
            dy += error * (sample.y - .5);
            db += error;
        }
        model.x += rate * dx;
        model.y += rate * dy;
        model.bias += rate * db;
    }
    return model;
}

export function createDemo(options: DemoOptions) {
    const scope = createScope(options);
    const { canvas, canvas_context: ctx, listen } = scope;
    canvas.width = canvas.height = size * 2;
    ctx.scale(2, 2);
    ctx.lineCap = 'round';
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'button');
    const frame = scope.animationFrame();
    const tools = document.createElement('div');
    tools.className = 'lab-tools classifier';
    tools.innerHTML = `
        <div class="lab-readout"><span></span><output aria-live="polite"></output></div>
        <div class="lab-mode"><span></span><button type="button" class="class-circle"></button><button type="button" class="class-cross"></button></div>
        <div class="lab-actions"><button type="button" class="class-undo" disabled></button><button type="button" class="primary"></button></div>`;
    tools.prepend(canvas);
    options.container.append(tools);
    const score = tools.querySelector('output')!;
    const undo = tools.querySelector<HTMLButtonElement>('.class-undo')!;
    const regenerate = tools.querySelector<HTMLButtonElement>('.primary')!;
    const modes = tools.querySelectorAll<HTMLButtonElement>('.lab-mode button');
    const colors = ['#60ebd4', '#ffad75'];
    let samples = generateSamples();
    let model = fit(samples);
    let selected: 0 | 1 = 0;
    let cursor: Position | undefined;

    function draw() {
        ctx.fillStyle = '#101c2d';
        ctx.fillRect(0, 0, size, size);
        const norm = Math.hypot(model.x, model.y);
        if (norm) {
            // Rotate into the boundary's normal. This also handles vertical lines.
            ctx.save();
            ctx.translate(size / 2, size / 2);
            ctx.rotate(Math.atan2(model.y, model.x));
            const threshold = Math.max(-size, Math.min(size, -model.bias / norm * size));
            const gradient = ctx.createLinearGradient(threshold - size * .6, 0, threshold + size * .6, 0);
            gradient.addColorStop(0, colors[0] + '45');
            gradient.addColorStop(.49, colors[0] + '09');
            gradient.addColorStop(.51, colors[1] + '09');
            gradient.addColorStop(1, colors[1] + '43');
            ctx.fillStyle = gradient;
            ctx.fillRect(-size, -size, size * 2, size * 2);
            ctx.fillStyle = '#dcecff';
            ctx.fillRect(threshold - .9, -size, 1.8, size * 2);
            ctx.restore();
        }
        ctx.fillStyle = '#deeeff29';
        for (let x = 10; x < size; x += 15) {
            for (let y = 10; y < size; y += 15) ctx.fillRect(x, y, 1.5, 1.5);
        }
        let correct = 0;
        for (const sample of samples) {
            const x = sample.x * size, y = sample.y * size;
            if (Number(logit(model, sample) >= 0) === sample.label) correct++;
            else {
                ctx.strokeStyle = '#f7fbffb0';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.arc(x, y, 10, 0, 2 * Math.PI);
                ctx.stroke();
            }
            ctx.strokeStyle = '#102533';
            ctx.lineWidth = 1.3;
            ctx.fillStyle = colors[sample.label];
            ctx.beginPath();
            if (sample.label === 0) {
                ctx.arc(x, y, 5, 0, 2 * Math.PI);
                ctx.fill();
                ctx.stroke();
            } else {
                ctx.moveTo(x - 4, y - 4);
                ctx.lineTo(x + 4, y + 4);
                ctx.moveTo(x + 4, y - 4);
                ctx.lineTo(x - 4, y + 4);
                ctx.lineWidth = 5;
                ctx.stroke();
                ctx.lineWidth = 3;
                ctx.strokeStyle = colors[1];
                ctx.stroke();
            }
        }
        if (cursor) {
            ctx.strokeStyle = colors[selected];
            ctx.lineWidth = 1.5;
            ctx.strokeRect(cursor.x * size - 9, cursor.y * size - 9, 18, 18);
        }
        return correct;
    }

    function refit() {
        frame.cancel();
        const target = fit(samples);
        const previous = model;
        const start = performance.now();
        function update(now: number) {
            const remaining = Math.max(0, 1 - (now - start) / 360) ** 3;
            model = {
                x: target.x + (previous.x - target.x) * remaining,
                y: target.y + (previous.y - target.y) * remaining,
                bias: target.bias + (previous.bias - target.bias) * remaining,
            };
            const correct = draw();
            if (remaining > 0) frame.request(update);
            else score.value = `${correct} / ${samples.length}`;
        }
        undo.disabled = samples.length === count;
        update(matchMedia('(prefers-reduced-motion: reduce)').matches ? start + 360 : start);
    }

    function choose(label: 0 | 1) {
        selected = label;
        modes.forEach((button, i) => button.setAttribute('aria-pressed', String(label === i)));
    }
    function add(position: Position) {
        samples.push({ ...position, label: selected });
        refit();
    }
    function translate(language: Language) {
        const text = labels[language];
        canvas.setAttribute('aria-label', text.keyboard);
        tools.querySelector('.lab-readout span')!.textContent = text.score;
        tools.querySelector('.lab-mode span')!.textContent = text.hint;
        modes[0].textContent = text.circle;
        modes[1].textContent = text.cross;
        undo.textContent = text.undo;
        regenerate.textContent = text.regenerate;
    }
    listen(canvas, 'click', event => add(positionOnCanvas(canvas, event)));
    listen(canvas, 'keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            if (!event.repeat) add(cursor ?? { x: .5, y: .5 });
        } else if (event.key.startsWith('Arrow')) {
            event.preventDefault();
            cursor ??= { x: .5, y: .5 };
            const dx = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft');
            const dy = Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp');
            cursor.x = Math.max(.03, Math.min(.97, cursor.x + dx / 30));
            cursor.y = Math.max(.03, Math.min(.97, cursor.y + dy / 30));
            draw();
        }
    });
    listen(canvas, 'blur', () => { cursor = undefined; draw(); });
    listen(modes[0], 'click', () => choose(0));
    listen(modes[1], 'click', () => choose(1));
    listen(undo, 'click', () => { samples.pop(); refit(); });
    listen(regenerate, 'click', () => { samples = generateSamples(); refit(); });
    scope.onLanguageChange(translate);
    translate(options.language);
    choose(0);
    score.value = `${draw()} / ${samples.length}`;
    return scope.instance;
}
