// Every mode mixes the underlying values with one fixed draw of Gaussian noise.
// Only the image mode operates on pixels. The other plots render *after* mixing.
export const modes = ['image', 'points', 'signal', 'trajectory'] as const;
export type Mode = typeof modes[number];
type Plot = Exclude<Mode, 'image'>;
type Brush = CanvasRenderingContext2D;
export interface Sample {
    size: number;
    original: HTMLImageElement;
    paint(ctx: Brush, signal: number, noise: number): void;
}

function gaussianNoise(length: number, scale: number) {
    const noise = new Float32Array(length);
    for (let i = 0; i < length; i += 2) {
        const r = scale * Math.sqrt(-2 * Math.log(1 - Math.random()));
        const theta = Math.random() * Math.PI * 2;
        noise[i] = r * Math.cos(theta);
        noise[i + 1] = r * Math.sin(theta);
    }
    return noise;
}

const size = 350;
const centre = size / 2;

export function imageSample(original: HTMLImageElement): Sample {
    const buffer = document.createElement('canvas');
    buffer.width = buffer.height = size;
    const ctx = buffer.getContext('2d')!;
    ctx.drawImage(original, 0, 0, size, size);
    const source = ctx.getImageData(0, 0, size, size).data;
    const pixels = ctx.createImageData(size, size);
    const epsilon = gaussianNoise(source.length, 127.5);
    return {
        size, original,
        paint(target, signal, noise) {
            const data = pixels.data;
            for (let i = 0; i < data.length; i += 4) {
                for (let j = i; j < i + 3; j++) {
                    data[j] = 127.5 + signal * (source[j] - 127.5) + noise * epsilon[j];
                }
                data[i + 3] = 255;
            }
            target.putImageData(pixels, 0, 0);
        }
    };
}

// Two interleaved spiral arms, a modulated signal and a synthetic urban route.
// Coordinates are relative to the plot centre. The signal's time axis stays fixed.
function cleanValues(mode: Plot) {
    if (mode === 'points') {
        const points = new Float32Array(1200 * 2);
        const jitter = gaussianNoise(points.length, 3.5);
        for (let i = 0; i < points.length; i += 2) {
            const t = Math.sqrt(i / points.length);
            const radius = 6 + 135 * t;
            const angle = t * 8.7 + (i % 4 ? Math.PI : 0);
            points[i] = radius * Math.cos(angle) + jitter[i];
            points[i + 1] = radius * Math.sin(angle) + jitter[i + 1];
        }
        return points;
    }
    if (mode === 'signal') {
        return Float32Array.from({ length: 160 }, (_, i) => {
            const t = i / 159;
            return -Math.sin(Math.PI * (4 * t + 7 * t * t)) * (52 + 42 * Math.sin(3 * Math.PI * t))
                - 18 * Math.cos(4 * Math.PI * t);
        });
    }
    const corners = [[45,285],[105,285],[105,225],[205,225],[205,165],[145,165],[145,105],[245,105],[245,45],[305,45]];
    const path: number[] = [];
    for (let i = 1; i < corners.length; i++) {
        const [x, y] = corners[i - 1];
        const dx = corners[i][0] - x, dy = corners[i][1] - y;
        const steps = Math.hypot(dx, dy) / 20;
        for (let j = 0; j < steps; j++) path.push(x + dx * j / steps - centre, y + dy * j / steps - centre);
    }
    path.push(...corners.at(-1)!.map(value => value - centre));
    return Float32Array.from(path);
}

