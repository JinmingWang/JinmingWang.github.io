interface MnistModel {
    layers: {
        weights: number[][];
        biases: number[];
    }[];
    activationNames: string[];
}
import type { DemoOptions, DemoInstance } from '../types';
import { createScope } from './lifecycle';
// Computer Vision MNIST Demo
export function createDemo(options: DemoOptions): DemoInstance {
    const scope = createScope(options);
    const { canvas, canvas_context: ctx, getCurrentLanguage, onLanguageChange } = scope;
    const model_size = 28;
    const display_size = 280; // 10x scale for visibility
    canvas.width = model_size;
    canvas.height = model_size;
    canvas.style.width = display_size + 'px';
    canvas.style.height = display_size + 'px';
    canvas.style.imageRendering = 'pixelated'; // Keep pixels sharp
    let is_drawing = false;
    let has_drawing = false;
    let last_probabilities: Float32Array | null = null;
    let model: MnistModel | null = null;
    let is_loading = true;
    const brush_radius = 1.0;
    // Initialize canvas - white background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, model_size, model_size);
    // Load model
    void scope.loadJson<MnistModel>('demos/model.json', (data) => {
        model = data;
        is_loading = false;
        if (!has_drawing)
            drawPlaceholder();
    });
    // Drawing functions
    function startDrawing(e: MouseEvent | TouchEvent) {
        is_drawing = true;
        if (!has_drawing)
            clearCanvas();
        has_drawing = true;
        draw(e);
    }
    function draw(e: MouseEvent | TouchEvent) {
        if (!is_drawing)
            return;
        const pos = getMousePos(e);
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, brush_radius, 0, Math.PI * 2);
        ctx.fill();
    }
    function stopDrawing() {
        is_drawing = false;
    }
    function getMousePos(e: MouseEvent | TouchEvent) {
        const rect = canvas.getBoundingClientRect();
        let client_x, client_y;
        if ('touches' in e && e.touches[0]) {
            client_x = e.touches[0].clientX;
            client_y = e.touches[0].clientY;
        }
        else {
            if (!('clientX' in e))
                return { x: 0, y: 0 };
            client_x = e.clientX;
            client_y = e.clientY;
        }
        // Convert from display coordinates to canvas coordinates
        const x = (client_x - rect.left) / (rect.width / model_size);
        const y = (client_y - rect.top) / (rect.height / model_size);
        return { x, y };
    }
    // Mouse events
    scope.listen(canvas, 'mousedown', startDrawing);
    scope.listen(canvas, 'mousemove', draw);
    scope.listen(canvas, 'mouseup', stopDrawing);
    scope.listen(canvas, 'mouseout', stopDrawing);
    // Touch events
    scope.listen(canvas, 'touchstart', (e) => {
        e.preventDefault();
        startDrawing(e);
    }, { passive: false });
    scope.listen(canvas, 'touchmove', (e) => {
        e.preventDefault();
        draw(e);
    }, { passive: false });
    scope.listen(canvas, 'touchend', (e) => {
        e.preventDefault();
        stopDrawing();
    }, { passive: false });
    // Clear canvas
    function clearCanvas() {
        has_drawing = false;
        last_probabilities = null;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, model_size, model_size);
        clearResults();
    }
    // Get centered image data (like MNIST preprocessing)
    function getCenteredImageData() {
        const image_data = ctx.getImageData(0, 0, model_size, model_size);
        const data = image_data.data;
        // Find bounding box and center of mass
        let min_x = model_size, max_x = 0, min_y = model_size, max_y = 0;
        let sum_x = 0, sum_y = 0, count = 0;
        for (let y = 0; y < model_size; y++) {
            for (let x = 0; x < model_size; x++) {
                const idx = (y * model_size + x) * 4;
                // Check if pixel is dark (drawn on)
                const brightness = data[idx]; // R channel (grayscale)
                const darkness = 255 - brightness;
                if (darkness > 0) {
                    if (x < min_x)
                        min_x = x;
                    if (x > max_x)
                        max_x = x;
                    if (y < min_y)
                        min_y = y;
                    if (y > max_y)
                        max_y = y;
                    sum_x += x * darkness;
                    sum_y += y * darkness;
                    count += darkness;
                }
            }
        }
        if (count === 0)
            return new Float32Array(784); // Empty canvas
        // Calculate offset to center the digit at (13.5, 13.5)
        const dx = 13.5 - sum_x / count;
        const dy = 13.5 - sum_y / count;
        // Create temporary canvas for translation
        const temp_canvas = document.createElement('canvas');
        temp_canvas.width = model_size;
        temp_canvas.height = model_size;
        const t_ctx = temp_canvas.getContext('2d');
        if (!t_ctx)
            throw new Error('Canvas is unavailable');
        t_ctx.fillStyle = '#ffffff';
        t_ctx.fillRect(0, 0, model_size, model_size);
        t_ctx.translate(dx, dy);
        t_ctx.drawImage(canvas, 0, 0);
        // Extract centered data
        const centered_data = t_ctx.getImageData(0, 0, model_size, model_size).data;
        const input = new Float32Array(784);
        for (let i = 0; i < 784; i++) {
            // Invert: white background (255) -> 0, black drawing (0) -> 1
            input[i] = (255 - centered_data[i * 4]) / 255.0;
        }
        return input;
    }
    // Neural network forward pass
    function predict(input: Float32Array) {
        if (!model)
            return null;
        let activations = input;
        // Process each layer
        for (let layer_idx = 0; layer_idx < model.layers.length; layer_idx++) {
            const layer = model.layers[layer_idx];
            const weights = layer.weights; // weights[outputNeuron][inputNeuron]
            const biases = layer.biases;
            const output_size = biases.length;
            // Matrix multiplication: output = weights * input + bias
            const output = new Float32Array(output_size);
            for (let i = 0; i < output_size; i++) {
                let sum = biases[i];
                for (let j = 0; j < weights[i].length; j++) {
                    sum += weights[i][j] * activations[j];
                }
                output[i] = sum;
            }
            // Apply activation
            const activation = model.activationNames[layer_idx];
            if (activation === 'relu') {
                for (let i = 0; i < output.length; i++) {
                    output[i] = Math.max(0, output[i]);
                }
            }
            // identity activation does nothing
            activations = output;
        }
        // Apply softmax
        const exp_scores = activations.map(x => Math.exp(x));
        const sum_exp = exp_scores.reduce((a, b) => a + b, 0);
        const probabilities = exp_scores.map(x => x / sum_exp);
        return probabilities;
    }
    // Classify the drawn digit
    function classify() {
        if (!model) {
            const lang = getCurrentLanguage();
            alert(lang === 'zh' ? '模型尚未加载!' : 'Model not loaded yet!');
            return;
        }
        const input = getCenteredImageData();
        const probabilities = predict(input);
        if (probabilities) {
            displayResults(probabilities);
        }
    }
    // Display results
    function displayResults(probabilities: Float32Array) {
        last_probabilities = probabilities;
        const result_div = scope.getElement('mnist-results');
        if (!result_div)
            return;
        // Find prediction
        const max_idx = probabilities.indexOf(Math.max(...probabilities));
        const confidence = probabilities[max_idx];
        const lang = getCurrentLanguage();
        const prediction_text = lang === 'zh' ? '预测' : 'Prediction';
        const confidence_text = lang === 'zh' ? '置信度' : 'Confidence';
        let html = `
            <div style="margin-bottom: 15px; font-size: 18px;">
                <strong>${prediction_text}:</strong> 
                <span style="color: #4ec9b0; font-size: 24px; font-weight: bold;">${max_idx}</span> 
                (${confidence_text}: ${(confidence * 100).toFixed(1)}%)
            </div>
            <div style="font-size: 14px;">
        `;
        // Show all probabilities as bars
        for (let i = 0; i < probabilities.length; i++) {
            const prob = probabilities[i];
            const percentage = (prob * 100).toFixed(1);
            const bar_width = prob * 100;
            html += `
                <div style="display: flex; align-items: center; margin-bottom: 5px;">
                    <span style="width: 30px; font-family: Consolas, monospace;">${i}:</span>
                    <div style="flex: 1; height: 20px; background-color: #2d2d30; border-radius: 3px; overflow: hidden; margin: 0 10px;">
                        <div style="width: ${bar_width}%; height: 100%; background-color: ${i === max_idx ? '#4ec9b0' : '#569cd6'}; transition: width 0.3s;"></div>
                    </div>
                    <span style="width: 50px; text-align: right; font-family: Consolas, monospace; font-size: 12px;">${percentage}%</span>
                </div>
            `;
        }
        html += '</div>';
        result_div.innerHTML = html;
    }
    function clearResults() {
        const result_div = scope.getElement('mnist-results');
        if (result_div) {
            result_div.innerHTML = '';
        }
    }
    function drawPlaceholder() {
        const lang = getCurrentLanguage();
        const text = lang === 'zh' ? '绘制 0-9' : 'Draw 0-9';
        ctx.fillStyle = '#aaaaaa';
        ctx.font = '3px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(text, model_size / 2, model_size / 2);
        ctx.textAlign = 'left';
    }
    function drawError() {
        const lang = getCurrentLanguage();
        const text = lang === 'zh' ? '错误' : 'Error';
        ctx.fillStyle = '#ff0000';
        ctx.font = '3px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(text, model_size / 2, model_size / 2);
        ctx.textAlign = 'left';
    }
    // Create controls
    const container = options.container;
    // Check if controls already exist (prevent duplicates on re-load)
    let results_div = scope.getElement('mnist-results');
    let button_container = scope.getElement('mnist-button-container');
    let clear_button: HTMLButtonElement, classify_button: HTMLButtonElement;
    if (!results_div) {
        // Results container
        results_div = document.createElement('div');
        results_div.id = 'mnist-results';
        results_div.style.marginTop = '15px';
        results_div.style.padding = '15px';
        results_div.style.backgroundColor = '#2d2d30';
        results_div.style.borderRadius = '5px';
        results_div.style.minHeight = '50px';
        results_div.style.fontFamily = 'Consolas, monospace';
        results_div.style.color = '#d4d4d4';
        container.appendChild(results_div);
    }
    if (!button_container) {
        // Button container
        button_container = document.createElement('div');
        button_container.id = 'mnist-button-container';
        button_container.style.marginTop = '15px';
        button_container.style.display = 'flex';
        button_container.style.gap = '10px';
        button_container.style.justifyContent = 'center';
        // Clear button
        clear_button = document.createElement('button');
        const lang = getCurrentLanguage();
        clear_button.setAttribute('data-en', 'Clear');
        clear_button.setAttribute('data-zh', '清除');
        clear_button.textContent = lang === 'zh' ? '清除' : 'Clear';
        clear_button.style.padding = '10px 30px';
        clear_button.style.fontSize = '16px';
        clear_button.style.backgroundColor = '#858585';
        clear_button.style.color = '#ffffff';
        clear_button.style.border = 'none';
        clear_button.style.borderRadius = '5px';
        clear_button.style.cursor = 'pointer';
        clear_button.style.fontFamily = 'Consolas, monospace';
        clear_button.style.transition = 'background-color 0.3s';
        scope.listen(clear_button, 'mouseenter', () => {
            clear_button.style.backgroundColor = '#6d6d6d';
        });
        scope.listen(clear_button, 'mouseleave', () => {
            clear_button.style.backgroundColor = '#858585';
        });
        scope.listen(clear_button, 'click', clearCanvas);
        // Classify button
        classify_button = document.createElement('button');
        classify_button.setAttribute('data-en', 'Classify');
        classify_button.setAttribute('data-zh', '分类');
        classify_button.textContent = lang === 'zh' ? '分类' : 'Classify';
        classify_button.style.padding = '10px 30px';
        classify_button.style.fontSize = '16px';
        classify_button.style.backgroundColor = '#569cd6';
        classify_button.style.color = '#ffffff';
        classify_button.style.border = 'none';
        classify_button.style.borderRadius = '5px';
        classify_button.style.cursor = 'pointer';
        classify_button.style.fontFamily = 'Consolas, monospace';
        classify_button.style.transition = 'background-color 0.3s';
        scope.listen(classify_button, 'mouseenter', () => {
            classify_button.style.backgroundColor = '#4a8bc2';
        });
        scope.listen(classify_button, 'mouseleave', () => {
            classify_button.style.backgroundColor = '#569cd6';
        });
        scope.listen(classify_button, 'click', classify);
        button_container.appendChild(clear_button);
        button_container.appendChild(classify_button);
        container.appendChild(button_container);
    }
    else {
        // Elements already exist, just get references to buttons
        clear_button = button_container.querySelectorAll('button')[0];
        classify_button = button_container.querySelectorAll('button')[1];
    }
    onLanguageChange((new_lang) => {
        clear_button.textContent = new_lang === 'zh' ? '清除' : 'Clear';
        classify_button.textContent = new_lang === 'zh' ? '分类' : 'Classify';
        if (last_probabilities)
            displayResults(last_probabilities);
        if (!has_drawing && !is_loading && model) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, model_size, model_size);
            drawPlaceholder();
        }
    });
    return scope.instance;
}
