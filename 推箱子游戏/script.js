/* =========================================================
 * 音效系统（Web Audio API 程序化合成 —— 不依赖外部音频资源）
 * 触发事件：move / push / goal / wall / undo / click / hint / win / levelup
 * 所有音色软萌（chime / pop），与马卡龙卡通风格对齐
 * ========================================================= */
const SFX = (() => {
    let ctx = null;
    let masterGain = null;
    let muted = localStorage.getItem('sokoban_muted') === '1';
    const lastPlay = {};            // 事件冷却表（防止高频事件叠音失真）

    function ensureCtx() {
        if (!ctx) {
            try {
                ctx = new (window.AudioContext || window.webkitAudioContext)();
            } catch (e) { return; }
            masterGain = ctx.createGain();
            masterGain.gain.value = muted ? 0 : 0.35;
            masterGain.connect(ctx.destination);
        }
        if (ctx && ctx.state === 'suspended') ctx.resume();
    }

    function play(type) {
        ensureCtx();
        if (!ctx || muted) return;
        // 节流：高频事件（move）70ms，其他 150ms
        const cool = type === 'move' || type === 'push' ? 70 : 150;
        const now = performance.now();
        if (lastPlay[type] && now - lastPlay[type] < cool) return;
        lastPlay[type] = now;

        const t = ctx.currentTime;

        function tone(freq, durMs, opts = {}) {
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.connect(g); g.connect(masterGain);
            o.type = opts.type || 'triangle';
            if (opts.sweep) {
                o.frequency.setValueAtTime(freq, t);
                o.frequency.exponentialRampToValueAtTime(opts.sweep, t + durMs / 1000);
            } else {
                o.frequency.setValueAtTime(freq, t);
            }
            g.gain.setValueAtTime(0, t);
            g.gain.linearRampToValueAtTime(opts.peak || 0.5, t + 0.008);
            g.gain.exponentialRampToValueAtTime(0.001, t + durMs / 1000);
            o.start(t);
            o.stop(t + durMs / 1000 + 0.03);
        }

        function arp(notes, stepMs, opts = {}) {
            notes.forEach((f, i) => {
                const o = ctx.createOscillator();
                const g = ctx.createGain();
                o.connect(g); g.connect(masterGain);
                o.type = opts.type || 'triangle';
                const tt = t + (stepMs * i) / 1000;
                o.frequency.setValueAtTime(f, tt);
                g.gain.setValueAtTime(0, tt);
                g.gain.linearRampToValueAtTime(opts.peak || 0.45, tt + 0.008);
                g.gain.exponentialRampToValueAtTime(0.001, tt + stepMs / 1000);
                o.start(tt);
                o.stop(tt + stepMs / 1000 + 0.03);
            });
        }

        switch (type) {
            case 'move':    tone(440, 100, { type: 'square', sweep: 220, peak: 0.45 }); break;
            case 'push':    tone(260, 150, { type: 'triangle', sweep: 160, peak: 0.5 }); break;
            case 'goal':    arp([523, 659, 784], 70, { type: 'triangle' }); break;
            case 'wall':    tone(120, 80,  { type: 'sawtooth', peak: 0.3 }); break;
            case 'undo':    tone(600, 150, { type: 'sine', sweep: 400, peak: 0.35 }); break;
            case 'click':   tone(800, 70,  { type: 'sine', peak: 0.25 }); break;
            case 'hint':    tone(880, 220, { type: 'sine', sweep: 660, peak: 0.3 }); break;
            case 'win':     arp([523, 587, 659, 784, 1047], 100, { type: 'triangle' }); break;
            case 'levelup': arp([392, 523, 659, 784], 80, { type: 'sine' }); break;
        }
    }

    function toggleMute() {
        muted = !muted;
        localStorage.setItem('sokoban_muted', muted ? '1' : '0');
        if (masterGain) masterGain.gain.value = muted ? 0 : 0.35;
        return muted;
    }

    function isMuted() { return muted; }

    return { play, toggleMute, isMuted, ensureCtx };
})();

