export type Route = 'orbit' | 'eight' | 'manual';
export interface Point { x: number; y: number }
export interface Body extends Point { vx: number; vy: number }
export const width = 400;
export const height = 264;
export const radius = 20;
export const dt = 1 / 60;
export const ticks_per_batch = Math.round(0.5 / dt);
export const rounds = 44;
const flight_steps = 480;
const population = 24;
const elites = 4;

export function launch(): Body {
    return { x: 62, y: 176, vx: 40, vy: -26 };
}

export function beacon(route: Exclude<Route, 'manual'>, time: number): Body {
    const omega = Math.PI / 4;
    const phase = omega * time;
    // Keep the same eight-second ellipse, but accelerate across its middle
    // and slow through the turns. The pilot observes the true velocity.
    const orbit = route === 'orbit';
    const angle = orbit ? phase - 0.25 * Math.sin(2 * phase) : phase;
    const speed = orbit ? omega * (1 - 0.5 * Math.cos(2 * phase)) : omega;
    const vertical = orbit ? angle : 2 * phase;
    const amplitude = orbit ? 68 : 52;
    return {
        x: width / 2 + 126 * Math.cos(angle),
        y: 128 + amplitude * Math.sin(vertical),
        vx: -126 * speed * Math.sin(angle),
        vy: amplitude * (orbit ? speed : 2 * omega) * Math.cos(vertical),
    };
}

// The same fixed-step dynamics and policy drive the preview, training and evaluation.
// Per axis the three observations are displacement, velocity and target velocity.
export function advance(ship: Body, target: Body, weights: number[]) {
    const dx = target.x - ship.x;
    const dy = target.y - ship.y;
    const ax = weights[0] * (2 * dx) + weights[1] * ship.vx + weights[2] * target.vx;
    const ay = weights[3] * (2 * dy) + weights[4] * ship.vy + weights[5] * target.vy;
    // Small corrections require more control effort; maximum thrust is unchanged.
    const thrust = 330 / Math.max(160, Math.hypot(ax, ay));
    ship.vx += dt * (ax * thrust - 0.9 * ship.vx);
    ship.vy += dt * (ay * thrust - 0.9 * ship.vy);
    ship.x += dt * ship.vx;
    ship.y += dt * ship.vy;
    if (ship.x < 16 || ship.x > width - 16) {
        ship.x = Math.max(16, Math.min(width - 16, ship.x));
        ship.vx *= -0.4;
    }
    if (ship.y < 16 || ship.y > height - 16) {
        ship.y = Math.max(16, Math.min(height - 16, ship.y));
        ship.vy *= -0.4;
    }
}

function track(route: 'orbit' | 'eight', offset: number) {
    return Array.from({ length: flight_steps }, (_, i) => beacon(route, offset + i * dt));
}
const evaluation = [track('orbit', 0), track('eight', 0)];

function fly(weights: number[], route: Body[]) {
    const ship = launch();
    let reward = 0;
    let hits = 0;
    for (const target of route) {
        const distance = Math.hypot(target.x - ship.x, target.y - ship.y);
        if (distance < radius) hits++;
        reward += (distance < radius ? 1 : 0) - distance / 100;
        advance(ship, target, weights);
    }
    return { reward, hits };
}

// Cross-entropy policy search. All candidates in one batch see the same random
// starting phases. The two fixed evaluation flights never influence selection.
export class FlightTrainer {
    weights = Array<number>(6).fill(0);
    private spread = Array<number>(6).fill(1);
    steps = 0;
    scores = [this.evaluate()];

    private evaluate() {
        const hits = evaluation.reduce((sum, route) => sum + fly(this.weights, route).hits, 0);
        return Math.round(100 * hits / (flight_steps * evaluation.length));
    }

    train(random = Math.random) {
        const routes = [track('orbit', random() * 8), track('eight', random() * 8)];
        const candidates = Array.from({ length: population }, () => {
            const weights = this.weights.map((mean, i) => {
                const noise = Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
                return mean + noise * this.spread[i];
            });
            const reward = routes.reduce((sum, route) => sum + fly(weights, route).reward, 0);
            return { weights, reward };
        });
        const best = candidates.sort((a, b) => b.reward - a.reward).slice(0, elites);
        // Keep the initial search broad. Trust the elite mean more as the
        // search narrows, without smoothing the measured tracking score.
        const progress = (this.scores.length - 1) / (rounds - 1);
        const rate = 0.1 + 0.85 * progress ** 2;
        for (let i = 0; i < this.weights.length; ++i) {
            const mean = best.reduce((sum, c) => sum + c.weights[i], 0) / elites;
            const variance = best.reduce((sum, c) => sum + (c.weights[i] - mean) ** 2, 0) / elites;
            this.weights[i] += rate * (mean - this.weights[i]);
            this.spread[i] = Math.max(0.05, 0.88 * this.spread[i] + 0.12 * Math.sqrt(variance));
        }
        this.steps += population * flight_steps * routes.length;
        this.scores.push(this.evaluate());
    }
}
