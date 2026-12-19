import type { DemoOptions, DemoInstance } from '../types';
import { createScope } from './lifecycle';
import { positionOnCanvas, type Position } from './playground';
import { predict, validateModel, type MnistModel } from './mnist-model';
import './mnist.css';

const pad_size = 560;
const side = 28;
const samples = 4;

// Render the vector strokes into a 20×20 box, independent of the size at which
// they were drawn. Supersample the round pen to preserve thin curves and loops.
function normalize(strokes: Path2D, min: Position, max: Position) {
    const buffer = document.createElement('canvas');
    buffer.width = buffer.height = side * samples;
    const ctx = buffer.getContext('2d')!;
    const scale = 17 / Math.max(max.x - min.x, max.y - min.y);
    ctx.translate(buffer.width / 2, buffer.height / 2);
    ctx.scale(samples * scale, samples * scale);
    ctx.translate(-(min.x + max.x) / 2, -(min.y + max.y) / 2);
    ctx.lineWidth = 3 / scale;
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.stroke(strokes);
    const rgba = ctx.getImageData(0, 0, buffer.width, buffer.height).data;
    const ink = new Float32Array(side * side);
    let mass = 0, moment_x = 0, moment_y = 0;
    for (let y = 0; y < buffer.height; y++) {
        for (let x = 0; x < buffer.width; x++) {
            const value = rgba[4 * (y * buffer.width + x) + 3] / (255 * samples * samples);
            const col = Math.floor(x / samples), row = Math.floor(y / samples);
            ink[row * side + col] += value;
            mass += value;
            moment_x += value * col;
            moment_y += value * row;
        }
    }
    // Align the centre of mass, using only the four spare pixels on each side.
    const shift = (moment: number) => Math.max(-4, Math.min(4, Math.round((side - 1) / 2 - moment / mass)));
    const offset = shift(moment_x) + side * shift(moment_y);
    const input = new Float32Array(side * side);
    ink.forEach((v, i) => { if (v) input[i + offset] = v; });

    // Show the *actual* model input, not a thumbnail of the drawing pad.
    buffer.width = buffer.height = side;
    const preview = ctx.createImageData(side, side);
    input.forEach((v, i) => {
        preview.data.fill(255 * v, 4 * i, 4 * i + 3);
        preview.data[4 * i + 3] = 255;
    });
    ctx.putImageData(preview, 0, 0);
    return { input, preview_url: buffer.toDataURL() };
}

