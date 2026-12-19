import type { DemoInstance, DemoOptions } from '../types';
import { createScope } from './lifecycle';
import { positionOnCanvas } from './playground';
import { advance, beacon, dt, FlightTrainer, height, launch, rounds, ticks_per_batch, width, type Point, type Route } from './rl-flight';
import { createScene } from './rl-scene';
import './rl-flight.css';

const labels = {
    en: {
        start: 'Start Training', stop: 'Stop', resume: 'Resume flight', reset: 'Reset',
        orbit: 'Orbit', eight: 'Figure 8', manual: 'Manual',
        hint: 'Drag the beacon or use the arrow keys.',
        score: 'Tracking', batch: 'Batch', steps: 'Steps', complete: 'Trained',
    },
    zh: {
        start: '开始训练', stop: '停止', resume: '继续飞行', reset: '重置',
        orbit: '椭圆', eight: '8 字', manual: '手动',
        hint: '拖动画面或使用方向键移动信标。',
        score: '追踪率', batch: '批次', steps: '步数', complete: '已训练',
    },
};

export function createDemo(options: DemoOptions): DemoInstance {
    const scope = createScope(options);
    const { canvas, canvas_context, getCurrentLanguage, listen } = scope;
    const frame = scope.animationFrame();
    const draw = createScene(canvas, canvas_context);
    const controls = document.createElement('div');
    controls.className = 'lab-tools rl-flight';
    controls.innerHTML = `
        <div class="lab-mode">
            <button type="button" id="rl-orbit"></button>
            <button type="button" id="rl-eight"></button>
            <button type="button" id="rl-manual"></button>
        </div>
        <span id="rl-hint"></span>
        <div id="rl-stats">
            <span id="rl-score"></span>
            <span id="rl-batch"></span>
            <svg viewBox="0 0 200 44" preserveAspectRatio="none" aria-hidden="true">
                <path d="M0 2H200 M0 22H200 M0 42H200" stroke="var(--border)" fill="none" />
                <polyline fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
                <circle r="3" fill="currentColor" />
            </svg>
            <span id="rl-steps"></span>
        </div>
        <div class="lab-actions">
            <button type="button" class="primary lab-play" id="rl-start"></button>
            <button type="button" id="rl-reset"></button>
        </div>`;
    controls.querySelector('#rl-hint')!.before(canvas);
    options.container.append(controls);
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-describedby', 'rl-hint');
    const start = scope.getElement<HTMLButtonElement>('rl-start')!;
    const reset = scope.getElement<HTMLButtonElement>('rl-reset')!;
    const hint = scope.getElement<HTMLSpanElement>('rl-hint')!;
    const score = scope.getElement<HTMLSpanElement>('rl-score')!;
    const batch = scope.getElement<HTMLSpanElement>('rl-batch')!;
    const steps = scope.getElement<HTMLSpanElement>('rl-steps')!;
    const curve = controls.querySelector('polyline')!;
    const marker = controls.querySelector('circle')!;
    const routes = (['orbit', 'eight', 'manual'] as const).map(mode => ({
        mode, button: scope.getElement<HTMLButtonElement>(`rl-${mode}`)!,
    }));

    let trainer = new FlightTrainer();
    let route: Route = 'orbit';
    let target = beacon(route, 0);
    let ship = launch();
    let running = false;
    let last_frame = 0;
    let elapsed = 0;
    let tick = 0;
    const trail: Point[] = [];

    function updateControls() {
        const text = labels[getCurrentLanguage()];
        const done = trainer.scores.length - 1;
        start.textContent = running ? text.stop : done === rounds ? text.resume : text.start;
        start.setAttribute('aria-pressed', String(running));
        reset.textContent = text.reset;
        hint.textContent = text.hint;
        canvas.dataset.mode = route;
        for (const { mode, button } of routes) {
            button.textContent = text[mode];
            button.setAttribute('aria-pressed', String(route === mode));
        }
        updateScore();
    }

    function updateScore() {
        const text = labels[getCurrentLanguage()];
        const done = trainer.scores.length - 1;
        score.textContent = `${text.score} ${trainer.scores[done]}%`;
        batch.textContent = done === rounds ? text.complete : `${text.batch} ${done}/${rounds}`;
        steps.textContent = `${text.steps}: ${trainer.steps.toLocaleString('en-US')}`;
        const x = (i: number) => 200 * i / rounds;
        const y = (value: number) => 42 - value * 0.4;
        curve.setAttribute('points', trainer.scores.map((value, i) => `${x(i)},${y(value)}`).join(' '));
        marker.setAttribute('cx', String(x(done)));
        marker.setAttribute('cy', String(y(trainer.scores[done])));
    }

    function render() {
        draw(ship, target, route, trail, tick * dt);
    }

    function animate(now: number) {
        // Bound catch-up work after a tab is hidden. Training batches are
        // interleaved with live physics; no timers run while playback is paused.
        elapsed += Math.min(0.1, (now - last_frame) / 1000);
        last_frame = now;
        while (elapsed >= dt) {
            advance(ship, target, trainer.weights);
            trail.push({ x: ship.x, y: ship.y });
            if (trail.length > 70) trail.shift();
            elapsed -= dt;
            tick++;
            if (route !== 'manual') target = beacon(route, tick * dt);
            if (tick % ticks_per_batch === 0 && trainer.scores.length <= rounds) {
                trainer.train();
                updateScore();
            }
        }
        render();
        frame.request(animate);
    }

    function changeRoute(mode: Route, point: Point = target) {
        const changed = route !== mode;
        route = mode;
        target = mode === 'manual' ? {
            x: Math.max(24, Math.min(width - 24, point.x)),
            y: Math.max(24, Math.min(height - 24, point.y)),
            vx: 0, vy: 0,
        } : beacon(mode, tick * dt);
        if (changed) updateControls();
        render();
    }

    function moveBeacon(event: PointerEvent) {
        const point = positionOnCanvas(canvas, event);
        changeRoute('manual', { x: point.x * width, y: point.y * height });
    }
    listen(canvas, 'pointerdown', event => {
        if (event.button !== 0 || !event.isPrimary) return;
        canvas.setPointerCapture(event.pointerId);
        moveBeacon(event);
    });
    listen(canvas, 'pointermove', event => {
        if (canvas.hasPointerCapture(event.pointerId)) moveBeacon(event);
    });
    listen(canvas, 'keydown', event => {
        if (!event.key.startsWith('Arrow')) return;
        event.preventDefault();
        const dx = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft');
        const dy = Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp');
        changeRoute('manual', { x: target.x + dx * 12, y: target.y + dy * 12 });
    });
    for (const { mode, button } of routes) {
        function selectRoute() {
            if (mode !== route) changeRoute(mode);
        }
        listen(button, 'click', selectRoute);
        // A fast drag on the canvas can suppress the next synthesized touch
        // click. Accept a release over the button too. Selection is idempotent.
        listen(button, 'pointerup', event => {
            if (event.pointerType === 'touch' && event.isPrimary &&
                button.contains(document.elementFromPoint(event.clientX, event.clientY))) selectRoute();
        });
    }
    listen(start, 'click', () => {
        running = !running;
        last_frame = performance.now();
        if (running) frame.request(animate);
        else frame.cancel();
        updateControls();
    });
    listen(reset, 'click', () => {
        frame.cancel();
        running = false;
        tick = elapsed = 0;
        trainer = new FlightTrainer();
        ship = launch();
        trail.length = 0;
        route = 'orbit';
        target = beacon(route, 0);
        updateControls();
        render();
    });
    scope.onLanguageChange(updateControls);
    updateControls();
    render();
    return scope.instance;
}
