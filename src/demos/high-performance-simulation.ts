import type { DemoOptions, Language } from '../types';
import { createScope } from './lifecycle';
import recording from './forest-fire-recording.json';
import './forest-fire.css';

// Tree artwork and recorded ignition steps come from Forest_Fire_Playing.html.
function drawTree(context: CanvasRenderingContext2D, state_id: number, tree_id: number) {
    if (state_id === 0) {
        context.fillStyle = '#34624525';
        context.beginPath();
        context.ellipse(1,5,5.5,2.1,0,0,Math.PI*2);
        context.fill();
        context.fillStyle = '#76543b';
        context.fillRect(-1,0,2,6);
        context.lineJoin = 'round';
        context.lineWidth = .6;
        context.strokeStyle = '#174d38';
        context.beginPath();
        context.moveTo(0,-9);
        context.lineTo(-3.8,-2.4);
        context.lineTo(-2,-2.4);
        context.lineTo(-5.6,3);
        context.lineTo(5.6,3);
        context.lineTo(2,-2.4);
        context.lineTo(3.8,-2.4);
        context.closePath();
        context.fillStyle = tree_id % 3 === 0 ? '#39895a' : '#28744d';
        context.fill();
        context.stroke();
        context.beginPath();
        context.moveTo(0,-8);
        context.lineTo(-3,-2.7);
        context.lineTo(0,-2.7);
        context.lineTo(-4.4,2.3);
        context.lineTo(0,2.3);
        context.closePath();
        context.fillStyle='#69a974';
        context.fill();
    } else if (state_id === 1) {
        const glow = context.createRadialGradient(0,-1,1,0,-1,12);
        glow.addColorStop(0,'#ffad3070'); glow.addColorStop(1,'#ffad3000');
        context.fillStyle=glow;
        context.fillRect(-12,-13,24,24);
        context.beginPath();
        context.moveTo(0,6);
        context.bezierCurveTo(-8,5,-8,-2,-3,-7);
        context.quadraticCurveTo(-4,-1,-1,-4);
        context.quadraticCurveTo(3,-8,1,-13);
        context.bezierCurveTo(7,-8,3,-5,6,-5);
        context.bezierCurveTo(12,2,7,7,0,6);
        context.closePath();
        context.fillStyle='#ed5123';
        context.strokeStyle='#b9361b';
        context.lineWidth=.7;
        context.fill();
        context.stroke();
        context.beginPath();
        context.moveTo(0,5);
        context.bezierCurveTo(-4,3,-3,-1,0,-5);
        context.quadraticCurveTo(0,0,3,-2);
        context.bezierCurveTo(6,3,4,5,0,5);
        context.fillStyle='#ffe18b';
        context.fill();
        context.beginPath();
        context.ellipse(1,3,1.5,2.2,0,0,Math.PI*2);
        context.fillStyle='#fff6c8';
        context.fill();
    } else {
        context.beginPath();
        context.ellipse(0,5,5,2.3,0,0,Math.PI*2);
        context.fillStyle='#7b65562b';
        context.fill();
        context.strokeStyle='#66544b';
        context.lineWidth=1.8;
        context.lineCap='round';
        context.beginPath();
        context.moveTo(0,5);
        context.lineTo(0,-6);
        context.moveTo(0,-1);
        context.lineTo(-3.5,-4);
        context.moveTo(0,1);
        context.lineTo(3.4,-2.5);
        context.stroke();
        context.strokeStyle='#aa9887';
        context.lineWidth=.7;
        context.beginPath();
        context.moveTo(.7,4);
        context.lineTo(.7,-5);
        context.stroke();
    }
}

const labels = {
    en: {
        title: 'Forest fire replay', terrain: 'Forest fire map', west: 'West · ignition side', east: 'East',
        states: ['Unburnt', 'Burning', 'Burnt'], phases: ['Ignition', 'Fire spreading', 'Fire extinguished'],
        step: 'Time step', play: 'Play', pause: 'Pause', restart: 'Restart', speed: '4× playback'
    },
    zh: {
        title: '森林火灾回放', terrain: '森林火灾分布图', west: '西侧 · 起火点', east: '东侧',
        states: ['未燃', '燃烧中', '已烧尽'], phases: ['起火', '火势蔓延', '火已熄灭'],
        step: '时间步', play: '播放', pause: '暂停', restart: '重新开始', speed: '4 倍速回放'
    }
};

// Render each symbol once and reuse it for all 1,250 trees and the legend.
function makeSymbol(state_id: number, tree_id = 0) {
    const symbol = document.createElement('canvas');
    symbol.width = 96;
    symbol.height = 112;
    const context = symbol.getContext('2d')!;
    context.translate(48, 67);
    context.scale(3.1, 3.1);
    drawTree(context, state_id, tree_id);
    return symbol;
}

