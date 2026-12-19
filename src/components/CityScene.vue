<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue';
import { Pause, Play } from '@lucide/vue';
import type { Language } from '../types';

defineProps<{ language: Language }>();
const illustration = ref<HTMLElement>();
const paused = ref(matchMedia('(prefers-reduced-motion: reduce)').matches);
const visible = ref(true);
const observer = new IntersectionObserver(([entry]) => { visible.value = entry.isIntersecting; });
onMounted(() => observer.observe(illustration.value!));
onBeforeUnmount(() => observer.disconnect());

// Project a street grid and its blocks onto the same 2:1 isometric plane.
function project(x: number, y: number) {
  return [350 + (x - y) * 42, 233 + (x + y) * 21];
}
function route(points: number[][]) {
  return 'M' + points.map(([x,y]) => project(x,y).join(' ')).join('L');
}
const roads = Array.from({ length: 17 }, (_, i) => {
  const lane = i - 8;
  return route([[-9, lane],[9, lane]]) + route([[lane,-9],[lane,9]]);
}).join('');
const routes = [
  [[-9,2],[-2,2],[-2,3],[1,3],[1,1],[5,1],[5,-4],[10,-4]],
  [[-8,-3],[0,-3],[0,-1],[3,-1],[3,5],[8,5]],
  [[-3,9],[-3,4],[0,4],[0,6],[1,6],[1,9]],
  [[-4,-9],[-4,-2],[-6,-2],[-6,7]],
  [[-8,0],[-1,0],[-1,-2],[2,-2],[2,-5],[7,-5]],
].map(route);
const lights = [[-2,2],[1,3],[1,1],[5,1],[5,-4],[0,-3],[3,-1],[3,4],[-4,-2],[-6,0],[-1,0],[2,-5],[-3,4]];
const towers: Record<string, number> = {
  '-2,-3': 73, '-1,-2': 132, '0,-1': 114, '1,-1': 74, '0,-2': 82, '2,-3': 100,
  '-3,0': 89, '-2,0': 55, '-2,1': 70, '-3,2': 50, '1,1': 52, '2,1': 39, '3,-2': 55,
};
// Seeded variation keeps the skyline, windows and rooftop lights stable on re-render.
let seed = 19;
function random() {
  seed = seed * 16807 % 2147483647;
  return seed / 2147483647;
}
const buildings = [];
for (let row = -7; row <= 7; row++) {
  for (let x = -5; x <= 5; x++) {
    const y = row - x;
    const r = Math.hypot(x + .5, y + .5);
    if (r > 5.2 || (r > 3 && random() < .24)) continue;
    const [cx, cy] = project(x + .5, y + .5);
    const h = towers[[x,y].join()] || Math.round(6 + random() ** 2 * (57 - 9*r));
    const w = Math.floor(20 + random() * 11);
    const windows: string[] = [];
    const lines: string[] = [];
    for (const side of [-1, 1]) {
      for (let floor = 4; floor < h - 2; floor += 5) {
        const strip = 'M' + side * 2 + ' ' + (floor - 1) + 'l' + (w-4)*side + ' ' + (-(w-4)/2);
        lines.push(strip);
        for (let col = 4; col < w-3; col+=5) {
          if (random() > .81) windows.push('M' + col*side + ' ' + (floor-col/2) + 'l' + 2*side + ' -1');
        }
      }
    }
    buildings.push({
      cx, cy, h, w, opacity: Math.min(1, 1.7 - r*.235), lines: lines.join(''), windows: windows.join(''),
      tone: (x-y > 1 || (x-y < -3 && y > 0)) ? 'blue' : 'green',
    });
  }
}
const aerial = [
  'M89 219 Q174 32 310 144 T553 183',
  'M201 202 Q358 -18 545 152',
  'M289 225 Q452 68 615 241',
];
const stars = Array.from({length: 74}, () => ({ x: 43+random()*608, y: 24+random()*314, s: .5+random()*1.55 }));
</script>
<template>
  <div ref="illustration" class="city" :class="{ paused: paused || !visible }">
    <svg viewBox="0 0 700 440" aria-hidden="true" fill="none">
      <defs>
        <radialGradient id="vignette">
          <stop offset=".47" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/>
        </radialGradient>
        <mask id="city-edge"><ellipse cx="350" cy="238" rx="352" ry="205" fill="url(#vignette)"/></mask>
        <template v-for="tone in ['green', 'blue']" :key="tone">
          <linearGradient :id="'shade-' + tone" :class="tone" x2="0" y2="1">
            <stop stop-color="currentColor" stop-opacity=".28"/><stop offset="1" stop-color="currentColor" stop-opacity=".02"/>
          </linearGradient>
          <radialGradient :id="'halo-' + tone" :class="tone">
            <stop stop-color="currentColor" stop-opacity=".6"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/>
          </radialGradient>
        </template>
        <g id="signal">
          <circle r="15" fill="url(#halo-green)"/><circle r="5" stroke="currentColor"/>
          <circle r="3" fill="currentColor"/><circle r="1.3" fill="white"/>
        </g>
      </defs>
      <g mask="url(#city-edge)">
        <path :d="roads" stroke="var(--secondary)" stroke-width="13" opacity=".055"/>
        <path :d="roads" stroke="var(--secondary)" stroke-width="1" opacity=".45" stroke-dasharray="4 4"/>
        <g v-for="(path,i) in routes" :key="path" :class="i%2 ? 'blue' : 'green'" stroke="currentColor" stroke-linejoin="round">
          <path :d="path" stroke-width="8" opacity=".13"/>
          <path :d="path" stroke-width="2" opacity=".95"/>
          <path class="pulse" :d="path" pathLength="100" stroke-width="3" :style="{ animationDelay: -i*1.6+'s' }"/>
        </g>
        <use v-for="([x,y], i) in lights" :key="i" href="#signal" :transform="'translate('+project(x,y)+')'" :class="i%3 ? 'green' : 'blue'"/>
      </g>
      <g v-for="({x,y,s}, i) in stars" :key="i" :transform="'translate('+x+','+y+')'" :class="i%3 ? 'blue' : 'green'">
        <path v-if="i%6===0" d="M-4 0H4 M0 -4V4" stroke="currentColor" opacity=".8"/>
        <circle v-else :r="s" fill="currentColor" opacity=".48"/>
      </g>
      <g v-for="({cx,cy,w,h,lines,windows,opacity,tone}, i) in buildings" :key="i" :class="tone"
         :transform="'translate('+cx+','+(cy+w/2-h)+')'" :opacity="opacity" stroke="currentColor" stroke-width=".85" stroke-linejoin="round">
        <path :d="`M0 0l${w} ${-w/2}v${h}l${-w} ${w/2}l${-w} ${-w/2}v${-h}Z`" fill="var(--bg)" stroke-opacity=".8"/>
        <path :d="`M0 0l${-w} ${-w/2}v${h}l${w} ${w/2}Z`" :fill="'url(#shade-' + tone + ')'" opacity=".8"/>
        <path :d="`M0 0l${w} ${-w/2}l${-w} ${-w/2}l${-w} ${w/2}Z`" fill="var(--surface)"/>
        <path :d="`M0 0l${w} ${-w/2}l${-w} ${-w/2}l${-w} ${w/2}Z`" fill="currentColor" fill-opacity=".22"/>
        <path :d="lines" opacity=".26" stroke-width=".75"/>
        <path :d="windows" stroke-width="1.65"/>
        <g v-if="h > 65" :transform="'translate(0,'+(-w/2)+')'">
          <path d="M0 0v-21 M-4 -8v8h8v-8Z" fill="var(--bg)" />
          <circle cy="-21" r="3" fill="currentColor"/>
          <circle cy="-21" r="13" :fill="'url(#halo-' + tone + ')'" stroke="none"/>
        </g>
      </g>
      <g v-for="(path,i) in aerial" :key="path" :class="i%2 ? 'blue' : 'green'">
        <path :d="path" stroke="currentColor" stroke-width="1" stroke-dasharray="3 5" opacity=".86"/>
        <path :d="path" pathLength="100" class="pulse" stroke-width="2.4" stroke="currentColor" stroke-linecap="round" :style="{ animationDelay: -i*2+'s' }"/>
      </g>
      <g class="green">
        <use href="#signal" x="89" y="219"/><use href="#signal" x="553" y="183"/>
        <use href="#signal" x="615" y="241"/><use href="#signal" x="289" y="225"/>
      </g>
      <g class="blue"><use href="#signal" x="201" y="202"/><use href="#signal" x="545" y="152"/></g>
      <g class="mascot" transform="translate(538 54)" stroke="var(--accent)" stroke-width="3" stroke-linejoin="round">
        <path d="M-30 2L-28 -20L-13 -10Q0 -13 13 -10L28 -20L30 2C42 39 -42 39 -30 2Z" fill="var(--surface)"/>
        <path d="M-12 4v5M12 4v5M-5 11Q-3 15 0 11Q3 15 5 11" stroke-linecap="round"/>
        <path d="M-21 13h6m30 0h6" stroke-width="4"/>
      </g>
      <g class="pixel-heart" transform="translate(131 49)scale(4)">
        <path fill="var(--third)" d="M1 0h3v1h1v1h1V1h1V0h3v1h1v4h-1v1H9v1H8v1H7v1H6v1H5V9H4V8H3V7H2V6H1V5H0V1h1Z"/>
        <path fill="white" d="M1 2h1V1h2v1H2v2H1Z"/>
      </g>
    </svg>
    <button class="motion-control" type="button" @click="paused = !paused"
      :aria-label="paused ? (language === 'en' ? 'Animate city' : '播放城市动画') : (language === 'en' ? 'Pause city' : '暂停城市动画')">
      <component :is="paused ? Play : Pause" :size="15"/>
    </button>
  </div>
</template>
<style scoped>
.city {
  position: relative;
  margin: 0 -5% 0 -5%;
  background: radial-gradient(ellipse at 50% 55%, color-mix(in srgb, var(--secondary) 9%, transparent), transparent 68%);
}
.city > svg { width: 100%; display: block; }
.blue { color: var(--secondary); }
.green { color: var(--accent); }
.pulse {
  stroke-dasharray: 3 47;
  animation: travel 7s linear infinite;
  filter: drop-shadow(0 0 3px currentColor);
}
@keyframes travel { to { stroke-dashoffset: -100; } }
.paused .pulse { animation-play-state: paused; }
.motion-control {
  position: absolute;
  right: 5%;
  bottom: 8%;
  color: var(--muted);
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border: 1px solid var(--border);
  border-radius: 50%;
}
.motion-control:hover { color: var(--accent); border-color: var(--accent); }
.mascot, .pixel-heart { display: none; }
[data-theme="neon"] .mascot, [data-theme="pixel"] .pixel-heart { display: block; }
[data-theme="pixel"] .city > svg { shape-rendering: crispEdges; }
@media (prefers-reduced-motion: reduce) { .motion-control { display: none; } }
</style>