/* ========================================================= */

const TOTAL_LEVELS = 100;
const levelCache = new Array(TOTAL_LEVELS);

// 懒加载：仅在实际需要时生成关卡，避免页面加载时卡死
function getLevel(index) {
    if (index < 0 || index >= TOTAL_LEVELS) return null;
    if (!levelCache[index]) {
        levelCache[index] = generateLevel(index + 1);
    }
    return levelCache[index];
}

// 反向拉动算法（reverse-pull）：从"已解状态"出发，玩家随机走动并拉动箱子，
// 所得局面必然可解（逆向操作即可还原），无需 BFS 验证，生成极快。
function generateLevel(levelNum) {
    const boxes = Math.min(Math.floor(levelNum / 5) + 1, 8);
    const size = Math.max(6, Math.floor(levelNum / 10) + 5);
    const dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]];

    // 最多重试 20 次，确保至少有一个箱子被拉离目标点
    for (let attempt = 0; attempt < 20; attempt++) {
        const result = tryGenerateLevel(levelNum, boxes, size, dirs);
        if (result) return result;
    }
    // 极端兜底：返回一个最简单的有效关卡
    return tryGenerateLevel(levelNum, 1, size, dirs) || tryGenerateLevel(1, 1, 6, dirs);
}

function tryGenerateLevel(levelNum, boxes, size, dirs) {
    // 建图：外墙
    const grid = [];
    for (let y = 0; y < size; y++) {
        grid[y] = [];
        for (let x = 0; x < size; x++) {
            grid[y][x] = (y === 0 || y === size - 1 || x === 0 || x === size - 1) ? '#' : '.';
        }
    }

    // 内部格子洗牌
    const interior = [];
    for (let y = 1; y < size - 1; y++)
        for (let x = 1; x < size - 1; x++)
            interior.push({ x, y });
    shuffle(interior);

    // 放目标点，箱子初始放在目标点上（已解状态）
    const targets = [];
    const boxPos = [];
    for (let i = 0; i < boxes; i++) {
        targets.push({ x: interior[i].x, y: interior[i].y });
        boxPos.push({ x: interior[i].x, y: interior[i].y });
    }

    // 玩家初始放在第一个箱子旁边，且反方向也有空地（确保能拉动箱子）
    const firstBox = boxPos[0];
    let player = null;
    for (const [dx, dy] of dirs) {
        const px = firstBox.x + dx, py = firstBox.y + dy;
        const fx = firstBox.x + 2 * dx, fy = firstBox.y + 2 * dy; // 玩家拉动后所在格
        if (px >= 1 && px < size - 1 && py >= 1 && py < size - 1 &&
            fx >= 1 && fx < size - 1 && fy >= 1 && fy < size - 1 &&
            !boxPos.some(b => b.x === px && b.y === py) &&
            !boxPos.some(b => b.x === fx && b.y === fy)) {
            player = { x: px, y: py };
            break;
        }
    }
    if (!player) return null; // 无法放置玩家

    // 第一步：强制拉动第一个箱子（玩家远离箱子方向，拉动箱子到玩家旧位置）
    const pullDir = { dx: player.x - firstBox.x, dy: player.y - firstBox.y };
    // 玩家向远离箱子方向走一步
    const step1x = player.x + pullDir.dx, step1y = player.y + pullDir.dy;
    if (step1x >= 1 && step1x < size - 1 && step1y >= 1 && step1y < size - 1 &&
        grid[step1y][step1x] !== '#' &&
        !boxPos.some(b => b.x === step1x && b.y === step1y)) {
        // 拉动箱子
        boxPos[0] = { x: player.x, y: player.y };
        player = { x: step1x, y: step1y };
    }

    // 后续随机反向拉动
    const reverseMoves = 15 + levelNum * 2;
    for (let step = 0; step < reverseMoves; step++) {
        const [dx, dy] = dirs[Math.floor(Math.random() * 4)];
        const nx = player.x + dx, ny = player.y + dy;

        if (nx < 1 || nx >= size - 1 || ny < 1 || ny >= size - 1) continue;
        if (grid[ny][nx] === '#') continue;
        if (boxPos.some(b => b.x === nx && b.y === ny)) continue;

        // 身后（反方向）有箱子时，概率拉动
        const bx = player.x - dx, by = player.y - dy;
        const bi = boxPos.findIndex(b => b.x === bx && b.y === by);
        if (bi >= 0 && Math.random() < 0.6) {
            boxPos[bi] = { x: player.x, y: player.y };
        }
        player = { x: nx, y: ny };
    }

    // 验证：至少一个箱子不在目标点上（否则关卡无意义/已解）
    const hasUnsolved = boxPos.some(b => !targets.some(t => t.x === b.x && t.y === b.y));
    if (!hasUnsolved) return null; // 重试

    // 确保玩家不在目标点上（loadLevel 仅识别 @，会丢失目标信息）
    if (targets.some(t => t.x === player.x && t.y === player.y)) {
        for (const p of interior) {
            const occupied = boxPos.some(b => b.x === p.x && b.y === p.y) ||
                             targets.some(t => t.x === p.x && t.y === p.y);
            if (!occupied) {
                player = { x: p.x, y: p.y };
                break;
            }
        }
    }

    // 输出地图字符串
    const out = grid.map(r => r.slice());
    for (const t of targets) out[t.y][t.x] = '+';
    for (const b of boxPos) {
        out[b.y][b.x] = (out[b.y][b.x] === '+') ? '*' : '$';
    }
    out[player.y][player.x] = '@';

    return { width: size, height: size, map: out.map(r => r.join('')) };
}

