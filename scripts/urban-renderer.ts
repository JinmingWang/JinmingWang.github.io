type Mode = 'trajectories' | 'walks' | 'graph';
type Point = [
    number,
    number
];
interface BatchData {
    trajs: Point[][][];
    walks: Point[][][][];
    graphs: Point[][][];
    N_edges_per_graph: number[];
}

function renderSample(canvas: HTMLCanvasElement, batch_data: BatchData, current_sample_index: number, current_mode: Mode) {
    const ctx = canvas.getContext('2d')!;
    const width = canvas.width = 350;
    const height = canvas.height = 350;
    const padding = 20;
    ctx.fillStyle = '#1e1e1e';
    ctx.fillRect(0, 0, width, height);
    // Calculate bounding box for current sample data
    function getBounds(data: unknown) {
        let min_lat = Infinity, max_lat = -Infinity;
        let min_lon = Infinity, max_lon = -Infinity;
        // Flatten the data structure to find min/max
        function processPoint(point: number[]) {
            if (point && point.length >= 2) {
                const lat = point[0];
                const lon = point[1];
                if (lat !== 0 || lon !== 0) { // Skip padding zeros
                    min_lat = Math.min(min_lat, lat);
                    max_lat = Math.max(max_lat, lat);
                    min_lon = Math.min(min_lon, lon);
                    max_lon = Math.max(max_lon, lon);
                }
            }
        }
        function traverse(obj: unknown) {
            if (Array.isArray(obj)) {
                if (obj.length === 2 && typeof obj[0] === 'number' && typeof obj[1] === 'number') {
                    processPoint(obj);
                }
                else {
                    obj.forEach(item => traverse(item));
                }
            }
        }
        traverse(data);
        // Add small padding to bounds
        const lat_padding = (max_lat - min_lat) * 0.05;
        const lon_padding = (max_lon - min_lon) * 0.05;
        return {
            minLat: min_lat - lat_padding,
            maxLat: max_lat + lat_padding,
            minLon: min_lon - lon_padding,
            maxLon: max_lon + lon_padding
        };
    }
    // Convert GPS coordinates to canvas coordinates
    function gpsToCanvas(lat: number, lon: number, bounds: ReturnType<typeof getBounds>) {
        const x = padding + ((lon - bounds.minLon) / (bounds.maxLon - bounds.minLon)) * (width - 2 * padding);
        const y = height - padding - ((lat - bounds.minLat) / (bounds.maxLat - bounds.minLat)) * (height - 2 * padding);
        return { x, y };
    }
    // Draw trajectories
    function drawTrajectories() {
        if (!batch_data)
            return;
        const trajs = batch_data.trajs[current_sample_index];
        const bounds = getBounds(trajs);
        // Draw each trajectory with different color
        trajs.forEach((traj, idx) => {
            // Generate color based on trajectory index
            const hue = (idx / trajs.length) * 360;
            ctx.strokeStyle = `hsl(${hue}, 70%, 60%)`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            let started = false;
            traj.forEach(point => {
                if (point[0] !== 0 || point[1] !== 0) { // Skip padding
                    const { x, y } = gpsToCanvas(point[0], point[1], bounds);
                    if (!started) {
                        ctx.moveTo(x, y);
                        started = true;
                    }
                    else {
                        ctx.lineTo(x, y);
                    }
                }
            });
            ctx.stroke();
            // Draw start point
            if (traj.length > 0 && (traj[0][0] !== 0 || traj[0][1] !== 0)) {
                const start = gpsToCanvas(traj[0][0], traj[0][1], bounds);
                ctx.fillStyle = '#4ec9b0';
                ctx.beginPath();
                ctx.arc(start.x, start.y, 3, 0, Math.PI * 2);
                ctx.fill();
            }
        });
    }
    // Draw walks
    function drawWalks() {
        if (!batch_data)
            return;
        const walks = batch_data.walks[current_sample_index];
        const bounds = getBounds(walks);
        // Draw each walk with different color
        walks.forEach((walk, idx) => {
            const hue = (idx / walks.length) * 360;
            ctx.strokeStyle = `hsl(${hue}, 70%, 60%)`;
            ctx.lineWidth = 2;
            walk.forEach(edge => {
                ctx.beginPath();
                let started = false;
                edge.forEach(point => {
                    if (point[0] !== 0 || point[1] !== 0) { // Skip padding
                        const { x, y } = gpsToCanvas(point[0], point[1], bounds);
                        if (!started) {
                            ctx.moveTo(x, y);
                            started = true;
                        }
                        else {
                            ctx.lineTo(x, y);
                        }
                    }
                });
                ctx.stroke();
            });
        });
    }
    // Draw graph
    function drawGraph() {
        if (!batch_data)
            return;
        const graph = batch_data.graphs[current_sample_index];
        const num_edges = batch_data.N_edges_per_graph[current_sample_index];
        const bounds = getBounds(graph.slice(0, num_edges));
        // Draw each edge
        ctx.strokeStyle = '#4ec9b0';
        ctx.lineWidth = 2;
        for (let i = 0; i < num_edges; i++) {
            const edge = graph[i];
            ctx.beginPath();
            let started = false;
            edge.forEach(point => {
                if (point[0] !== 0 || point[1] !== 0) { // Skip padding
                    const { x, y } = gpsToCanvas(point[0], point[1], bounds);
                    if (!started) {
                        ctx.moveTo(x, y);
                        started = true;
                    }
                    else {
                        ctx.lineTo(x, y);
                    }
                }
            });
            ctx.stroke();
        }
        // Draw nodes (endpoints)
        ctx.fillStyle = '#569cd6';
        for (let i = 0; i < num_edges; i++) {
            const edge = graph[i];
            // Draw first and last point of each edge
            const first = edge.find(p => p[0] !== 0 || p[1] !== 0);
            const last = edge.slice().reverse().find(p => p[0] !== 0 || p[1] !== 0);
            if (first) {
                const pos = gpsToCanvas(first[0], first[1], bounds);
                ctx.beginPath();
                ctx.arc(pos.x, pos.y, 3, 0, Math.PI * 2);
                ctx.fill();
            }
            if (last && first && (last[0] !== first[0] || last[1] !== first[1])) {
                const pos = gpsToCanvas(last[0], last[1], bounds);
                ctx.beginPath();
                ctx.arc(pos.x, pos.y, 3, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    if (current_mode === 'trajectories') drawTrajectories();
    else if (current_mode === 'walks') drawWalks();
    else drawGraph();
}
