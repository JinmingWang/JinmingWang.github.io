import type { DemoOptions, DemoInstance, Language } from '../types';
/** All resources belong to one mount; no document-wide handlers or shared demo state. */
export function createScope(options: DemoOptions) {
    let language = options.language;
    let is_disposed = false;
    const abort_controller = new AbortController();
    const language_callbacks = new Set<(language: Language) => void>();
    const timer_ids = new Set<number>();
    const cleanups = new Set<() => void>();
    const signal = abort_controller.signal;
    const canvas = options.container.querySelector('canvas');
    if (!canvas)
        throw new Error('Missing demo canvas');
    const canvas_context = canvas.getContext('2d', { willReadFrequently: true });
    if (!canvas_context)
        throw new Error('Canvas is unavailable');
    function getElement<T extends HTMLElement = HTMLDivElement>(element_id: string): T | null {
        return options.container.querySelector<T>(`#${element_id}`);
    }
    function listen<K extends keyof HTMLElementEventMap>(element: HTMLElement, event_name: K, callback: (event: HTMLElementEventMap[K]) => void, event_options: AddEventListenerOptions = {}) {
        element.addEventListener(event_name, callback as EventListener, { ...event_options, signal: abort_controller.signal });
    }
    function getCurrentLanguage(): Language { return language; }
    function onLanguageChange(callback: (language: Language) => void) { language_callbacks.add(callback); }
    function reportError() {
        if (!is_disposed)
            options.onError();
    }
    async function loadJson<T>(path: string, receive: (data: T) => void) {
        try {
            const response = await fetch(`/${path}`, { signal: abort_controller.signal });
            if (!response.ok)
                throw new Error(`HTTP ${response.status}`);
            const data: T = await response.json();
            if (!is_disposed)
                receive(data);
        }
        catch {
            reportError();
        }
    }
    function loadImage(path: string, receive: (image: HTMLImageElement) => void, onError = reportError) {
        const image = new Image();
        image.onload = () => {
            if (!is_disposed)
                receive(image);
        };
        image.onerror = onError;
        image.src = `/${path}`;
        function cancelImage() {
            image.onload = null;
            image.onerror = null;
            image.removeAttribute('src');
            cleanups.delete(cancelImage);
        }
        cleanups.add(cancelImage);
        return cancelImage;
    }
    function schedule(callback: () => void, delay: number) {
        if (is_disposed)
            return;
        const timer_id = window.setTimeout(() => {
            timer_ids.delete(timer_id);
            if (!is_disposed)
                callback();
        }, delay);
        timer_ids.add(timer_id);
    }
    function clearTimers() { timer_ids.forEach((timer_id) => window.clearTimeout(timer_id)); timer_ids.clear(); }
    // Each animation owns at most one pending frame. Closing the demo also stops playback.
    function animationFrame() {
        let frame_id: number | undefined;
        function cancel() {
            if (frame_id !== undefined) window.cancelAnimationFrame(frame_id);
            frame_id = undefined;
        }
        cleanups.add(cancel);
        function request(callback: FrameRequestCallback) {
            cancel();
            if (!is_disposed) frame_id = window.requestAnimationFrame(callback);
        }
        return { request, cancel };
    }
    const instance: DemoInstance = {
        updateLanguage(next_language) {
            if (is_disposed)
                return;
            language = next_language;
            language_callbacks.forEach((callback) => callback(language));
        },
        dispose() {
            if (is_disposed)
                return;
            is_disposed = true;
            abort_controller.abort();
            clearTimers();
            cleanups.forEach((cleanup) => cleanup());
            language_callbacks.clear();
            options.container.replaceChildren();
        }
    };
    return { canvas, canvas_context, getElement, listen, getCurrentLanguage, onLanguageChange, loadJson, loadImage, reportError, schedule, clearTimers, animationFrame, signal, instance };
}