export function createDemo(options: DemoOptions): DemoInstance {
    const scope = createScope(options);
    const { canvas, canvas_context: ctx, listen, getCurrentLanguage } = scope;
    const { container } = options;
    container.classList.add('lab-tools', 'mnist');
    const pad = document.createElement('div');
    pad.className = 'mnist-pad';
    pad.innerHTML = `
        <div class="mnist-prompt">
            <svg aria-hidden="true" viewBox="0 0 120 120">
                <path pathLength="1" d="M28 36 C45 -5 114 8 82 49 Q70 64 24 99 Q70 85 98 94" />
            </svg>
            <span></span>
        </div>`;
    pad.append(canvas);
    const prompt = pad.querySelector('span')!;
    const actions = document.createElement('div');
    actions.className = 'lab-actions';
    const clear_button = document.createElement('button');
    const classify_button = document.createElement('button');
    classify_button.className = 'primary';
    actions.append(clear_button, classify_button);
    const results = document.createElement('div');
    results.id = 'mnist-results';
    results.setAttribute('role', 'status');
    container.append(pad, actions, results);

    canvas.width = canvas.height = pad_size;
    ctx.strokeStyle = '#f4fbff';
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.lineWidth = 36;
    let model: MnistModel | undefined;
    let pointer: number | undefined;
    let previous: Position | undefined;
    let strokes = new Path2D();
    let min = { x: pad_size, y: pad_size }, max = { x: 0, y: 0 };
    let prediction: { scores: number[]; preview_url: string } | undefined;
    const hasDigit = () => Math.max(max.x - min.x, max.y - min.y) >= 12;

    function displayResults() {
        if (!prediction) return;
        const zh = getCurrentLanguage() === 'zh';
        const { scores, preview_url } = prediction;
        const best = scores.indexOf(Math.max(...scores));
        const percent = (digit: number) => scores[digit] > .999 ? '>99.9%' : (100 * scores[digit]).toFixed(1) + '%';
        const bars = scores.map((score, digit) => `
            <span class="${digit === best ? 'mnist-best' : ''}" title="${digit} · ${percent(digit)}">
                <i style="--score: ${score}"></i>${digit}
            </span>`).join('');
        results.innerHTML = `
            <img width="56" height="56" src="${preview_url}" alt="${zh ? '模型输入' : 'Model input'} · 28 × 28">
            <div class="mnist-answer">
                <span>${zh ? '预测' : 'Prediction'} <b>${best}</b></span>
                <strong>${percent(best)}</strong>
            </div>
            <div class="mnist-bars" aria-hidden="true">${bars}</div>`;
    }

    function localize() {
        const zh = getCurrentLanguage() === 'zh';
        prompt.textContent = zh ? '写一个数字 0–9' : 'Draw a digit from 0 to 9';
        clear_button.textContent = zh ? '清除' : 'Clear';
        classify_button.textContent = zh ? '分类' : 'Classify';
        displayResults();
    }

    function classify() {
        scope.clearTimers();
        if (!model || !hasDigit() || pointer !== undefined) return;
        const { input, preview_url } = normalize(strokes, min, max);
        prediction = { scores: predict(model, input), preview_url };
        displayResults();
    }

    function draw(event: PointerEvent) {
        const pos = positionOnCanvas(canvas, event);
        const x = pos.x * pad_size, y = pos.y * pad_size;
        min.x = Math.min(min.x, x);
        min.y = Math.min(min.y, y);
        max.x = Math.max(max.x, x);
        max.y = Math.max(max.y, y);
        if (!previous) strokes.moveTo(x, y);
        strokes.lineTo(x, y);
        ctx.beginPath();
        ctx.moveTo(previous?.x ?? x, previous?.y ?? y);
        ctx.lineTo(x, y);
        ctx.stroke();
        previous = { x, y };
    }

    listen(canvas, 'pointerdown', event => {
        if (!event.isPrimary || event.button !== 0 || pointer !== undefined) return;
        scope.clearTimers();
        canvas.setPointerCapture(event.pointerId);
        pointer = event.pointerId;
        pad.classList.add('has-ink');
        prediction = undefined;
        results.replaceChildren();
        classify_button.disabled = true;
        draw(event);
    });
    listen(canvas, 'pointermove', event => {
        if (pointer === event.pointerId) draw(event);
    });
    function finish(event: PointerEvent) {
        if (pointer !== event.pointerId) return;
        if (event.type === 'pointerup') draw(event);
        pointer = undefined;
        previous = undefined;
        if (!hasDigit()) {
            clear();
            return;
        }
        classify_button.disabled = !model;
        if (!classify_button.disabled) scope.schedule(classify, 180);
    }
    listen(canvas, 'pointerup', finish);
    listen(canvas, 'lostpointercapture', finish);
    listen(canvas, 'pointercancel', finish);
    function clear() {
        scope.clearTimers();
        pointer = undefined;
        previous = undefined;
        strokes = new Path2D();
        min = { x: pad_size, y: pad_size };
        max = { x: 0, y: 0 };
        ctx.clearRect(0, 0, pad_size, pad_size);
        prediction = undefined;
        results.replaceChildren();
        pad.classList.remove('has-ink');
        classify_button.disabled = true;
    }
    listen(clear_button, 'click', clear);
    listen(classify_button, 'click', classify);
    classify_button.disabled = true;
    void scope.loadJson<MnistModel>('demos/model.json', data => {
        validateModel(data);
        model = data;
        classify_button.disabled = !hasDigit() || pointer !== undefined;
        classify();
    });
    scope.onLanguageChange(localize);
    localize();
    return scope.instance;
}