function drawBackdrop(ctx: Brush, mode: Plot) {
    const gradient = ctx.createLinearGradient(0, 0, size, size);
    gradient.addColorStop(0, '#142c43');
    gradient.addColorStop(1, '#0c1126');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    if (mode === 'trajectory') {
        // Fixed city blocks provide a spatial reference as the samples move.
        for (let x = -15; x < size; x += 20) {
            for (let y = -15; y < size; y += 20) {
                ctx.fillStyle = (x * 3 + y) % 140 === 0 ? '#225050' : '#203950';
                ctx.fillRect(x + 1.5, y + 1.5, 17, 17);
            }
        }
        ctx.strokeStyle = '#0a192c';
        ctx.lineWidth = 7;
        ctx.stroke(new Path2D('M-5 105H355M-5 225H355M105 -5V355M245 -5V355'));
        return;
    }
    for (let i = 0; i <= size; i += 25) {
        ctx.fillStyle = i === centre ? '#8ac9fb4d' : '#8ac9fb16';
        ctx.fillRect(i, 0, .8, size);
        ctx.fillRect(0, i, size, .8);
    }
}

function plotPoints(ctx: Brush, values: Float32Array) {
    for (const [arm, colour] of ['#64f0de', '#ba9aff'].entries()) {
        ctx.beginPath();
        for (let i = arm * 2; i < values.length; i += 4) {
            const x = values[i], y = values[i + 1];
            ctx.moveTo(x + 1.65, y);
            ctx.arc(x, y, 1.65, 0, Math.PI * 2);
        }
        ctx.fillStyle = colour;
        ctx.fill();
    }
}

function plotSignal(ctx: Brush, values: Float32Array) {
    const path = new Path2D();
    values.forEach((y, i) => path.lineTo(12 + i * (size - 24) / (values.length - 1), y));
    const gradient = ctx.createLinearGradient(0, 0, size, 0);
    gradient.addColorStop(0, '#6af7d7');
    gradient.addColorStop(.5, '#73ccff');
    gradient.addColorStop(1, '#cf92ff');
    ctx.strokeStyle = gradient;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2;
    ctx.stroke(path);
    path.lineTo(size - 12, centre);
    path.lineTo(12, centre);
    ctx.fillStyle = gradient;
    ctx.globalAlpha = .18;
    ctx.fill(path);
}

function plotRoute(ctx: Brush, values: Float32Array) {
    for (let i = 2; i < values.length; i += 2) {
        ctx.strokeStyle = `hsl(${165 + i * 105 / values.length} 87% 72%)`;
        ctx.beginPath();
        ctx.moveTo(values[i - 2], values[i - 1]);
        ctx.lineTo(values[i], values[i + 1]);
        ctx.lineWidth = 2.4;
        ctx.stroke();
    }
    for (let i = 0; i < values.length; i += 2) {
        const end = i === 0 || i === values.length - 2;
        ctx.beginPath();
        ctx.arc(values[i], values[i + 1], end ? 6 : 2.5, 0, Math.PI * 2);
        ctx.fillStyle = end ? (i === 0 ? '#67ffcd' : '#ffa765') : '#ccefff';
        ctx.fill();
        ctx.strokeStyle = '#101934';
        ctx.lineWidth = 1.4;
        ctx.stroke();
    }
}

export function plotSample(mode: Plot): Sample {
    const clean = cleanValues(mode);
    const epsilon = gaussianNoise(clean.length, 52);
    const values = new Float32Array(clean.length);
    const plot = { points: plotPoints, signal: plotSignal, trajectory: plotRoute }[mode];
    const backdrop = document.createElement('canvas');
    backdrop.width = backdrop.height = size * 2;
    const background = backdrop.getContext('2d')!;
    background.scale(2, 2);
    drawBackdrop(background, mode);
    function paint(ctx: Brush, signal: number, noise: number) {
        for (let i = 0; i < values.length; i++) {
            values[i] = centre + signal * clean[i] + noise * epsilon[i];
        }
        ctx.drawImage(backdrop, 0, 0);
        ctx.save();
        ctx.scale(2, 2);
        plot(ctx, values);
        ctx.restore();
    }
    const preview = document.createElement('canvas');
    preview.width = preview.height = backdrop.width;
    paint(preview.getContext('2d')!, 1, 0);
    const original = new Image();
    original.src = preview.toDataURL();
    return { size: backdrop.width, original, paint };
}