function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
}

let currentLevel = 0;
let gameMap = [];
let playerPos = { x: 0, y: 0 };
let steps = 0;
let history = [];
let bestScores = {};
let canvas;
let ctx;
let cellSize = 40;

function initGame() {
    canvas = document.getElementById('game-canvas');
    ctx = canvas.getContext('2d');

    // 静音按钮初始化（用户记忆 + AudioContext 解锁）
    const soundBtn = document.getElementById('btn-sound');
    if (SFX.isMuted()) soundBtn.textContent = '🔇';
    if (window.GameAudio) GameAudio.setMuted(SFX.isMuted());
    soundBtn.addEventListener('click', () => {
        const m = SFX.toggleMute();
        soundBtn.textContent = m ? '🔇' : '🔊';
        if (window.GameAudio) GameAudio.setMuted(m);
        SFX.play('click');
    });
    // 任何用户手势都确保 AudioContext 进入 running（解决浏览器自动播放策略限制）
    document.addEventListener('pointerdown', () => SFX.ensureCtx(), { once: true });

    setupEventListeners();
    loadBestScores();
    loadLevel(currentLevel);

    // 窗口尺寸变化时重算格子大小（移动端横竖屏切换）
    let resizeTimer = null;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            if (gameMap.length) drawBoard();
        }, 120);
    });
}

function setupEventListeners() {
    document.getElementById('btn-up').addEventListener('click', () => move(0, -1));
    document.getElementById('btn-down').addEventListener('click', () => move(0, 1));
    document.getElementById('btn-left').addEventListener('click', () => move(-1, 0));
    document.getElementById('btn-right').addEventListener('click', () => move(1, 0));
    document.getElementById('btn-undo').addEventListener('click', undoStep);
    document.getElementById('btn-reset').addEventListener('click', resetLevel);
    document.getElementById('btn-hint').addEventListener('click', showHint);
    document.getElementById('btn-restart').addEventListener('click', restartGame);
    document.getElementById('btn-next').addEventListener('click', nextLevel);
    
    document.addEventListener('keydown', (e) => {
        switch(e.key) {
            case 'ArrowUp':
            case 'w':
            case 'W':
                e.preventDefault();
                move(0, -1);
                break;
            case 'ArrowDown':
            case 's':
            case 'S':
                e.preventDefault();
                move(0, 1);
                break;
            case 'ArrowLeft':
            case 'a':
            case 'A':
                e.preventDefault();
                move(-1, 0);
                break;
            case 'ArrowRight':
            case 'd':
            case 'D':
                e.preventDefault();
                move(1, 0);
                break;
            case 'z':
            case 'Z':
                if (e.ctrlKey || e.metaKey) {
                    e.preventDefault();
                    undoStep();
                }
                break;
            case 'r':
            case 'R':
                e.preventDefault();
                resetLevel();
                break;
        }
    });
}

