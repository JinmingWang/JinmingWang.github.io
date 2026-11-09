interface Position {
    x: number;
    y: number;
}
interface Agent {
    pos: Position;
    trajectory: {
        state: Position;
        actionIdx: number;
        reward: number;
    }[];
    color: string;
}
import type { DemoOptions, DemoInstance } from '../types';
import { createScope } from './lifecycle';
// Reinforcement Learning Grid World Demo
export function createDemo(options: DemoOptions): DemoInstance {
    const scope = createScope(options);
    const { canvas, canvas_context: ctx, getCurrentLanguage, onLanguageChange } = scope;
    const grid_size = 10;
    const cell_size = 40;
    canvas.width = grid_size * cell_size;
    canvas.height = grid_size * cell_size;
    // Grid state
    const empty = 0;
    const wall = 1;
    const start = 2;
    const end = 3;
    const trap = 4;
    let grid = Array(grid_size).fill(null).map(() => Array(grid_size).fill(empty));
    let start_pos = { x: 1, y: 1 };
    let end_pos = { x: 8, y: 8 };
    // Multi-agent setup
    const num_agents = 3;
    const agent_colors = ['#dcdcaa', '#4ec9b0', '#c586c0']; // Yellow, Teal, Pink
    let agents: Agent[] = [];
    // Q-learning parameters
    const actions = [
        { dx: 0, dy: -1, name: 'up' },
        { dx: 0, dy: 1, name: 'down' },
        { dx: -1, dy: 0, name: 'left' },
        { dx: 1, dy: 0, name: 'right' }
    ];
    let q_table: Record<string, number[]> = {}; // Q[state][action] = value
    let visited_state_actions = new Set(); // Track explored state-action pairs
    let learning_rate = 0.4;
    let learning_rate_decay = 0.995;
    let min_learning_rate = 0.01;
    let discount_factor = 0.95;
    let epsilon = 0.3; // Epsilon-greedy exploration rate
    let epsilon_decay = 0.995;
    let min_epsilon = 0.01;
    const optimistic_init = 10; // Optimistic initialization value
    // Training state
    let is_training = false;
    let episode = 0;
    let total_steps = 0;
    let episode_rewards = [];
    let animation_speed = 50; // ms per step
    const n_steps = 2; // 2-step TD
    // Drawing mode
    let draw_mode = start;
    // Initialize agents
    function initializeAgents() {
        agents = [];
        for (let i = 0; i < num_agents; i++) {
            agents.push({
                pos: { ...start_pos },
                trajectory: [],
                color: agent_colors[i % agent_colors.length]
            });
        }
    }
    // Initialize grid with default start and end
    grid[start_pos.y][start_pos.x] = start;
    grid[end_pos.y][end_pos.x] = end;
    initializeAgents();
    // Get Q-value for state-action pair
    function getQ(state: Position, action_idx: number) {
        const key = `${state.x},${state.y}`;
        if (!q_table[key]) {
            q_table[key] = Array(actions.length).fill(optimistic_init);
        }
        return q_table[key][action_idx];
    }
    // Set Q-value for state-action pair
    function setQ(state: Position, action_idx: number, value: number) {
        const key = `${state.x},${state.y}`;
        if (!q_table[key]) {
            q_table[key] = Array(actions.length).fill(optimistic_init);
        }
        q_table[key][action_idx] = value;
    }
    // Get max Q-value for a state
    function getMaxQ(state: Position) {
        const key = `${state.x},${state.y}`;
        if (!q_table[key])
            return optimistic_init;
        return Math.max(...q_table[key]);
    }
    // Get best action for a state (greedy)
    function getBestAction(state: Position) {
        const key = `${state.x},${state.y}`;
        if (!q_table[key]) {
            q_table[key] = Array(actions.length).fill(optimistic_init);
        }
        const max_q = Math.max(...q_table[key]);
        const best_actions: number[] = [];
        q_table[key].forEach((q, idx) => {
            if (q === max_q)
                best_actions.push(idx);
        });
        return best_actions[Math.floor(Math.random() * best_actions.length)];
    }
    // Epsilon-greedy action selection with unexplored preference
    function selectAction(state: Position) {
        const key = `${state.x},${state.y}`;
        if (!q_table[key]) {
            q_table[key] = Array(actions.length).fill(optimistic_init);
        }
        // Check for unexplored actions from this state
        const unexplored_actions = [];
        for (let i = 0; i < actions.length; i++) {
            const state_action_key = `${key}-${i}`;
            if (!visited_state_actions.has(state_action_key)) {
                unexplored_actions.push(i);
            }
        }
        // Prioritize unexplored actions
        if (unexplored_actions.length > 0) {
            // Randomly select from unexplored actions
            return unexplored_actions[Math.floor(Math.random() * unexplored_actions.length)];
        }
        // All actions explored, use epsilon-greedy
        if (Math.random() < epsilon) {
            // Explore: random action
            return Math.floor(Math.random() * actions.length);
        }
        else {
            // Exploit: best action
            return getBestAction(state);
        }
    }
    // Check if position is valid
    function isValidPos(x: number, y: number) {
        return x >= 0 && x < grid_size && y >= 0 && y < grid_size && grid[y][x] !== wall;
    }
    // Get next state
    function getNextState(state: Position, action_idx: number) {
        const action = actions[action_idx];
        const new_x = state.x + action.dx;
        const new_y = state.y + action.dy;
        if (isValidPos(new_x, new_y)) {
            return { x: new_x, y: new_y };
        }
        return state; // Stay in place if hit wall or boundary
    }
    // Get reward for reaching a state
    function getReward(state: Position) {
        const cell = grid[state.y][state.x];
        if (cell === end)
            return 100;
        if (cell === trap)
            return -100;
        return -1; // Small penalty for each step
    }
    // Check if episode is done
    function isDone(state: Position) {
        const cell = grid[state.y][state.x];
        return cell === end || cell === trap;
    }
    // Run one episode
    function runEpisode() {
        let state = { ...start_pos };
        let steps = 0;
        let total_reward = 0;
        const max_steps = 200;
        while (!isDone(state) && steps < max_steps) {
            const action_idx = selectAction(state);
            const next_state = getNextState(state, action_idx);
            const reward = getReward(next_state);
            // Q-learning update
            const current_q = getQ(state, action_idx);
            const max_next_q = isDone(next_state) ? 0 : getMaxQ(next_state);
            const new_q = current_q + learning_rate * (reward + discount_factor * max_next_q - current_q);
            setQ(state, action_idx, new_q);
            state = next_state;
            total_reward += reward;
            steps++;
        }
        return { steps, totalReward: total_reward };
    }
    // Run one step with visualization (2-step TD) - Multi-agent version
    function runStepWithAnimation() {
        if (!is_training)
            return;
        // Move all agents in parallel
        for (let i = 0; i < agents.length; i++) {
            const agent = agents[i];
            if (isDone(agent.pos)) {
                // Episode done - process remaining trajectory
                processTrajectoryEnd(agent);
                // Start new episode for this agent
                episode++;
                agent.pos = { ...start_pos };
                agent.trajectory = [];
                epsilon = Math.max(min_epsilon, epsilon * epsilon_decay);
                learning_rate = Math.max(min_learning_rate, learning_rate * learning_rate_decay);
            }
            else {
                // Take action and observe
                const state = { ...agent.pos };
                const action_idx = selectAction(agent.pos);
                const next_state = getNextState(agent.pos, action_idx);
                const reward = getReward(next_state);
                // Mark this state-action pair as visited
                const state_key = `${state.x},${state.y}`;
                const state_action_key = `${state_key}-${action_idx}`;
                visited_state_actions.add(state_action_key);
                // Add to agent's trajectory
                agent.trajectory.push({ state, actionIdx: action_idx, reward });
                // 2-step TD update
                if (agent.trajectory.length >= n_steps) {
                    const t = agent.trajectory[0];
                    let g = 0;
                    // Calculate 2-step return: r_t + γr_{t+1} + γ²max Q(s_{t+2})
                    for (let j = 0; j < n_steps; j++) {
                        g += Math.pow(discount_factor, j) * agent.trajectory[j].reward;
                    }
                    // Add bootstrapped value from current state (2 steps ahead)
                    const bootstrap_value = isDone(next_state) ? 0 : getMaxQ(next_state);
                    g += Math.pow(discount_factor, n_steps) * bootstrap_value;
                    // Update Q-value (shared across all agents)
                    const current_q = getQ(t.state, t.actionIdx);
                    const new_q = current_q + learning_rate * (g - current_q);
                    setQ(t.state, t.actionIdx, new_q);
                    // Remove oldest entry
                    agent.trajectory.shift();
                }
                agent.pos = next_state;
                total_steps++;
            }
        }
        draw();
        updateStats();
        if (is_training) {
            scope.schedule(runStepWithAnimation, animation_speed);
        }
    }
    // Process remaining trajectory at episode end
    function processTrajectoryEnd(agent: Agent) {
        // Update remaining states in trajectory with actual returns
        while (agent.trajectory.length > 0) {
            const t = agent.trajectory[0];
            let g = 0;
            // Calculate return from this state to end
            for (let i = 0; i < agent.trajectory.length; i++) {
                g += Math.pow(discount_factor, i) * agent.trajectory[i].reward;
            }
            // Update Q-value
            const current_q = getQ(t.state, t.actionIdx);
            const new_q = current_q + learning_rate * (g - current_q);
            setQ(t.state, t.actionIdx, new_q);
            agent.trajectory.shift();
        }
    }
    // Check if Q-values have converged
    function hasConverged() {
        // Run a test episode to see if agent reaches goal efficiently
        let test_state = { ...start_pos };
        let steps = 0;
        const visited = new Set();
        while (!isDone(test_state) && steps < grid_size * grid_size) {
            const key = `${test_state.x},${test_state.y}`;
            if (visited.has(key)) {
                return false; // Looping, not converged
            }
            visited.add(key);
            const action_idx = getBestAction(test_state);
            test_state = getNextState(test_state, action_idx);
            steps++;
        }
        return grid[test_state.y][test_state.x] === end;
    }
    // Start training
    function startTraining() {
        if (is_training)
            return;
        is_training = true;
        runStepWithAnimation();
        updateButtonStates();
    }
    // Stop training
    function stopTraining() {
        is_training = false;
        scope.clearTimers();
        updateButtonStates();
    }
    // Reset everything
    function reset() {
        stopTraining();
        q_table = {};
        visited_state_actions = new Set();
        episode = 0;
        total_steps = 0;
        episode_rewards = [];
        epsilon = 0.3;
        learning_rate = 0.4;
        initializeAgents();
        draw();
        updateStats();
    }
    // Clear grid
    function clearGrid() {
        stopTraining();
        grid = Array(grid_size).fill(null).map(() => Array(grid_size).fill(empty));
        start_pos = { x: 1, y: 1 };
        end_pos = { x: 8, y: 8 };
        grid[start_pos.y][start_pos.x] = start;
        grid[end_pos.y][end_pos.x] = end;
        reset();
    }
    // Draw grid
    function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        // Draw cells with Q-value coloring
        for (let y = 0; y < grid_size; y++) {
            for (let x = 0; x < grid_size; x++) {
                const cell = grid[y][x];
                // Background color based on Q-value
                const q_value = getMaxQ({ x, y });
                if (cell === wall) {
                    ctx.fillStyle = '#000000';
                }
                else if (cell === start) {
                    ctx.fillStyle = '#ffffff'; // Pure white
                }
                else if (cell === end) {
                    ctx.fillStyle = '#ffffcc'; // Light yellow
                }
                else if (cell === trap) {
                    ctx.fillStyle = '#8B0000'; // Dark red - distinct from orange Q-values
                }
                else {
                    // Value-based color mapping
                    // Negative (-10 to 0): orange to yellow
                    // Zero (0): green
                    // Positive (0 to 100): cyan → blue → purple
                    if (q_value < 0) {
                        // Negative: orange to yellow
                        // Map from -10 to 0 → orange to yellow
                        const intensity = Math.max(0, Math.min(1, (q_value + 10) / 10));
                        const r = Math.floor(255); // Full red
                        const g = Math.floor(140 + intensity * 115); // 140-255 (orange to yellow)
                        const b = Math.floor(0 + intensity * 100); // 0-100 (add slight blue in yellow)
                        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
                    }
                    else if (q_value > 0) {
                        // Positive: cyan → blue → purple
                        // Split into two ranges: 0-50 (cyan to blue), 50-100 (blue to purple)
                        if (q_value <= 50) {
                            // 0-50: cyan to blue
                            const intensity = q_value / 50;
                            const r = Math.floor(0 + intensity * 50); // 0-50
                            const g = Math.floor(255 - intensity * 100); // 255-155
                            const b = 255; // Full blue
                            ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
                        }
                        else {
                            // 50-100: blue to purple
                            const intensity = (q_value - 50) / 50;
                            const r = Math.floor(50 + intensity * 130); // 50-180
                            const g = Math.floor(155 - intensity * 105); // 155-50
                            const b = 255; // Full blue
                            ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
                        }
                    }
                    else {
                        // Zero: green
                        ctx.fillStyle = '#00ff00';
                    }
                }
                ctx.fillRect(x * cell_size, y * cell_size, cell_size, cell_size);
                // Draw letters and symbols for special cells
                if (cell === start) {
                    ctx.fillStyle = '#000000';
                    ctx.font = 'bold 20px Consolas';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('S', x * cell_size + cell_size / 2, y * cell_size + cell_size / 2);
                }
                else if (cell === end) {
                    ctx.fillStyle = '#000000';
                    ctx.font = 'bold 20px Consolas';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('T', x * cell_size + cell_size / 2, y * cell_size + cell_size / 2);
                }
                else if (cell === trap) {
                    // Draw large X on trap cells
                    ctx.strokeStyle = '#FFD700'; // Gold color for high contrast
                    ctx.lineWidth = 3;
                    const offset = cell_size * 0.25;
                    ctx.beginPath();
                    ctx.moveTo(x * cell_size + offset, y * cell_size + offset);
                    ctx.lineTo((x + 1) * cell_size - offset, (y + 1) * cell_size - offset);
                    ctx.moveTo((x + 1) * cell_size - offset, y * cell_size + offset);
                    ctx.lineTo(x * cell_size + offset, (y + 1) * cell_size - offset);
                    ctx.stroke();
                }
                else if (cell === empty && q_value !== 0) {
                    // Draw Q-value text in black
                    ctx.fillStyle = '#000000';
                    ctx.font = '10px Consolas';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(q_value.toFixed(1), x * cell_size + cell_size / 2, y * cell_size + cell_size / 2);
                }
                // Draw grid lines
                ctx.strokeStyle = '#1e1e1e';
                ctx.lineWidth = 1;
                ctx.strokeRect(x * cell_size, y * cell_size, cell_size, cell_size);
            }
        }
        // Draw all agents
        agents.forEach((agent, idx) => {
            ctx.fillStyle = agent.color;
            ctx.beginPath();
            ctx.arc(agent.pos.x * cell_size + cell_size / 2, agent.pos.y * cell_size + cell_size / 2, cell_size / 3, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.stroke();
            // Draw agent number
            ctx.fillStyle = '#000000';
            ctx.font = 'bold 12px Consolas';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText((idx + 1).toString(), agent.pos.x * cell_size + cell_size / 2, agent.pos.y * cell_size + cell_size / 2);
        });
    }
    // Update statistics display
    function updateStats() {
        const stats_div = scope.getElement('rl-stats');
        if (!stats_div)
            return;
        const lang = getCurrentLanguage();
        const episode_text = lang === 'zh' ? '回合' : 'Episodes';
        const steps_text = lang === 'zh' ? '步数' : 'Steps';
        const epsilon_text = lang === 'zh' ? '探索率' : 'Epsilon';
        const learning_rate_text = lang === 'zh' ? '学习率' : 'Learn Rate';
        const explored_text = lang === 'zh' ? '已探索' : 'Explored';
        const agents_text = lang === 'zh' ? '智能体' : 'Agents';
        const explored_count = visited_state_actions.size;
        stats_div.innerHTML = `
            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; font-family: Consolas, monospace;">
                <div><strong>${agents_text}:</strong> ${num_agents}</div>
                <div><strong>${episode_text}:</strong> ${episode}</div>
                <div><strong>${steps_text}:</strong> ${total_steps}</div>
                <div><strong>${epsilon_text}:</strong> ${(epsilon * 100).toFixed(1)}%</div>
                <div><strong>${learning_rate_text}:</strong> ${learning_rate.toFixed(3)}</div>
                <div><strong>${explored_text}:</strong> ${explored_count}</div>
            </div>
        `;
    }
    // Update button states
    function updateButtonStates() {
        if (start_button && stop_button) {
            start_button.disabled = is_training;
            stop_button.disabled = !is_training;
            start_button.style.opacity = is_training ? '0.5' : '1';
            stop_button.style.opacity = !is_training ? '0.5' : '1';
            start_button.style.cursor = is_training ? 'not-allowed' : 'pointer';
            stop_button.style.cursor = !is_training ? 'not-allowed' : 'pointer';
        }
    }
    // Mouse interaction for drawing
    let is_drawing = false;
    function handleCanvasClick(e: MouseEvent) {
        if (is_training)
            return;
        const rect = canvas.getBoundingClientRect();
        const x = Math.floor((e.clientX - rect.left) * canvas.width / rect.width / cell_size);
        const y = Math.floor((e.clientY - rect.top) * canvas.height / rect.height / cell_size);
        if (x < 0 || x >= grid_size || y < 0 || y >= grid_size)
            return;
        // Clear old start/end if placing new one
        if (draw_mode === start) {
            grid[start_pos.y][start_pos.x] = empty;
            start_pos = { x, y };
            // Reset all agents to new start position
            agents.forEach(agent => {
                agent.pos = { ...start_pos };
            });
        }
        else if (draw_mode === end) {
            grid[end_pos.y][end_pos.x] = empty;
            end_pos = { x, y };
        }
        grid[y][x] = draw_mode;
        draw();
    }
    scope.listen(canvas, 'mousedown', (e) => {
        is_drawing = true;
        handleCanvasClick(e);
    });
    scope.listen(canvas, 'mousemove', (e) => {
        if (is_drawing && (draw_mode === wall || draw_mode === trap || draw_mode === empty)) {
            handleCanvasClick(e);
        }
    });
    scope.listen(canvas, 'mouseup', () => {
        is_drawing = false;
    });
    scope.listen(canvas, 'mouseleave', () => {
        is_drawing = false;
    });
    // Create controls
    const container = options.container;
    // Check if controls already exist
    let controls_container = scope.getElement('rl-controls-container');
    let stats_div: HTMLDivElement | null;
    let tool_buttons: {
        button: HTMLButtonElement;
        tool: {
            mode: number;
            label: string;
            labelZh: string;
            color: string;
        };
    }[] = [];
    let start_button: HTMLButtonElement, stop_button: HTMLButtonElement, reset_button: HTMLButtonElement, clear_button: HTMLButtonElement;
    if (!controls_container) {
        controls_container = document.createElement('div');
        controls_container.id = 'rl-controls-container';
        controls_container.style.marginTop = '15px';
        // Stats display
        stats_div = document.createElement('div');
        stats_div.id = 'rl-stats';
        stats_div.style.padding = '15px';
        stats_div.style.backgroundColor = '#2d2d30';
        stats_div.style.borderRadius = '5px';
        stats_div.style.marginBottom = '15px';
        stats_div.style.color = '#d4d4d4';
        controls_container.appendChild(stats_div);
        // Tool selection
        const tool_container = document.createElement('div');
        tool_container.style.marginBottom = '15px';
        const lang = getCurrentLanguage();
        const tool_label = document.createElement('div');
        tool_label.style.marginBottom = '8px';
        tool_label.style.color = '#d4d4d4';
        tool_label.style.fontFamily = 'Consolas, monospace';
        tool_label.setAttribute('data-en', 'Draw Tool:');
        tool_label.setAttribute('data-zh', '绘制工具：');
        tool_label.textContent = lang === 'zh' ? '绘制工具：' : 'Draw Tool:';
        tool_container.appendChild(tool_label);
        const tool_button_container = document.createElement('div');
        tool_button_container.style.display = 'flex';
        tool_button_container.style.gap = '8px';
        tool_button_container.style.flexWrap = 'wrap';
        const tools = [
            { mode: start, label: 'Start', labelZh: '起点', color: '#4ec9b0' },
            { mode: end, label: 'End', labelZh: '终点', color: '#569cd6' },
            { mode: trap, label: 'Trap', labelZh: '陷阱', color: '#f48771' },
            { mode: wall, label: 'Wall', labelZh: '墙壁', color: '#3c3c3c' },
            { mode: empty, label: 'Erase', labelZh: '擦除', color: '#1e1e1e' }
        ];
        tool_buttons = [];
        tools.forEach(tool => {
            const btn = document.createElement('button');
            btn.setAttribute('data-en', tool.label);
            btn.setAttribute('data-zh', tool.labelZh);
            btn.textContent = lang === 'zh' ? tool.labelZh : tool.label;
            btn.style.padding = '8px 16px';
            btn.style.fontSize = '14px';
            btn.style.backgroundColor = tool.mode === draw_mode ? tool.color : '#2d2d30';
            btn.style.color = '#ffffff';
            btn.style.border = `2px solid ${tool.color}`;
            btn.style.borderRadius = '5px';
            btn.style.cursor = 'pointer';
            btn.style.fontFamily = 'Consolas, monospace';
            btn.style.transition = 'all 0.2s';
            scope.listen(btn, 'click', () => {
                draw_mode = tool.mode;
                tool_buttons.forEach((b, idx) => {
                    b.button.style.backgroundColor = tools[idx].mode === draw_mode ? tools[idx].color : '#2d2d30';
                });
            });
            tool_button_container.appendChild(btn);
            tool_buttons.push({ button: btn, tool });
        });
        tool_container.appendChild(tool_button_container);
        controls_container.appendChild(tool_container);
        // Action buttons
        const button_container = document.createElement('div');
        button_container.style.display = 'flex';
        button_container.style.gap = '10px';
        button_container.style.justifyContent = 'center';
        button_container.style.flexWrap = 'wrap';
        // Start button
        start_button = document.createElement('button');
        start_button.setAttribute('data-en', 'Start Training');
        start_button.setAttribute('data-zh', '开始训练');
        start_button.textContent = lang === 'zh' ? '开始训练' : 'Start Training';
        start_button.style.padding = '10px 20px';
        start_button.style.fontSize = '16px';
        start_button.style.backgroundColor = '#4ec9b0';
        start_button.style.color = '#ffffff';
        start_button.style.border = 'none';
        start_button.style.borderRadius = '5px';
        start_button.style.cursor = 'pointer';
        start_button.style.fontFamily = 'Consolas, monospace';
        scope.listen(start_button, 'click', startTraining);
        // Stop button
        stop_button = document.createElement('button');
        stop_button.setAttribute('data-en', 'Stop');
        stop_button.setAttribute('data-zh', '停止');
        stop_button.textContent = lang === 'zh' ? '停止' : 'Stop';
        stop_button.style.padding = '10px 20px';
        stop_button.style.fontSize = '16px';
        stop_button.style.backgroundColor = '#f48771';
        stop_button.style.color = '#ffffff';
        stop_button.style.border = 'none';
        stop_button.style.borderRadius = '5px';
        stop_button.style.cursor = 'pointer';
        stop_button.style.fontFamily = 'Consolas, monospace';
        stop_button.disabled = true;
        stop_button.style.opacity = '0.5';
        scope.listen(stop_button, 'click', stopTraining);
        // Reset button
        reset_button = document.createElement('button');
        reset_button.setAttribute('data-en', 'Reset');
        reset_button.setAttribute('data-zh', '重置');
        reset_button.textContent = lang === 'zh' ? '重置' : 'Reset';
        reset_button.style.padding = '10px 20px';
        reset_button.style.fontSize = '16px';
        reset_button.style.backgroundColor = '#858585';
        reset_button.style.color = '#ffffff';
        reset_button.style.border = 'none';
        reset_button.style.borderRadius = '5px';
        reset_button.style.cursor = 'pointer';
        reset_button.style.fontFamily = 'Consolas, monospace';
        scope.listen(reset_button, 'click', reset);
        // Clear button
        clear_button = document.createElement('button');
        clear_button.setAttribute('data-en', 'Clear Grid');
        clear_button.setAttribute('data-zh', '清空网格');
        clear_button.textContent = lang === 'zh' ? '清空网格' : 'Clear Grid';
        clear_button.style.padding = '10px 20px';
        clear_button.style.fontSize = '16px';
        clear_button.style.backgroundColor = '#858585';
        clear_button.style.color = '#ffffff';
        clear_button.style.border = 'none';
        clear_button.style.borderRadius = '5px';
        clear_button.style.cursor = 'pointer';
        clear_button.style.fontFamily = 'Consolas, monospace';
        scope.listen(clear_button, 'click', clearGrid);
        button_container.appendChild(start_button);
        button_container.appendChild(stop_button);
        button_container.appendChild(reset_button);
        button_container.appendChild(clear_button);
        controls_container.appendChild(button_container);
        container.appendChild(controls_container);
    }
    else {
        // Get references to existing elements
        stats_div = scope.getElement('rl-stats');
        const buttons = controls_container.querySelectorAll('button');
        // Tool buttons are the first 5, action buttons are the last 4
        start_button = buttons[5];
        stop_button = buttons[6];
        reset_button = buttons[7];
        clear_button = buttons[8];
    }
    onLanguageChange((new_lang) => {
        // Update all buttons
        controls_container.querySelectorAll('[data-en][data-zh]').forEach(elem => {
            elem.textContent = new_lang === 'zh' ? elem.getAttribute('data-zh') : elem.getAttribute('data-en');
        });
        updateStats();
    });
    // Initial draw
    draw();
    updateStats();
    return scope.instance;
}