export function createDemo(options: DemoOptions) {
    const scope = createScope(options);
    const { canvas, canvas_context: context } = scope;
    const symbols = [makeSymbol(0), makeSymbol(1), makeSymbol(2), makeSymbol(0, 1)];
    const background = document.createElement('canvas');
    canvas.width = canvas.height = background.width = background.height = 1200;
    const ground = background.getContext('2d')!;
    ground.scale(2, 2);
    ground.fillStyle = '#eef1e2';
    ground.fillRect(0, 0, 600, 600);
    for (let i = 0; i < 80; i++) {
        ground.fillStyle = i % 2 ? '#d5debd40' : '#ffffff35';
        ground.beginPath();
        ground.ellipse(i * 173 % 600, i * 293 % 600, 20 + i % 15, 10 + i % 11, i, 0, Math.PI * 2);
        ground.fill();
    }

    const replay = document.createElement('section');
    replay.className = 'forest-replay';
    replay.setAttribute('aria-labelledby', 'forest-title');
    replay.innerHTML = `
        <header><h3 id="forest-title"></h3><span class="forest-speed"></span></header>
        <div class="forest-layout">
            <div class="forest-map"></div>
            <div class="forest-panel">
                <dl class="forest-states"></dl>
                <div class="forest-actions"><button type="button" class="forest-play"></button><button type="button" class="forest-restart"></button></div>
                <label for="forest-step"><span class="forest-step-label"></span> <output for="forest-step"></output> / ${recording.steps}</label>
                <input id="forest-step" type="range" min="0" max="${recording.steps}" value="0">
                <p class="forest-phase"></p>
            </div>
        </div>`;
    options.container.append(replay);
    replay.querySelector('.forest-map')!.append(canvas);
    const legend = replay.querySelector('dl')!;
    const rows = symbols.slice(0, 3).map(symbol => {
        const row = document.createElement('div');
        const icon = new Image(30, 35);
        icon.src = symbol.toDataURL();
        icon.alt = '';
        const term = document.createElement('dt');
        const name = document.createElement('span');
        const count = document.createElement('dd');
        term.append(icon, name);
        row.append(term, count);
        legend.append(row);
        return { name, count };
    });
    const slider = replay.querySelector('input')!;
    const output = replay.querySelector('output')!;
    const play = replay.querySelector<HTMLButtonElement>('.forest-play')!;
    const restart = replay.querySelector<HTMLButtonElement>('.forest-restart')!;
    let playing = false;
    let language = options.language;

    function drawFrame() {
        const step = slider.valueAsNumber;
        const text = labels[language];
        const counts = [0, 0, 0];
        context.setTransform(1, 0, 0, 1, 0, 0);
        context.drawImage(background, 0, 0);
        context.scale(2, 2);
        // Draw trunks first and flames last so the active fire front remains visible.
        for (const layer of [2, 0, 1]) {
            recording.trees.forEach(([x, y, ignition], index) => {
                const state = ignition < 0 || step < ignition ? 0 : step - ignition < recording.burn_duration ? 1 : 2;
                if (state !== layer) return;
                counts[state]++;
                const symbol = symbols[state === 0 && index % 3 !== 0 ? 3 : state];
                const scale = 0.68 / 3.1;
                context.drawImage(symbol, 20 + x / recording.area_size * 560 - 48 * scale,
                    575 - y / recording.area_size * 550 - 67 * scale, symbol.width * scale, symbol.height * scale);
            });
        }
        context.fillStyle = '#475d46';
        context.font = '600 12px system-ui';
        context.textAlign = 'left';
        context.fillText(text.west, 18, 15);
        context.textAlign = 'right';
        context.fillText(text.east, 582, 15);
        rows.forEach((row, index) => { row.count.textContent = counts[index].toLocaleString(language); });
        output.value = slider.value;
        replay.querySelector('.forest-phase')!.textContent = text.phases[step === 0 ? 0 : counts[1] ? 1 : 2];
        slider.setAttribute('aria-valuetext', [text.step + ' ' + step, ...text.states.map((name, i) => name + ' ' + counts[i])].join(', '));
    }

    function updatePlayback() {
        play.textContent = playing ? labels[language].pause : labels[language].play;
        play.setAttribute('aria-pressed', String(playing));
    }
    function stop() {
        scope.clearTimers();
        playing = false;
        updatePlayback();
    }
    function advance() {
        slider.stepUp();
        drawFrame();
        if (slider.valueAsNumber === recording.steps) stop();
        else scope.schedule(advance, 350 / 4);
    }
    function translate(next_language: Language) {
        language = next_language;
        const text = labels[language];
        replay.querySelector('h3')!.textContent = text.title;
        replay.querySelector('.forest-speed')!.textContent = text.speed;
        replay.querySelector('.forest-step-label')!.textContent = text.step;
        canvas.setAttribute('aria-label', text.terrain);
        restart.textContent = text.restart;
        rows.forEach((row, index) => { row.name.textContent = text.states[index]; });
        updatePlayback();
        drawFrame();
    }
    scope.listen(play, 'click', () => {
        if (playing) { stop(); return; }
        if (slider.valueAsNumber === recording.steps) { slider.value = '0'; drawFrame(); }
        playing = true;
        updatePlayback();
        scope.schedule(advance, 350 / 4);
    });
    scope.listen(restart, 'click', () => { stop(); slider.value = '0'; drawFrame(); });
    scope.listen(slider, 'input', () => { stop(); drawFrame(); });
    function pauseWhenHidden() { if (document.hidden) stop(); }
    document.addEventListener('visibilitychange', pauseWhenHidden);
    window.addEventListener('beforeprint', stop);
    scope.onLanguageChange(translate);
    translate(language);
    return {
        updateLanguage: scope.instance.updateLanguage,
        dispose() {
            document.removeEventListener('visibilitychange', pauseWhenHidden);
            window.removeEventListener('beforeprint', stop);
            scope.instance.dispose();
        }
    };
}
