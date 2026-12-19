import { expect, test } from '@playwright/test';
import { advance, beacon, dt, FlightTrainer, launch, radius, rounds, ticks_per_batch } from '../src/demos/rl-flight';

function seededRandom(seed: number) {
    return () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
}

test('the probe observes the velocity of the variable-speed beacon', () => {
    const h = 0.0001;
    for (const route of ['orbit', 'eight'] as const) {
        for (const time of [0, 0.7, 2, 3.4, 6]) {
            const target = beacon(route, time);
            const before = beacon(route, time - h);
            const after = beacon(route, time + h);
            expect(target.vx).toBeCloseTo((after.x - before.x) / (2 * h), 4);
            expect(target.vy).toBeCloseTo((after.y - before.y) / (2 * h), 4);
        }
    }
});

test('flight policies settle around 20 seconds and transfer to new starting phases', () => {
    const batch_seconds = dt * ticks_per_batch;
    const settling_times: number[] = [];
    for (let seed = 1; seed <= 12; ++seed) {
        const trainer = new FlightTrainer();
        const random = seededRandom(seed);
        expect(trainer.scores[0]).toBeLessThan(5);
        for (let batch = 0; batch < rounds; ++batch) trainer.train(random);
        const scoreAt = (seconds: number) => trainer.scores[Math.round(seconds / batch_seconds)];
        expect(scoreAt(5)).toBeLessThan(30);
        expect(scoreAt(10)).toBeGreaterThan(10);
        expect(scoreAt(15)).toBeGreaterThan(scoreAt(10));
        expect(scoreAt(20)).toBeGreaterThan(60);
        expect(trainer.scores[rounds]).toBeGreaterThan(60);
        expect(trainer.steps).toBe(rounds * 24 * 2 * 480);

        // Settling starts when every remaining evaluation is within four
        // percentage points of the final result. Early peaks do not count.
        const settled = trainer.scores.findIndex((_, index, scores) =>
            scores.slice(index).every(score => Math.abs(score - scores[rounds]) <= 4));
        settling_times.push(settled * batch_seconds);

        // Count hits independently from the trainer on previously unseen phases.
        for (const route of ['orbit', 'eight'] as const) {
            const ship = launch();
            let hits = 0;
            for (let i = 0; i < 480; ++i) {
                const target = beacon(route, 2.37 + i * dt);
                advance(ship, target, trainer.weights);
                if (Math.hypot(target.x - ship.x, target.y - ship.y) < radius) hits++;
            }
            expect(hits).toBeGreaterThan(240);
        }
    }
    settling_times.sort((a, b) => a - b);
    const median = (settling_times[5] + settling_times[6]) / 2;
    expect(median).toBeGreaterThanOrEqual(17);
    expect(median).toBeLessThanOrEqual(22);
});