function loadLevel(levelIndex) {
    currentLevel = levelIndex;
    const level = getLevel(currentLevel);
    
    gameMap = [];
    steps = 0;
    history = [];
    
    for (let y = 0; y < level.height; y++) {
        gameMap[y] = [];
        for (let x = 0; x < level.width; x++) {
            const char = level.map[y][x];
            if (char === '@') {
                playerPos = { x, y };
                gameMap[y][x] = '.';
            } else {
                gameMap[y][x] = char;
            }
        }
    }
    
    updateUI();
    drawBoard();
}

function move(dx, dy) {
    const newX = playerPos.x + dx;
    const newY = playerPos.y + dy;

    if (!isValidPosition(newX, newY)) return;

    const targetCell = gameMap[newY][newX];

    // 撞墙
    if (targetCell === '#' || targetCell === '%') { SFX.play('wall'); return; }

    if (targetCell === '$' || targetCell === '*') {
        const boxNewX = newX + dx;
        const boxNewY = newY + dy;

        // 箱子后面没空间 —— 算撞墙
        if (!isValidPosition(boxNewX, boxNewY)) { SFX.play('wall'); return; }

        const boxTargetCell = gameMap[boxNewY][boxNewX];
        if (boxTargetCell === '#' || boxTargetCell === '$' || boxTargetCell === '*' || boxTargetCell === '%') { SFX.play('wall'); return; }

        saveHistory();

        const boxLanded = boxTargetCell === '+';      // 箱子是否落到目标点
        gameMap[boxNewY][boxNewX] = boxLanded ? '*' : '$';
        gameMap[newY][newX] = gameMap[newY][newX] === '*' ? '+' : '.';

        SFX.play('push');                              // 推箱基础音
        if (boxLanded) {
            setTimeout(() => SFX.play('goal'), 80);    // 落点星声（叠加）
        }
    } else {
        saveHistory();
        SFX.play('move');                              // 空地走
    }

    const currentCell = gameMap[playerPos.y][playerPos.x];
    gameMap[playerPos.y][playerPos.x] = currentCell === '+' ? '+' : '.';

    playerPos = { x: newX, y: newY };
    const newCell = gameMap[newY][newX];
    gameMap[newY][newX] = newCell === '+' ? '+' : '.';

    steps++;
    updateUI();
    drawBoard();

    checkWin();
}

function isValidPosition(x, y) {
    return y >= 0 && y < gameMap.length && x >= 0 && x < gameMap[0].length;
}

function saveHistory() {
    history.push({
        map: gameMap.map(row => [...row]),
        playerPos: { ...playerPos },
        steps
    });
    
    if (history.length > 100) {
        history.shift();
    }
}

function undoStep() {
    if (history.length === 0) return;

    SFX.play('undo');
    const lastState = history.pop();
    gameMap = lastState.map;
    playerPos = lastState.playerPos;
    steps = lastState.steps;

    updateUI();
    drawBoard();
}

function resetLevel() {
    SFX.play('click');
    loadLevel(currentLevel);
}

function restartGame() {
    SFX.play('click');
    if (window.GameAudio) { GameAudio.unlock(); GameAudio.startBgm(); }
    currentLevel = 0;
    loadLevel(currentLevel);
}

function nextLevel() {
    if (currentLevel < TOTAL_LEVELS - 1) {
        SFX.play('levelup');
        currentLevel++;
        loadLevel(currentLevel);
        hideMessage();
    }
}

function checkWin() {
    for (let y = 0; y < gameMap.length; y++) {
        for (let x = 0; x < gameMap[y].length; x++) {
            if (gameMap[y][x] === '$') return;
        }
    }

    saveBestScore();
    SFX.play('win');
    showWinMessage();
}

