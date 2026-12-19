<script setup lang="ts">
import { useId } from 'vue';

defineProps<{ demo: string }>();

// Each illustration is self-contained, including when a preview appears twice.
const prefix = useId();
const id = (name: string) => `${prefix}-${name}`;
const paint = (name: string) => `url(#${id(name)})`;
const refId = (name: string) => `#${id(name)}`;

// Deterministic noise, grouped into one SVG path per colour instead of a DOM
// node for every pixel. The right edge dissolves into the intact wing.
function pixels(index: number) {
  let result = '';
  for (let row = 0; row < 33; row++) {
    for (let col = 1; col < 34; col++) {
      const sample = Math.abs(Math.sin((row * 43 + col) * 75.11) * 5293) % 1;
      if (Math.floor(sample * 6) !== index) continue;
      const y = 6 * row + 2;
      const x = 6 * col + 9;
      const distance = Math.hypot((x - 114) / 110, (y - 98) / 90);
      const size = Math.min(6, Math.round(6 * (1 - distance + (sample * 6 % 1) * .48)));
      if (size > 0) result += `M${x} ${y}h${size}v${size}h-${size}z`;
    }
  }
  return result;
}
</script>

<template>
  <svg class="demo-art" viewBox="0 0 430 200" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <pattern :id="id('grid')" width="20" height="20" patternUnits="userSpaceOnUse">
        <path d="M0 20V0H20" fill="none" stroke="#f3f8ff" stroke-opacity=".12"/>
        <circle cx="1" cy="1" r="1" fill="#dbfcff" opacity=".32"/>
      </pattern>
      <pattern :id="id('dots')" width="13" height="13" patternUnits="userSpaceOnUse">
        <circle cx="5" cy="5" r=".9" fill="#d3e0ff" opacity=".25"/>
      </pattern>
    </defs>

    <g v-if="demo === 'classification'">
      <defs>
        <linearGradient :id="id('classes')" x1="0" y1=".3" x2="1" y2=".63">
          <stop stop-color="#104c50"/><stop offset=".46" stop-color="#112437"/>
          <stop offset=".54" stop-color="#252339"/><stop offset="1" stop-color="#5e3238"/>
        </linearGradient>
        <linearGradient :id="id('point')" x2=".5" y2="1">
          <stop stop-color="#9bffec"/><stop offset="1" stop-color="#22d4bc"/>
        </linearGradient>
        <path :id="id('cross')" d="M-6-6 6 6M6-6-6 6" stroke="#ffad77" stroke-width="4.5" stroke-linecap="round"/>
      </defs>
      <path d="M0 0H430V200H0Z" :fill="paint('classes')"/>
      <path d="M0 0H430V200H0Z" :fill="paint('grid')"/>
      <g class="art-boundary" fill="none" stroke="#f3fbff">
        <path class="art-flow" d="M106 204 243-4M187 204 324-4" stroke-dasharray="5 6" stroke-width="1.5" opacity=".43"/>
        <path d="M146.5 204 283.5-4" stroke-width="12" opacity=".075"/>
        <path d="M146.5 204 283.5-4" stroke-width="2.6"/>
      </g>
      <g :fill="paint('point')">
        <circle v-for="([x,y,r], i) of [[48,114,6],[67,66,9],[82,142,7],[104,82,6],[121,36,7],
          [135,118,10],[158,60,8],[168,23,5],[148,151,5],[96,107,5],[200,49,7],[213,84,6],
          [114,165,6],[64,35,4],[252,112,7],[142,66,4],[168,112,5]]" :key="i" :cx="x" :cy="y" :r="r"/>
      </g>
      <use v-for="([x,y,s], i) of [[179,88,1],[217,141,.8],[243,158,1],[283,82,.85],[264,57,.8],
        [309,46,1.2],[304,130,1],[275,173,.75],[355,88,.9],[381,60,.7],[335,159,1.1],
        [345,40,.65],[322,98,.65],[291,106,.55],[373,130,1.2],[205,176,.6]]"
        :key="i" :href="refId('cross')" :transform="`translate(${x} ${y})scale(${s})`"/>
      <g fill="none" stroke="#fff" stroke-width="1.5" opacity=".85">
        <circle cx="179" cy="88" r="15"/><circle cx="252" cy="112" r="15"/>
      </g>
    </g>

    <g v-else-if="demo === 'diffusion'">
      <defs>
        <radialGradient :id="id('bloom')" cx=".58" cy=".5" r=".68">
          <stop stop-color="#7f385c"/><stop offset=".58" stop-color="#412750"/><stop offset="1" stop-color="#1d182f"/>
        </radialGradient>
        <linearGradient :id="id('wing')" x1="0" y1=".65" x2=".94" y2=".1">
          <stop stop-color="#ab4bc6"/><stop offset=".46" stop-color="#ff668a"/>
          <stop offset="1" stop-color="#ffce7f"/>
        </linearGradient>
        <linearGradient :id="id('lower')" x2=".55" y2="1">
          <stop stop-color="#ff776f"/><stop offset=".55" stop-color="#ea628e"/><stop offset="1" stop-color="#ae77ff"/>
        </linearGradient>
        <g :id="id('butterfly')" stroke="#361937" stroke-linejoin="round">
          <path d="M220 108Q265 95 305 99C334 142 289 194 263 175Q234 164 220 108Z" :fill="paint('lower')" stroke-width="4"/>
          <path d="M222 103Q270 105 302 113M229 110Q272 122 302 144M234 121Q270 147 277 173M248 133Q257 120 275 107"
            fill="none" stroke-width="2.4" opacity=".73"/>
          <path d="M221 110C234 68 315 16 357 20C360 64 328 104 298 111Q263 115 221 110Z" :fill="paint('wing')" stroke-width="4"/>
          <path d="M226 108Q287 78 344 31M262 88Q297 83 330 84M284 74Q290 53 306 37M241 103Q273 107 302 85M282 107Q291 97 296 85"
            fill="none" stroke-width="2.7" opacity=".84"/>
          <path d="M284 109Q338 87 347 26L355 22Q345 115 284 109M252 160Q302 178 306 112L309 115Q309 174 277 176Q264 176 252 160" fill="#361937"/>
          <g stroke="none" fill="#ffe1a2">
            <circle cx="343" cy="48" r="2.2"/><circle cx="337" cy="62" r="3.5"/><circle cx="327" cy="78" r="4"/>
            <circle cx="315" cy="90" r="3.6"/><circle cx="303" cy="98" r="2.2"/>
            <circle cx="278" cy="165" r="3.3"/><circle cx="293" cy="157" r="2.7"/><circle cx="301" cy="145" r="2.2"/>
          </g>
        </g>
        <linearGradient :id="id('fade')">
          <stop stop-color="#000"/><stop offset=".38" stop-color="#111"/><stop offset="1" stop-color="#fff"/>
        </linearGradient>
        <mask :id="id('dissolve')" maskUnits="userSpaceOnUse" x="60" y="0" width="160" height="200">
          <rect x="70" width="150" height="200" :fill="paint('fade')"/>
        </mask>
      </defs>
      <path :fill="paint('bloom')" d="M0 0H430V200H0Z"/>
      <path :fill="paint('dots')" d="M0 0H430V200H0Z"/>
      <g :mask="paint('dissolve')">
        <use :href="refId('butterfly')" transform="translate(440 0)scale(-1 1)"/>
      </g>
      <g class="art-pixels">
        <path v-for="(color,i) in ['#ef799c','#ce69fa','#ffbe91','#9167d0','#fbd9ff','#f94986']"
          :key="color" :fill="color" :d="pixels(i)"/>
      </g>
      <use :href="refId('butterfly')"/>
      <g stroke="#ffceba" stroke-width="1.8" fill="none" stroke-linecap="round">
        <path d="M220 94Q217 64 202 59M220 94Q223 64 238 59"/>
        <path d="M220 85Q230 97 220 148Q210 97 220 85" stroke="#221535" fill="#361937"/>
      </g>
      <path d="M364 106l2 7 7 2-7 2-2 7-2-7-7-2 7-2ZM264 21l1 5 5 1-5 1-1 5-1-5-5-1 5-1Z" fill="#ffdfa4"/>
    </g>

    <g v-else-if="demo === 'urban'">
      <defs>
        <pattern :id="id('streets')" width="116" height="82" patternUnits="userSpaceOnUse">
          <rect width="116" height="82" fill="#132438"/>
          <path d="M0 41H116M58 0V82M29 0V41M96 41V82M58 22H116" stroke="#3f566c" stroke-width="1.8"/>
          <path d="M0 82V0H116" fill="none" stroke="#587188" stroke-width="5"/>
          <path d="M4 4h19v33H4zM62 5h32v13H62zM62 46h30v31H62zM99 46h12v16H99z" fill="#1d354b"/>
          <path d="M4 46h28v30H4z" fill="#184646"/>
          <path d="M37 46h16v31H37zM33 4h20v15H33zM33 24h9v12H33zM62 25h49v12H62z" fill="#243c51"/>
        </pattern>
        <path :id="id('river')" d="M299-50 C200 46 294 102 182 124 S56 146 24 247"/>
        <path :id="id('trip')" d="M58 123H116V82H174V123H290V82H348"/>
        <path :id="id('freeway')" d="M-10 38Q104 38 156 135T332 171L462 57"/>
      </defs>
      <g transform="translate(0 16)rotate(-10 215 100)">
        <path d="M-80-80H510V280H-80Z" :fill="paint('streets')"/>
        <g fill="none">
          <use :href="refId('river')" stroke="#17344a" stroke-width="48"/>
          <use :href="refId('river')" stroke="#285c81" stroke-width="36"/>
          <use :href="refId('river')" stroke="#225276" stroke-width="32"/>
          <use :href="refId('freeway')" stroke="#14283d" stroke-width="13"/>
          <use :href="refId('freeway')" stroke="#526477" stroke-width="7"/>
          <use :href="refId('freeway')" stroke="#293d52" stroke-width="2"/>
          <path d="M174 41H298M174 82H298M116 123H290M116 147V98M232 74V148" stroke="#53697e" stroke-width="6"/>
          <path d="M174 41H298M174 82H298M116 123H290M116 147V98M232 74V148" stroke="#1b3044" stroke-width="2"/>
          <path d="M-40 164H233V41H348V-46" stroke="#49d3ff" stroke-width="3" opacity=".72"/>
          <use :href="refId('trip')" stroke="#12273c" stroke-linejoin="round" stroke-width="13"/>
          <use :href="refId('trip')" stroke="#4deac5" stroke-linejoin="round" stroke-width="6"/>
          <use class="art-flow" :href="refId('trip')" stroke="#d5fff2" stroke-width="2" stroke-dasharray="5 6"/>
        </g>
        <g fill="#0a433f" stroke="#86ffe6" stroke-width="3">
          <circle v-for="([x,y],i) in [[116,123],[116,82],[174,82],[174,123],[232,123],[290,123],[290,82]]"
            :key="i" :cx="x" :cy="y" r="4.5"/>
          <circle cx="58" cy="123" r="17" opacity=".48"/>
          <circle cx="58" cy="123" r="8" fill="#fff" stroke="#26cbb4" stroke-width="4"/>
        </g>
        <g transform="translate(348 82)rotate(10)">
          <ellipse rx="21" ry="7" fill="#ffc083" opacity=".25"/>
          <g class="art-pin">
            <path d="M0 0C-6-7-22-23-22-36a22 22 0 1 1 44 0C22-23 6-7 0 0Z" fill="#ff9a63" stroke="#ffd7aa" stroke-width="2"/>
            <circle cy="-36" r="9" fill="#1b3145"/>
          </g>
        </g>
      </g>
    </g>

    <g v-else-if="demo === 'mnist'">
      <defs>
        <linearGradient :id="id('network')" x1="0" y1="0" x2=".9" y2="1">
          <stop stop-color="#352e6f"/><stop offset=".64" stop-color="#20254d"/><stop offset="1" stop-color="#0b233b"/>
        </linearGradient>
        <linearGradient :id="id('ink')" x2=".25" y2="1">
          <stop stop-color="#fff"/><stop offset="1" stop-color="#d3caff"/>
        </linearGradient>
        <pattern :id="id('matrix')" width="5" height="5" patternUnits="userSpaceOnUse">
          <path d="M0 5V0H5" stroke="#adb5ff" stroke-opacity=".38" fill="none"/>
        </pattern>
        <path :id="id('eight')" d="M130 47C104 42 73 63 90 84S151 118 129 143C114 162 72 161 78 137S136 90 141 66Q144 49 128 47"/>
      </defs>
      <path d="M0 0H430V200H0Z" :fill="paint('network')"/>
      <path d="M0 0H430V200H0Z" :fill="paint('dots')"/>
      <rect x="40" y="30" width="140" height="140" fill="#0a1029"/>
      <rect x="40" y="30" width="140" height="140" :fill="paint('matrix')"/>
      <g fill="none">
        <path d="M37 48V27H58M162 27H183V48M183 152V173H162M58 173H37V152" stroke-width="3" stroke="#bda8ff"/>
        <use :href="refId('eight')" stroke="#966cff" stroke-width="22" opacity=".3"/>
        <use :href="refId('eight')" :stroke="paint('ink')" stroke-width="13" stroke-linecap="round"/>
        <path class="art-scan" d="M35 82H185" stroke="#6de3ff" stroke-width="2"/>
      </g>
      <g stroke="#9eabff" stroke-width="1.3" opacity=".38" fill="none">
        <path v-for="i in 5" :key="i" :d="`M180 ${10+i*30}H232l58 ${45-i*30}M232 ${10+i*30}L290 85M232 ${10+i*30}L290 115M232 ${10+i*30}L290 145`"/>
        <path v-for="i in 10" :key="i" :d="`M290 55L348 ${23+i*14} 290 85M290 115L348 ${23+i*14} 290 145`"/>
      </g>
      <path d="M180 70H232L290 115 348 149M180 130H232L290 85 348 149" fill="none" stroke="#7ff6ed" stroke-width="2.4"/>
      <g stroke="#bda4ff" stroke-width="2.6">
        <circle v-for="i in 5" :key="i" cx="232" :cy="10+i*30" r="6.5" :fill="i%2 ? '#342758' : '#ebd8ff'"/>
        <circle v-for="i in 4" :key="i" cx="290" :cy="25+i*30" r="6.5" :fill="(i===2||i===3) ? '#ebd8ff' : '#342758'"/>
      </g>
      <g v-for="(w,i) in [9,5,14,10,7,16,6,11,43,9]" :key="i" :transform="`translate(348 ${37+i*14})`">
        <circle :r="i === 8 ? 5 : 3" :fill="i === 8 ? '#7ff6ed' : '#9d9ee9'"/>
        <rect x="10" y="-3" height="6" width="43" rx="2" fill="#384068"/>
        <rect x="10" y="-3" height="6" :width="w" rx="2" :fill="i === 8 ? '#7ff6ed' : '#a59eff'"/>
      </g>
    </g>

    <g v-else-if="demo === 'flight'">
      <defs>
        <linearGradient :id="id('sky')" x2="0" y2="1">
          <stop stop-color="#0c1135"/><stop offset=".43" stop-color="#303977"/>
          <stop offset=".7" stop-color="#775ba2"/><stop offset=".92" stop-color="#ffab9c"/>
        </linearGradient>
        <radialGradient :id="id('planet')" cx=".25" cy=".15" r=".85">
          <stop stop-color="#ffd3be"/><stop offset=".35" stop-color="#e89fc1"/>
          <stop offset=".72" stop-color="#956cc4"/><stop offset="1" stop-color="#513f8c"/>
        </radialGradient>
        <linearGradient :id="id('trail')">
          <stop stop-color="#63eeff" stop-opacity="0"/><stop offset=".77" stop-color="#63eeff"/><stop offset="1" stop-color="#fff"/>
        </linearGradient>
      </defs>
      <path d="M0 0H430V200H0Z" :fill="paint('sky')"/>
      <g fill="#ccdfff">
        <circle v-for="i in 84" :key="i" :cx="Math.abs(Math.sin(i*578)*43000)%430" :cy="Math.abs(Math.cos(i*492)*15000)%150"
          :r=".45+i%3*.38" :opacity=".4+i%4*.15"/>
        <path v-for="([x,y],i) in [[44,115],[153,88],[181,32],[275,19],[384,88],[316,139]]" :key="i"
          :transform="`translate(${x} ${y})`" d="M0-5 1-1 5 0 1 1 0 5-1 1-5 0-1-1Z"/>
      </g>
      <g transform="translate(86 56)rotate(-22)">
        <circle r="34" :fill="paint('planet')"/>
        <path d="M-30-14H30M-33-7H33M-28 19H28" stroke="#39145d" stroke-width="4" opacity=".17"/>
        <path d="M34-10C84-6 67 14 0 14S-84-6-34-10" stroke="#f3badc" stroke-width="6" fill="none"/>
        <path d="M34-14C100-6 75 19 0 19S-100-6-34-14" stroke="#dbbafc" stroke-width="1.4" fill="none"/>
      </g>
      <path fill="#674b89" d="M0 135L32 147 74 142 116 163 156 154 219 175 269 168 297 156 330 163 365 140 391 145 430 124V200H0Z"/>
      <path fill="#362963" d="M0 117L47 159 75 153 137 177 184 173 242 186 306 166 340 174 430 137V200H0Z"/>
      <path fill="#151735" d="M0 139L60 178 85 174 106 186 152 182 204 200H430V152L380 165 348 184 314 178 267 193 233 191 204 200H0Z"/>
      <path class="art-flow" d="M239 93Q350-12 397 106" stroke="#ffe8ad" stroke-width="2" fill="none" stroke-dasharray="5 6"/>
      <g fill="none" stroke="#ffdc79">
        <circle cx="338" cy="47" r="21" stroke-width="2.5" fill="#ffcb54" fill-opacity=".14"/>
        <circle class="art-pulse" cx="338" cy="47" r="29" opacity=".5"/>
        <path d="M338 21V30M338 64V73M312 47H321M355 47H364" stroke-width="3"/>
        <path d="M338 39 346 47 338 55 330 47Z" fill="#ffda69"/>
      </g>
      <g class="art-probe">
        <path :fill="paint('trail')" d="M48 109Q132 186 225 106L217 99Q147 171 48 109"/>
        <path d="M168 132 211 104 211 114Z" fill="#a4f7ff"/>
        <g transform="translate(229 96)rotate(-34)">
          <path d="M31 0-21 21-13 0-21-21Z" fill="#fff" stroke="#162654" stroke-width="4" stroke-linejoin="round"/>
          <path d="M31 0-21 21-13 0Z" fill="#6de1f4"/>
          <path d="M14 0-9 6-6 0-9-6Z" fill="#152b61"/>
        </g>
      </g>
    </g>

    <g v-else-if="demo === 'forest'">
      <defs>
        <radialGradient :id="id('haze')" cx=".64" cy=".74" r=".76">
          <stop stop-color="#ffab5e"/><stop offset=".44" stop-color="#b1443c"/>
          <stop offset=".75" stop-color="#4f2e3d"/><stop offset="1" stop-color="#162b36"/>
        </radialGradient>
        <linearGradient :id="id('fire')" x1=".5" y1="0" x2=".5" y2="1">
          <stop stop-color="#fe643d"/><stop offset=".58" stop-color="#ff9e31"/><stop offset="1" stop-color="#ffe873"/>
        </linearGradient>
        <g :id="id('pine')">
          <path d="M0-106-17-72-8-75-24-48-13-51-31-18H-4V0H4V-18H31L13-51 24-48 8-75 17-72Z"/>
          <path d="M0-106-17-72-8-75-24-48-13-51-31-18H0Z" fill="#def4ec" opacity=".08"/>
        </g>
        <path :id="id('flame')" d="M0 0C-48-1-54-42-36-70Q-35-48-23-44C-32-83 2-84-8-124Q24-102 13-63Q31-67 36-89C60-45 42-2 0 0Z"/>
      </defs>
      <path d="M0 0H430V200H0Z" :fill="paint('haze')"/>
      <path d="M0 71Q44 48 86 66T192 92L234 93 264 124 354 64 430 48V200H0Z" fill="#342d3d" opacity=".6"/>
      <g fill="#231f34" opacity=".68">
        <use v-for="i in 24" :key="i" :href="refId('pine')" :transform="`translate(${i*19-16} 157)scale(${.58+i%4*.1})`"/>
      </g>
      <g fill="#ff6b36">
        <use v-for="([x,y,s], i) in [[172,165,.47],[220,176,.77],[305,176,.7],[345,179,.45]]" :key="i"
          :href="refId('flame')" :transform="`translate(${x} ${y})scale(${s})`"/>
      </g>
      <path d="M0 136 60 148 124 145 194 166 342 151 430 142V200H0Z" fill="#122730"/>
      <g fill="#104148">
        <use v-for="([x,y,s],i) in [[4,170,1.05],[45,164,1.25],[93,160,.88],[127,184,1.23],[168,191,.92]]"
          :key="i" :href="refId('pine')" :transform="`translate(${x} ${y})scale(${s})`"/>
      </g>
      <g :fill="paint('fire')">
        <use :href="refId('flame')" transform="translate(212 182)scale(.65)"/>
        <use :href="refId('flame')" transform="translate(269 175)scale(1.05)"/>
        <use :href="refId('flame')" transform="translate(321 183)scale(.48)"/>
      </g>
      <path d="M267 178Q233 149 257 114Q257 133 269 137Q259 111 278 98Q271 116 288 132Q302 158 267 178Z" fill="#fff7ac"/>
      <g class="art-sparks" fill="#ffb154">
        <path v-for="([x,y,s],i) in [[144,59,.6],[175,62,.7],[182,89,.6],[194,32,.6],[228,71,1],[243,50,.5],
          [292,29,.9],[328,53,.6],[351,74,1],[315,80,1.2],[365,40,.55],[211,54,.6],[278,60,.43]]"
          :key="i" :transform="`translate(${x} ${y})scale(${s})`" d="M0 0Q-7-7 5-13Q1-10 3-5Z"/>
      </g>
      <g fill="#0a202b">
        <use v-for="([x,y,s], i) in [[0,209,1.19],[81,207,1.32],[152,208,.76],[358,198,1.21],[412,193,1.4]]"
          :key="i" :href="refId('pine')" :transform="`translate(${x} ${y})scale(${s})`"/>
      </g>
      <path d="M0 170Q53 186 106 175T206 178Q301 187 430 158V200H0Z" fill="#0a202b"/>
    </g>
  </svg>
