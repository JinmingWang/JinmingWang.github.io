import type { DemoOptions, DemoInstance } from '../types';
import { createScope } from './lifecycle';
import manifest from './urban-manifest.json';
type Mode = 'trajectories' | 'walks' | 'graph';

// Only the selected image is downloaded; labels remain live and bilingual.
export function createDemo(options: DemoOptions): DemoInstance {
    const scope = createScope(options);
    const { canvas, canvas_context: ctx, getCurrentLanguage, onLanguageChange } = scope;
    const width = canvas.width = manifest.width;
    const height = canvas.height = manifest.height;
    let current_sample_index = 0;
    let current_mode: Mode = 'trajectories';
    let current_image: HTMLImageElement | undefined;
    let cancelFrame: (() => void) | undefined;

    function draw() {
        ctx.fillStyle = '#1e1e1e';
        ctx.fillRect(0, 0, width, height);
        if (current_image) ctx.drawImage(current_image, 0, 0);
        ctx.fillStyle = '#d4d4d4';
        ctx.font = '14px Consolas, monospace';
        const language = getCurrentLanguage();
        if (!current_image) {
            ctx.fillText(language === 'zh' ? '加载中...' : 'Loading...', 10, height / 2);
            return;
        }
        const mode_names = {
            trajectories: { en: 'TRAJECTORIES', zh: '轨迹' },
            walks: { en: 'WALKS', zh: '步行路径' },
            graph: { en: 'GRAPH', zh: '路网图' }
        };
        const prefix = language === 'zh' ? '样本' : 'Sample';
        ctx.fillText(`${prefix} ${current_sample_index + 1}/${manifest.sample_count} - ${mode_names[current_mode][language]}`, 10, height - 10);
    }
    function loadFrame() {
        cancelFrame?.();
        current_image = undefined;
        delete canvas.dataset.frame;
        draw();
        cancelFrame = scope.loadImage(`demos/urban/${current_sample_index}-${current_mode}.webp`, (image) => {
            current_image = image;
            canvas.dataset.frame = `${current_sample_index}-${current_mode}`;
            draw();
        });
    }
    // Create control buttons
    const container = options.container;
    const controls_container = document.createElement('div');
    controls_container.style.marginTop = '15px';
    controls_container.style.width = '100%';
    controls_container.style.display = 'flex';
    controls_container.style.flexDirection = 'column';
    controls_container.style.alignItems = 'center';
    controls_container.style.gap = '10px';
    // Button container
    const button_container = document.createElement('div');
    button_container.style.display = 'flex';
    button_container.style.gap = '8px';
    button_container.style.flexWrap = 'wrap';
    button_container.style.justifyContent = 'center';
    button_container.id = 'urban-button-container';
    // Create buttons
    const buttons: {
        label: string;
        labelZh: string;
        mode: Mode | 'next';
    }[] = [
        { label: 'Trajectories', labelZh: '轨迹', mode: 'trajectories' },
        { label: 'Walks', labelZh: '路径', mode: 'walks' },
        { label: 'Graph', labelZh: '路网图', mode: 'graph' },
        { label: 'Next Sample', labelZh: '下一个样本', mode: 'next' }
    ];
    // Check if controls already exist (prevent duplicates on re-load)
    const existing_container = scope.getElement('urban-button-container');
    const button_elements: {
        button: HTMLButtonElement;
        btnInfo: (typeof buttons)[number];
    }[] = [];
    if (!existing_container) {
        // Get initial language
        const lang = getCurrentLanguage();
        buttons.forEach(btn_info => {
            const button = document.createElement('button');
            button.setAttribute('data-en', btn_info.label);
            button.setAttribute('data-zh', btn_info.labelZh);
            button.textContent = lang === 'zh' ? btn_info.labelZh : btn_info.label;
            button.style.padding = '8px 16px';
            button.style.fontSize = '14px';
            button.style.fontFamily = 'Consolas, monospace';
            button.style.backgroundColor = btn_info.mode === current_mode ? '#4ec9b0' : '#2d2d30';
            button.style.color = '#d4d4d4';
            button.style.border = '1px solid #3e3e42';
            button.style.borderRadius = '4px';
            button.style.cursor = 'pointer';
            button.style.transition = 'all 0.2s';
            scope.listen(button, 'mouseenter', () => {
                if (btn_info.mode !== current_mode) {
                    button.style.backgroundColor = '#3e3e42';
                }
            });
            scope.listen(button, 'mouseleave', () => {
                button.style.backgroundColor = btn_info.mode === current_mode ? '#4ec9b0' : '#2d2d30';
            });
            scope.listen(button, 'click', () => {
                if (btn_info.mode === 'next') {
                    current_sample_index = (current_sample_index + 1) % manifest.sample_count;
                }
                else {
                    current_mode = btn_info.mode;
                    // Update button styles
                    button_container.querySelectorAll('button').forEach((btn, idx) => {
                        if (idx < 3) { // Only update mode buttons, not Next button
                            btn.style.backgroundColor = buttons[idx].mode === current_mode ? '#4ec9b0' : '#2d2d30';
                        }
                    });
                }
                loadFrame();
            });
            button_container.appendChild(button);
            button_elements.push({ button, btnInfo: btn_info });
        });
        controls_container.appendChild(button_container);
        controls_container.id = 'urban-controls-container';
        container.appendChild(controls_container);
    }
    else {
        // Buttons already exist, just get references
        existing_container.querySelectorAll('button').forEach((button, idx) => {
            button_elements.push({ button, btnInfo: buttons[idx] });
        });
    }
    onLanguageChange((new_lang) => {
        button_elements.forEach(({ button, btnInfo: btn_info }) => {
            button.textContent = new_lang === 'zh' ? btn_info.labelZh : btn_info.label;
        });
        // Redraw canvas with new language
        draw();
    });
    loadFrame();
    return scope.instance;
}
