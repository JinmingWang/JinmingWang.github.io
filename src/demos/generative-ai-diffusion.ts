import type { DemoOptions, DemoInstance } from '../types';
import { createScope } from './lifecycle';
// Generative AI Diffusion Demo
export function createDemo(options: DemoOptions): DemoInstance {
    const scope = createScope(options);
    const { canvas, canvas_context: ctx, getCurrentLanguage, onLanguageChange } = scope;
    const width = canvas.width = 350;
    const height = canvas.height = 350;
    let original_image_data: ImageData | null = null;
    let current_t = 500;
    const max_t = 500;
    // Load the seed image
    scope.loadImage('demos/SEED.JPG', (image) => {
        ctx.drawImage(image, 0, 0, width, height);
        original_image_data = ctx.getImageData(0, 0, width, height);
        updateDiffusion(current_t);
    });
    // Update diffusion based on timestep t
    function updateDiffusion(t: number) {
        current_t = t;
        updateSliderDisplay(t);
        if (!original_image_data)
            return;
        // Calculate noise level (0 to 1)
        const noise_level = t / max_t;
        // Use a beta schedule for more realistic diffusion
        // This makes early steps have less noise and later steps have more
        const alpha = 1 - (noise_level * noise_level); // quadratic schedule
        const sqrt_alpha = Math.sqrt(alpha);
        const sqrt_one_minus_alpha = Math.sqrt(1 - alpha);
        // Clone original image data
        const noisy_data = ctx.createImageData(width, height);
        const original = original_image_data.data;
        const noisy = noisy_data.data;
        // Add Gaussian noise to each pixel
        for (let i = 0; i < original.length; i += 4) {
            // Generate Gaussian noise using Box-Muller transform
            const noise1 = gaussianRandom();
            const noise2 = gaussianRandom();
            const noise3 = gaussianRandom();
            // Apply diffusion formula: x_t = sqrt(alpha_t) * x_0 + sqrt(1 - alpha_t) * noise
            noisy[i] = clamp(sqrt_alpha * original[i] + sqrt_one_minus_alpha * noise1 * 128); // R
            noisy[i + 1] = clamp(sqrt_alpha * original[i + 1] + sqrt_one_minus_alpha * noise2 * 128); // G
            noisy[i + 2] = clamp(sqrt_alpha * original[i + 2] + sqrt_one_minus_alpha * noise3 * 128); // B
            noisy[i + 3] = 255; // Alpha
        }
        // Draw the noisy image
        ctx.putImageData(noisy_data, 0, 0);
        // Update slider value display
        updateSliderDisplay(t);
    }
    // Generate Gaussian random number (mean=0, std=1)
    function gaussianRandom() {
        let u = 0, v = 0;
        while (u === 0)
            u = Math.random(); // Converting [0,1) to (0,1)
        while (v === 0)
            v = Math.random();
        return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
    }
    // Clamp value to 0-255 range
    function clamp(value: number) {
        return Math.max(0, Math.min(255, Math.round(value)));
    }
    // Update slider value display
    function updateSliderDisplay(t: number) {
        const display = scope.getElement('diffusion-t-display');
        if (display) {
            display.textContent = `t = ${t}`;
        }
    }
    // Create slider control
    const container = options.container;
    const controls_container = document.createElement('div');
    controls_container.style.marginTop = '15px';
    controls_container.style.width = '100%';
    controls_container.style.display = 'flex';
    controls_container.style.flexDirection = 'column';
    controls_container.style.alignItems = 'center';
    controls_container.style.gap = '10px';
    // Time step display
    const display_div = document.createElement('div');
    display_div.id = 'diffusion-t-display';
    display_div.style.fontFamily = 'Consolas, monospace';
    display_div.style.fontSize = '16px';
    display_div.style.color = '#d4d4d4';
    display_div.style.fontWeight = 'bold';
    display_div.textContent = 't = 500';
    // Slider container
    const slider_container = document.createElement('div');
    slider_container.style.width = '90%';
    slider_container.style.display = 'flex';
    slider_container.style.alignItems = 'center';
    slider_container.style.gap = '10px';
    // Min label
    const min_label = document.createElement('span');
    min_label.textContent = '0';
    min_label.style.fontFamily = 'Consolas, monospace';
    min_label.style.fontSize = '14px';
    min_label.style.color = '#858585';
    min_label.style.minWidth = '30px';
    // Slider
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.setAttribute('aria-label', 'Diffusion timestep');
    slider.min = '0';
    slider.max = max_t.toString();
    slider.value = '500';
    slider.style.flex = '1';
    slider.style.cursor = 'pointer';
    slider.style.height = '6px';
    slider.style.background = '#4ec9b0';
    slider.style.outline = 'none';
    slider.style.borderRadius = '3px';
    // Max label
    const max_label = document.createElement('span');
    max_label.textContent = '500';
    max_label.style.fontFamily = 'Consolas, monospace';
    max_label.style.fontSize = '14px';
    max_label.style.color = '#858585';
    max_label.style.minWidth = '30px';
    max_label.style.textAlign = 'right';
    // Slider event
    scope.listen(slider, 'input', (e) => {
        const t = parseInt(slider.value);
        updateDiffusion(t);
    });
    // Assemble controls
    slider_container.appendChild(min_label);
    slider_container.appendChild(slider);
    slider_container.appendChild(max_label);
    controls_container.appendChild(display_div);
    controls_container.appendChild(slider_container);
    // Add reset button
    let button_container = scope.getElement('diffusion-button-container');
    let reset_button: HTMLButtonElement;
    if (!button_container) {
        button_container = document.createElement('div');
        button_container.id = 'diffusion-button-container';
        button_container.style.marginTop = '5px';
        reset_button = document.createElement('button');
        reset_button.setAttribute('data-en', 'Reset');
        reset_button.setAttribute('data-zh', '重置');
        // Set initial text based on current language
        const lang = getCurrentLanguage();
        reset_button.textContent = lang === 'zh' ? '重置' : 'Reset';
        reset_button.style.padding = '8px 25px';
        reset_button.style.fontSize = '14px';
        reset_button.style.backgroundColor = '#569cd6';
        reset_button.style.color = '#ffffff';
        reset_button.style.border = 'none';
        reset_button.style.borderRadius = '5px';
        reset_button.style.cursor = 'pointer';
        reset_button.style.fontFamily = 'Consolas, monospace';
        reset_button.style.transition = 'background-color 0.3s';
        scope.listen(reset_button, 'mouseenter', () => {
            reset_button.style.backgroundColor = '#4a8bc2';
        });
        scope.listen(reset_button, 'mouseleave', () => {
            reset_button.style.backgroundColor = '#569cd6';
        });
        scope.listen(reset_button, 'click', () => {
            slider.value = '500';
            updateDiffusion(500);
        });
        button_container.appendChild(reset_button);
        controls_container.appendChild(button_container);
    }
    else {
        reset_button = button_container.querySelector('button')!;
    }
    // Only append controlsContainer if not already in DOM
    if (!scope.getElement('diffusion-controls-container')) {
        controls_container.id = 'diffusion-controls-container';
        container.appendChild(controls_container);
    }
    onLanguageChange((new_lang) => {
        reset_button.textContent = new_lang === 'zh' ? '重置' : 'Reset';
        slider.setAttribute('aria-label', new_lang === 'zh' ? '扩散时间步' : 'Diffusion timestep');
    });
    return scope.instance;
}