function saveBestScore() {
    if (!bestScores[currentLevel] || steps < bestScores[currentLevel]) {
        bestScores[currentLevel] = steps;
        localStorage.setItem('sokoban_best', JSON.stringify(bestScores));
    }
}

function loadBestScores() {
    const saved = localStorage.getItem('sokoban_best');
    if (saved) {
        bestScores = JSON.parse(saved);
    }
}

function updateUI() {
    document.getElementById('current-level').textContent = currentLevel + 1;
    document.getElementById('steps').textContent = steps;
    
    let boxes = 0;
    let targets = 0;
    let completed = 0;
    
    for (let y = 0; y < gameMap.length; y++) {
        for (let x = 0; x < gameMap[y].length; x++) {
            const cell = gameMap[y][x];
            if (cell === '$') boxes++;
            if (cell === '+') targets++;
            if (cell === '*') {
                completed++;
                targets++;
            }
        }
    }
    
    document.getElementById('boxes').textContent = completed + '/' + targets;
    document.getElementById('best').textContent = bestScores[currentLevel] || '--';
}

// 圆角矩形路径（供箱子、人物等复用）
function roundRectPath(x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
}

// 绘制卡通木板箱：三块横木板 + 左右立柱 + 金属箱扣，立体感更强
// onTarget=true 时变为金色「已到位」状态并显示星星
function drawWoodCrate(ctx, px, py, cellSize, onTarget) {
    const pad = cellSize * 0.08;
    const x = px + pad;
    const y = py + pad;
    const w = cellSize - pad * 2;
    const h = w;
    const r = cellSize * 0.13;
    const cx = x + w / 2;
    const cy = y + h / 2;

    // 配色：[高光, 亮板, 暗板, 立柱/边]
    const wood = onTarget
        ? ['#FFF3B8', '#FFD75E', '#F5BE33', '#D89A17']
        : ['#FFD9A6', '#E8A863', '#C4782F', '#96551F'];

    ctx.save();

    // 落影
    ctx.fillStyle = 'rgba(110, 66, 20, 0.2)';
    roundRectPath(x + cellSize * 0.035, y + cellSize * 0.085, w, h, r);
    ctx.fill();

    // 到位柔光
    if (onTarget) {
        ctx.shadowColor = 'rgba(255, 209, 102, 0.85)';
        ctx.shadowBlur = cellSize * 0.26;
        ctx.fillStyle = wood[1];
        roundRectPath(x, y, w, h, r);
        ctx.fill();
        ctx.shadowBlur = 0;
    }

    // 裁剪到圆角内，绘制木板纹理
    ctx.save();
    roundRectPath(x, y, w, h, r);
    ctx.clip();

    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, wood[0]);
    grad.addColorStop(0.45, wood[1]);
    grad.addColorStop(1, wood[3]);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    // 三块横木板
    const inner = cellSize * 0.10;
    const boardH = (h - inner * 2) / 3;
    for (let i = 0; i < 3; i++) {
        const by = y + inner + i * boardH;
        ctx.fillStyle = i % 2 === 0 ? wood[1] : wood[2];
        ctx.fillRect(x, by, w, boardH - cellSize * 0.02);

        // 木纹
        ctx.strokeStyle = 'rgba(96, 54, 16, 0.18)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + w * 0.14, by + boardH * 0.52);
        ctx.lineTo(x + w * 0.86, by + boardH * 0.52);
        ctx.stroke();

        // 板缝暗线
        ctx.fillStyle = 'rgba(90, 50, 14, 0.28)';
        ctx.fillRect(x, by + boardH - cellSize * 0.024, w, cellSize * 0.016);
    }

    // 左右立柱
    ctx.fillStyle = wood[3];
    ctx.fillRect(x, y, cellSize * 0.085, h);
    ctx.fillRect(x + w - cellSize * 0.085, y, cellSize * 0.085, h);

    // 内侧柔和阴影，增加厚度
    const innerShadow = ctx.createLinearGradient(x, y, x + w, y);
    innerShadow.addColorStop(0, 'rgba(90, 50, 14, 0.22)');
    innerShadow.addColorStop(0.12, 'rgba(90, 50, 14, 0)');
    innerShadow.addColorStop(0.88, 'rgba(90, 50, 14, 0)');
    innerShadow.addColorStop(1, 'rgba(90, 50, 14, 0.22)');
    ctx.fillStyle = innerShadow;
    ctx.fillRect(x, y, w, h);

    // 顶部高光
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    roundRectPath(x + w * 0.1, y + h * 0.045, w * 0.8, h * 0.1, h * 0.05);
    ctx.fill();

    ctx.restore();

    // 外框
    ctx.strokeStyle = onTarget ? '#C98212' : '#7E4A1C';
    ctx.lineWidth = Math.max(2, cellSize * 0.055);
    roundRectPath(x, y, w, h, r);
    ctx.stroke();

    if (onTarget) {
        // 中央白色星星
        const R = cellSize * 0.15;
        const r2 = R * 0.46;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
            const a1 = -Math.PI / 2 + i * Math.PI * 2 / 5;
            const a2 = a1 + Math.PI / 5;
            ctx.lineTo(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R);
            ctx.lineTo(cx + Math.cos(a2) * r2, cy + Math.sin(a2) * r2);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(200, 130, 20, 0.55)';
        ctx.lineWidth = Math.max(1, cellSize * 0.02);
        ctx.stroke();
    } else {
        // 金属箱扣
        const kw = cellSize * 0.16;
        const kh = cellSize * 0.13;
        ctx.fillStyle = '#F3E2C4';
        roundRectPath(cx - kw / 2, cy - kh / 2, kw, kh, cellSize * 0.025);
        ctx.fill();
        ctx.strokeStyle = '#8A5A24';
        ctx.lineWidth = Math.max(1, cellSize * 0.025);
        ctx.stroke();
        // 扣孔
        ctx.fillStyle = 'rgba(110, 66, 20, 0.65)';
        ctx.beginPath();
        ctx.arc(cx, cy, cellSize * 0.028, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
}

// 绘制马卡龙卡通小人：呆毛 + 圆头笑脸 + 背带裤身体 + 小手小脚
function drawPlayer(cx, cy, cell) {
    const u = cell / 40;
    const headR = 7.4 * u;
    const headY = cy - 6.5 * u;
    const bodyW = 13 * u;
    const bodyH = 12.5 * u;
    const bodyTop = cy - 0.5 * u;

    ctx.save();

    // 影子
    ctx.fillStyle = 'rgba(74, 82, 120, 0.18)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 16.4 * u, 9.5 * u, 3.2 * u, 0, 0, Math.PI * 2);
    ctx.fill();

    // 双腿
    ctx.fillStyle = '#3E5A8C';
    roundRectPath(cx - 5 * u, cy + 9.5 * u, 4 * u, 5.5 * u, 2 * u);
    ctx.fill();
    roundRectPath(cx + 1 * u, cy + 9.5 * u, 4 * u, 5.5 * u, 2 * u);
    ctx.fill();

    // 双脚
    ctx.fillStyle = '#2C4468';
    roundRectPath(cx - 5.6 * u, cy + 13.4 * u, 5.2 * u, 3 * u, 1.5 * u);
    ctx.fill();
    roundRectPath(cx + 0.4 * u, cy + 13.4 * u, 5.2 * u, 3 * u, 1.5 * u);
    ctx.fill();

    // 身体（暖黄背带裤）
    const bodyGrad = ctx.createLinearGradient(cx, bodyTop, cx, bodyTop + bodyH);
    bodyGrad.addColorStop(0, '#FFD166');
    bodyGrad.addColorStop(1, '#F0A93C');
    ctx.fillStyle = bodyGrad;
    roundRectPath(cx - bodyW / 2, bodyTop, bodyW, bodyH, 3.5 * u);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.3 * u;
    ctx.stroke();

    // 背带
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 1.6 * u;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 3.6 * u, bodyTop + 1 * u);
    ctx.lineTo(cx - 1.8 * u, bodyTop + bodyH * 0.66);
    ctx.moveTo(cx + 3.6 * u, bodyTop + 1 * u);
    ctx.lineTo(cx + 1.8 * u, bodyTop + bodyH * 0.66);
    ctx.stroke();

    // 腰带
    ctx.fillStyle = '#E08A2E';
    ctx.fillRect(cx - bodyW / 2 + 1 * u, bodyTop + bodyH * 0.72, bodyW - 2 * u, 1.8 * u);

    // 小手
    ctx.fillStyle = '#FFD7B5';
    ctx.beginPath();
    ctx.arc(cx - bodyW / 2 - 1.2 * u, bodyTop + bodyH * 0.45, 2.9 * u, 0, Math.PI * 2);
    ctx.arc(cx + bodyW / 2 + 1.2 * u, bodyTop + bodyH * 0.45, 2.9 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 1.1 * u;
    ctx.stroke();

    // 脑袋（天蓝渐变）
    const headGrad = ctx.createRadialGradient(
        cx - headR * 0.35, headY - headR * 0.4, headR * 0.15,
        cx, headY, headR
    );
    headGrad.addColorStop(0, '#8FE3FF');
    headGrad.addColorStop(1, '#4AA8DC');
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.arc(cx, headY, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2 * u;
    ctx.stroke();

    // 呆毛
    ctx.strokeStyle = '#59B6E4';
    ctx.lineWidth = 1.8 * u;
    ctx.beginPath();
    ctx.moveTo(cx - 0.5 * u, headY - headR - 0.4 * u);
    ctx.quadraticCurveTo(cx + 1.2 * u, headY - headR - 3 * u, cx + 3 * u, headY - headR - 1.4 * u);
    ctx.stroke();

    // 腮红
    ctx.fillStyle = 'rgba(255, 138, 168, 0.6)';
    ctx.beginPath();
    ctx.arc(cx - headR * 0.62, headY + headR * 0.3, headR * 0.24, 0, Math.PI * 2);
    ctx.arc(cx + headR * 0.62, headY + headR * 0.3, headR * 0.24, 0, Math.PI * 2);
    ctx.fill();

    // 眼睛
    const eyeDX = headR * 0.38;
    ctx.fillStyle = '#23324C';
    ctx.beginPath();
    ctx.arc(cx - eyeDX, headY + headR * 0.02, headR * 0.17, 0, Math.PI * 2);
    ctx.arc(cx + eyeDX, headY + headR * 0.02, headR * 0.17, 0, Math.PI * 2);
    ctx.fill();

    // 眼神高光
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx - eyeDX - headR * 0.05, headY - headR * 0.05, headR * 0.06, 0, Math.PI * 2);
    ctx.arc(cx + eyeDX - headR * 0.05, headY - headR * 0.05, headR * 0.06, 0, Math.PI * 2);
    ctx.fill();

    // 笑嘴
    ctx.strokeStyle = '#23324C';
    ctx.lineWidth = 1.4 * u;
    ctx.beginPath();
    ctx.arc(cx, headY + headR * 0.16, headR * 0.34, Math.PI * 0.18, Math.PI * 0.82);
    ctx.stroke();

    ctx.restore();
}

function computeCellSize(level) {
    const boardEl = document.querySelector('.game-board');
    const availW = boardEl && boardEl.clientWidth
        ? boardEl.clientWidth - 26
        : Math.min(window.innerWidth - 40, 520);
    const availH = Math.max(220, window.innerHeight * 0.56);
    const byW = availW / level.width;
    const byH = availH / level.height;
    return Math.max(24, Math.min(46, Math.floor(Math.min(byW, byH))));
}

function drawBoard() {
    const level = getLevel(currentLevel);
    cellSize = computeCellSize(level);

    const width = level.width * cellSize;
    const height = level.height * cellSize;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#F7F1FE';
    ctx.fillRect(0, 0, width, height);
    
    for (let y = 0; y < level.height; y++) {
        for (let x = 0; x < level.width; x++) {
            const cell = gameMap[y][x];
            const px = x * cellSize;
            const py = y * cellSize;
            
            switch(cell) {
                case '#':
                    const gradient = ctx.createLinearGradient(px, py, px + cellSize, py + cellSize);
                    gradient.addColorStop(0, '#C0A8F2');
                    gradient.addColorStop(0.5, '#A98CE8');
                    gradient.addColorStop(1, '#8B6FD8');
                    ctx.fillStyle = gradient;
                    ctx.fillRect(px, py, cellSize, cellSize);
                    
                    ctx.fillStyle = '#D9CCF7';
                    ctx.fillRect(px + 2, py + 2, cellSize - 4, 4);
                    ctx.fillRect(px + 2, py + 2, 4, cellSize - 4);
                    
                    ctx.fillStyle = '#7A5FC8';
                    ctx.fillRect(px + cellSize - 6, py + 6, 4, cellSize - 8);
                    ctx.fillRect(px + 6, py + cellSize - 6, cellSize - 12, 4);
                    
                    ctx.fillStyle = '#B79EF0';
                    ctx.fillRect(px + 4, py + 4, cellSize - 8, cellSize - 8);
                    break;
                case '+':
                    ctx.fillStyle = '#FFE9F3';
                    ctx.fillRect(px, py, cellSize, cellSize);

                    if (!(x === playerPos.x && y === playerPos.y)) {
                        const ccx = px + cellSize / 2;
                        const ccy = py + cellSize / 2;
                        // 粉色圆环
                        ctx.strokeStyle = '#FF9EC2';
                        ctx.lineWidth = Math.max(1.6, cellSize * 0.045);
                        ctx.beginPath();
                        ctx.arc(ccx, ccy, cellSize * 0.26, 0, Math.PI * 2);
                        ctx.stroke();
                        // 圆心小红点
                        ctx.fillStyle = '#FF7FAE';
                        ctx.beginPath();
                        ctx.arc(ccx, ccy, cellSize * 0.08, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    break;
                case '$':
                    drawWoodCrate(ctx, px, py, cellSize, false);
                    break;
                case '*':
                    drawWoodCrate(ctx, px, py, cellSize, true);
                    break;
                default:
                    ctx.fillStyle = '#F7F1FE';
                    ctx.fillRect(px, py, cellSize, cellSize);
            }
            
            ctx.strokeStyle = '#E4D5FA';
            ctx.lineWidth = 1;
            ctx.strokeRect(px, py, cellSize, cellSize);
        }
    }
    
    const pcx = playerPos.x * cellSize + cellSize / 2;
    const pcy = playerPos.y * cellSize + cellSize / 2;

    // 卡通小人（圆头 + 背带裤 + 小手小脚）
    drawPlayer(pcx, pcy, cellSize);
}

function showHint() {
    SFX.play('hint');
    alert('提示：尝试将箱子推到目标位置！使用方向键或点击方向按钮移动。');
}

function showWinMessage() {
    const stars = steps <= (bestScores[currentLevel] || steps * 2) * 1.5 ? '⭐⭐⭐' : steps <= (bestScores[currentLevel] || steps * 2) * 2 ? '⭐⭐' : '⭐';
    document.getElementById('message-icon').textContent = '🎉';
    document.getElementById('message-title').textContent = '恭喜过关！';
    document.getElementById('message-text').textContent = `太棒了！用了 ${steps} 步完成！`;
    document.getElementById('message-stars').textContent = stars;
    document.getElementById('message-overlay').classList.add('show');
    
    if (currentLevel >= TOTAL_LEVELS - 1) {
        document.getElementById('btn-next').textContent = '重新开始';
        document.getElementById('btn-next').onclick = restartGame;
    } else {
        document.getElementById('btn-next').textContent = '下一关 →';
        document.getElementById('btn-next').onclick = nextLevel;
    }
}

function hideMessage() {
    document.getElementById('message-overlay').classList.remove('show');
}

window.addEventListener('load', initGame);