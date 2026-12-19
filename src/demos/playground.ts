import type { createScope } from './lifecycle';
import './playground.css';

type Scope = ReturnType<typeof createScope>;
export type Position = { x: number; y: number };

// The same normalized coordinates work for a scaled canvas, touch and keyboard.
export function positionOnCanvas(canvas: HTMLCanvasElement, event: MouseEvent): Position {
    const bounds = canvas.getBoundingClientRect();
    return {
        x: Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width)),
        y: Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height)),
    };
}

// Hold to inspect, with Space/Enter as keyboard equivalents. Capture means
// releasing outside the canvas always restores the previous view.
export function enableInspection(scope: Scope, inspect: (position: Position | null) => void) {
    const { canvas, listen } = scope;
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'button');
    let pointer: number | undefined;
    let inspecting = false;
    let position = { x: 0.5, y: 0.5 };
    function show(next: Position) {
        inspecting = true;
        position = next;
        inspect(position);
    }
    function release() {
        if (inspecting) inspect(null);
        inspecting = false;
        pointer = undefined;
    }
    listen(canvas, 'pointerdown', event => {
        if (event.button !== 0 || !event.isPrimary) return;
        canvas.setPointerCapture(event.pointerId);
        pointer = event.pointerId;
        show(positionOnCanvas(canvas, event));
    });
    listen(canvas, 'pointermove', event => {
        if (pointer === event.pointerId) show(positionOnCanvas(canvas, event));
    });
    for (const event_name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
        listen(canvas, event_name, event => {
            if (pointer === event.pointerId) release();
        });
    }
    listen(canvas, 'contextmenu', event => event.preventDefault());
    listen(canvas, 'keydown', event => {
        if (event.key === ' ' || event.key === 'Enter') {
            event.preventDefault();
            if (!event.repeat) show(position);
        } else if (inspecting && event.key.startsWith('Arrow')) {
            event.preventDefault();
            const dx = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft');
            const dy = Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp');
            show({ x: Math.max(0, Math.min(1, position.x + dx / 20)), y: Math.max(0, Math.min(1, position.y + dy / 20)) });
        }
    });
    listen(canvas, 'keyup', event => { if (event.key === ' ' || event.key === 'Enter') release(); });
    listen(canvas, 'blur', release);
    window.addEventListener('blur', release, { signal: scope.signal });
}
