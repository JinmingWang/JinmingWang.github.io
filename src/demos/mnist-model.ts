// The training/export code lives in scripts/mnist-train.py. Memory layout is
// channel-first, with each convolution kernel stored in output/input/y/x order.
interface Layer {
    weights: number[];
    biases: number[];
}

export interface MnistModel {
    layers: [Layer, Layer, Layer];
}

export function validateModel(model: MnistModel) {
    const sizes = [[12, 25], [24, 12 * 25], [10, 24 * 4 * 4]];
    if (!sizes.every(([outputs, inputs], i) =>
        model.layers[i].weights.length === outputs * inputs && model.layers[i].biases.length === outputs
    )) throw new Error('Invalid MNIST model dimensions');
}

// Valid 5×5 convolution, ReLU and 2×2 max pooling, without an intermediate tensor.
function convPool(input: Float32Array, side: number, { weights, biases }: Layer) {
    const channels = input.length / (side * side);
    const size = (side - 4) / 2;
    const output = new Float32Array(biases.length * size * size);
    for (let out = 0; out < biases.length; out++) {
        for (let y = 0; y < side - 4; y++) {
            for (let x = 0; x < side - 4; x++) {
                let weight = out * channels * 25;
                let sum = biases[out];
                for (let channel = 0; channel < channels; channel++) {
                    let offset = (channel * side + y) * side + x;
                    for (let row = 0; row < 5; row++, offset += side) {
                        for (let col = 0; col < 5; col++) {
                            sum += weights[weight++] * input[offset + col];
                        }
                    }
                }
                const index = (out * size + (y >> 1)) * size + (x >> 1);
                output[index] = Math.max(output[index], sum);
            }
        }
    }
    return output;
}

export function predict(model: MnistModel, input: Float32Array) {
    const [first, second, linear] = model.layers;
    const features = convPool(convPool(input, 28, first), 12, second);
    const logits = linear.biases.map((bias, digit) => {
        let sum = bias;
        const offset = digit * features.length;
        for (let i = 0; i < features.length; i++) sum += linear.weights[offset + i] * features[i];
        return sum;
    });
    const max = Math.max(...logits);
    const scores = logits.map(value => Math.exp(value - max));
    const total = scores.reduce((sum, score) => sum + score, 0);
    return scores.map(score => score / total);
}
