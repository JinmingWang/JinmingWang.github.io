// Run node scripts/mnist-evaluate.mjs /path/to/MNIST/raw with uncompressed IDX
// files. This measures the shipped model on normalized test pixels, independently
// of browser handwriting, using the same inference code as the interactive demo.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { predict, validateModel } from '../src/demos/mnist-model.ts';

const directory = process.argv[2];
const model = JSON.parse(readFileSync(new URL('../public/demos/model.json', import.meta.url), 'utf8'));
validateModel(model);
const images = readFileSync(join(directory, 't10k-images-idx3-ubyte')).subarray(16);
const labels = readFileSync(join(directory, 't10k-labels-idx1-ubyte')).subarray(8);
if (labels.length !== 10000 || images.length !== 784 * labels.length) throw Error('Invalid test set size');

let correct = 0;
for (const [i, label] of labels.entries()) {
    const input = Float32Array.from(images.subarray(i * 784, (i + 1) * 784), value => value / 255);
    const scores = predict(model, input);
    if (scores.indexOf(Math.max(...scores)) === label) correct++;
}
console.log(`MNIST test: ${correct}/${labels.length} (${(correct * 100 / labels.length).toFixed(2)}%)`);