</template>

<style scoped>
.demo-art { display: block; width: 100%; height: auto; aspect-ratio: 43 / 20; overflow: hidden; }
@media (prefers-reduced-motion: no-preference) {
  :where(a:hover, a:focus-visible) .art-flow { animation: dash 1.5s linear infinite; }
  :where(a:hover, a:focus-visible) .art-pulse { animation: pulse 1.2s ease-in-out infinite alternate; }
  .art-boundary { transform-origin: 50% 50%; }
  .art-pin, .art-sparks, .art-pixels, .art-probe, .art-scan, .art-boundary { transition: transform .6s ease; }
  :where(a:hover, a:focus-visible) .art-boundary { transform: rotate(5deg); }
  :where(a:hover, a:focus-visible) .art-pin { transform: translateY(-6px); }
  :where(a:hover, a:focus-visible) .art-pixels { transform: translate(-9px, -4px); }
  :where(a:hover, a:focus-visible) .art-probe { transform: translate(10px, -7px); }
  :where(a:hover, a:focus-visible) .art-scan { transform: translateY(55px); }
  :where(a:hover, a:focus-visible) .art-sparks { transform: translate(6px, -12px); }
}
@keyframes dash { to { stroke-dashoffset: -22; } }
@keyframes pulse { to { opacity: .95; } }
</style>
