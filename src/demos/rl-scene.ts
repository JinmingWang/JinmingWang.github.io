import { beacon, height, radius, width, type Body, type Point, type Route } from './rl-flight';

type Brush = CanvasRenderingContext2D;
const tau = Math.PI * 2;

function circle(ctx: Brush, x: number, y: number, r: number) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
}

function drawPlanet(ctx: Brush) {
    ctx.save();
    ctx.translate(61, 48);
    ctx.rotate(-0.36);
    const glow = ctx.createRadialGradient(0, 0, 18, 0, 0, 58);
    glow.addColorStop(0, '#c197ff64');
    glow.addColorStop(1, '#7a6ad400');
    ctx.fillStyle = glow;
    ctx.fillRect(-58, -58, 116, 116);
    const planet = ctx.createRadialGradient(-12, -18, 0, 4, 3, 30);
    planet.addColorStop(0, '#ffd2bc');
    planet.addColorStop(0.3, '#e59ac1');
    planet.addColorStop(0.7, '#936dc9');
    planet.addColorStop(1, '#3b3577');
    ctx.fillStyle = planet;
    circle(ctx, 0, 0, 23);
    ctx.fill();
    ctx.save();
    ctx.clip();
    for (const y of [-12, -8, 4, 13, 15]) {
        ctx.fillStyle = '#39145d22';
        ctx.fillRect(-24, y, 48, y === -8 ? 5 : 1);
    }
    ctx.restore();
    for (const r of [34, 38, 42]) {
        ctx.beginPath();
        ctx.ellipse(0, 0, r, r / 5, 0, -0.87, Math.PI + 0.87);
        ctx.lineWidth = r === 38 ? 4 : 1;
        ctx.strokeStyle = r === 38 ? '#f3c0dfbb' : '#c2b9ffc4';
        ctx.stroke();
    }
    ctx.restore();
}

// Paint the static sky, mountains and route guides once at the display resolution.
function backdrop(canvas: HTMLCanvasElement, route: Route) {
    const layer = document.createElement('canvas');
    layer.width = canvas.width;
    layer.height = canvas.height;
    const ctx = layer.getContext('2d')!;
    ctx.scale(layer.width / width, layer.height / height);
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#090d29');
    sky.addColorStop(0.45, '#27366d');
    sky.addColorStop(0.72, '#775ba2');
    sky.addColorStop(0.89, '#ffac9a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    for (let i = 1; i <= 150; i++) {
        const x = Math.abs(Math.sin(i * 578) * width * 100) % width;
        const y = Math.abs(Math.cos(i * 492) * 180 * 100) % 180;
        ctx.fillStyle = i % 3 === 0 ? '#d6f2ffad' : '#cbd3ff69';
        circle(ctx, x, y, 0.35 + (i % 5) / 8);
        ctx.fill();
        if (i % 19 === 0) {
            ctx.fillRect(x - 2.5, y - 0.5, 5, 1);
            ctx.fillRect(x - 0.5, y - 3.5, 1, 7);
        }
    }
    drawPlanet(ctx);
    ctx.fillStyle = '#705285';
    ctx.fill(new Path2D('M0 188L33 214 71 194 99 209 125 199 165 218 186 211 227 225 282 210 296 214 349 187 400 205V264H0Z'));
    ctx.fillStyle = '#453774';
    ctx.fill(new Path2D('M0 193L42 210 59 208 118 232 139 224 192 239 209 233 231 235 272 223 301 226 336 207 360 210 400 171V264H0Z'));
    ctx.fillStyle = '#241e54';
    ctx.fill(new Path2D('M0 175L57 221 73 218 92 237 118 235 183 249 209 247 229 251 268 233 285 236 326 222 400 201V264H0Z'));
    ctx.fillStyle = '#10132e';
    ctx.fill(new Path2D('M0 212L27 221 58 244 84 245 122 256 198 264 278 254 336 235 359 233 400 206V264H0Z'));
    if (route !== 'manual') {
        ctx.beginPath();
        for (let i = 0; i <= 240; ++i) {
            const p = beacon(route, i / 30);
            ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = '#fff1c97d';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 5]);
        ctx.stroke();
    }
    return layer;
}

function drawBeacon(ctx: Brush, target: Point, time: number, locked: boolean) {
    ctx.save();
    ctx.translate(target.x, target.y);
    const color = locked ? '#61ffde' : '#ffda75';
    ctx.fillStyle = color + '2a';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8;
    circle(ctx, 0, 0, radius);
    ctx.fill();
    ctx.stroke();
    const phase = time % 1;
    ctx.globalAlpha = 0.65 * (1 - phase);
    ctx.lineWidth = 1;
    circle(ctx, 0, 0, radius + 13 * phase);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    for (let i = 0; i < 4; i++) {
        ctx.fillRect(-1, radius - 3, 2, 7);
        ctx.rotate(Math.PI / 2);
    }
    ctx.rotate(Math.PI / 4);
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.fillRect(-5, -5, 10, 10);
    ctx.restore();
}

const hull = new Path2D('M14 0L-10 10 -6 0 -10 -10Z');
const wing = new Path2D('M14 0L-10 10 -6 0Z');
const window_shape = new Path2D('M7 0L-4 3 -3 0 -4 -3Z');

function drawShip(ctx: Brush, ship: Body, trail: Point[], time: number, heading: number) {
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#8ffaff';
    for (let i = 1; i < trail.length; ++i) {
        ctx.globalAlpha = 0.9 * (i / trail.length) ** 2;
        ctx.beginPath();
        ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
        ctx.lineTo(trail[i].x, trail[i].y);
        ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(heading);
    ctx.fillStyle = '#6efbff';
    ctx.shadowBlur = 9;
    ctx.shadowColor = '#59f1ff';
    ctx.beginPath();
    ctx.moveTo(-6, -3);
    ctx.lineTo(-18 - Math.cos(time * 35) * 3, 0);
    ctx.lineTo(-6, 3);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#132044';
    ctx.lineJoin = 'round';
    ctx.stroke(hull);
    ctx.fillStyle = '#ffffff';
    ctx.fill(hull);
    ctx.fillStyle = '#68deeb';
    ctx.fill(wing);
    ctx.fillStyle = '#152b61';
    ctx.fill(window_shape);
    ctx.restore();
}

export function createScene(canvas: HTMLCanvasElement, ctx: Brush) {
    canvas.width = width * 2;
    canvas.height = height * 2;
    ctx.scale(2, 2);
    let last_route: Route | undefined;
    let layer: HTMLCanvasElement;
    let heading = 0;
    return function draw(ship: Body, target: Body, route: Route, trail: Point[], time: number) {
        if (last_route !== route) {
            layer = backdrop(canvas, route);
            last_route = route;
        }
        ctx.drawImage(layer, 0, 0, width, height);
        const locked = Math.hypot(ship.x - target.x, ship.y - target.y) < radius;
        drawBeacon(ctx, target, time, locked);
        // At rest on a manually placed target, tiny velocity changes would
        // otherwise spin the probe as it settles.
        if (Math.hypot(ship.vx, ship.vy) > 2) heading = Math.atan2(ship.vy, ship.vx);
        drawShip(ctx, ship, trail, time, heading);
    };
}
