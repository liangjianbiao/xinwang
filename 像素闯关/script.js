/* ===== 像素闯关（横版跳跃）===== */

(() => {
    'use strict';

    const TS = 48;
    const VIEW_W = 960;
    const VIEW_H = 576;
    const GRAV = 2100;
    const MOVE_SPEED = 300;
    const JUMP_VY = -780;
    const MAX_FALL = 1200;

    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');

    /* ================= 关卡定义 ================= */
    const LEVEL_DEFS = [
        {
            name: '绿野长途',
            w: 72, h: 12,
            ground: [[0, 12], [16, 28], [32, 44], [48, 71]],
            platforms: [
                { row: 9, from: 13, to: 15 },
                { row: 9, from: 29, to: 31 },
                { row: 9, from: 45, to: 47 },
                { row: 8, from: 52, to: 54 },
                { row: 7, from: 55, to: 57 },
                { row: 6, from: 58, to: 60 }
            ],
            bricks: [
                { row: 7, col: 4, char: 'B' },
                { row: 7, col: 5, char: '?' },
                { row: 7, col: 6, char: 'B' },
                { row: 6, col: 34, char: '?' }
            ],
            coins: [[13, 7], [15, 7], [8, 8], [20, 7], [35, 6], [46, 6], [53, 7], [56, 6], [59, 5], [66, 8]],
            enemies: [[8, 9], [20, 9], [38, 9], [55, 9], [64, 9]],
            spiky: [[25, 9], [50, 9]],
            bats: [[10, 5], [35, 6], [58, 4]],
            spikes: [[21, 9], [22, 9], [41, 9], [42, 9], [60, 9], [61, 9]],
            start: { col: 2, row: 9 },
            flag: { col: 69, row: 9 }
        },
        {
            name: '断桥险径',
            w: 88, h: 12,
            ground: [[0, 10], [14, 24], [28, 40], [44, 56], [60, 87]],
            platforms: [
                { row: 9, from: 11, to: 13 },
                { row: 9, from: 25, to: 27 },
                { row: 9, from: 41, to: 43 },
                { row: 9, from: 57, to: 59 },
                { row: 8, from: 64, to: 66 },
                { row: 7, from: 67, to: 69 },
                { row: 6, from: 70, to: 72 }
            ],
            bricks: [
                { row: 7, col: 5, char: 'B' },
                { row: 6, col: 6, char: '?' },
                { row: 6, col: 33, char: '?' },
                { row: 6, col: 34, char: 'B' },
                { row: 7, col: 80, char: '?' },
                { row: 7, col: 81, char: 'B' },
                { row: 7, col: 82, char: '?' }
            ],
            coins: [[11, 7], [12, 7], [18, 7], [26, 6], [30, 6], [42, 7], [48, 6], [58, 7], [65, 7], [68, 6], [71, 5], [78, 8]],
            enemies: [[8, 9], [18, 9], [32, 9], [48, 9], [66, 9], [78, 9]],
            spiky: [[22, 9], [38, 9], [52, 9], [72, 9]],
            bats: [[15, 5], [30, 6], [45, 5], [63, 6], [84, 5]],
            spikes: [[19, 9], [20, 9], [36, 9], [37, 9], [49, 9], [50, 9], [75, 9], [76, 9]],
            start: { col: 2, row: 9 },
            flag: { col: 85, row: 9 }
        },
        {
            name: '尖刺峡谷',
            w: 104, h: 12,
            ground: [[0, 8], [12, 20], [24, 34], [38, 48], [52, 62], [66, 76], [80, 103]],
            platforms: [
                { row: 9, from: 9, to: 11 },
                { row: 9, from: 21, to: 23 },
                { row: 9, from: 35, to: 37 },
                { row: 9, from: 49, to: 51 },
                { row: 9, from: 63, to: 65 },
                { row: 9, from: 77, to: 79 },
                { row: 8, from: 84, to: 86 },
                { row: 7, from: 87, to: 89 },
                { row: 6, from: 90, to: 92 }
            ],
            bricks: [
                { row: 7, col: 4, char: '?' },
                { row: 7, col: 5, char: 'B' },
                { row: 7, col: 6, char: '?' },
                { row: 6, col: 54, char: 'B' },
                { row: 6, col: 55, char: '?' },
                { row: 6, col: 56, char: 'B' },
                { row: 7, col: 96, char: '?' },
                { row: 7, col: 97, char: 'B' },
                { row: 7, col: 98, char: '?' }
            ],
            coins: [[9, 7], [10, 7], [16, 6], [22, 6], [28, 6], [36, 7], [45, 6], [50, 7], [57, 6], [64, 7], [70, 6], [78, 7], [85, 7], [88, 6], [91, 5], [97, 8]],
            enemies: [[6, 9], [16, 9], [28, 9], [42, 9], [56, 9], [70, 9], [86, 9], [98, 9]],
            spiky: [[19, 9], [33, 9], [46, 9], [60, 9], [74, 9], [92, 9]],
            bats: [[13, 5], [26, 6], [40, 5], [54, 4], [68, 6], [82, 5]],
            spikes: [[17, 9], [18, 9], [31, 9], [32, 9], [44, 9], [45, 9], [58, 9], [59, 9], [72, 9], [73, 9], [94, 9], [95, 9]],
            start: { col: 2, row: 9 },
            flag: { col: 100, row: 9 }
        }
    ];

    function buildLevel(def) {
        const grid = Array.from({ length: def.h }, () => Array(def.w).fill(' '));
        def.ground.forEach(([a, b]) => {
            for (let c = a; c <= b; c++) {
                grid[def.h - 2][c] = '#';
                grid[def.h - 1][c] = '#';
            }
        });
        (def.platforms || []).forEach(p => {
            for (let c = p.from; c <= p.to; c++) grid[p.row][c] = '=';
        });
        (def.bricks || []).forEach(b => { grid[b.row][b.col] = b.char; });
        (def.spikes || []).forEach(([c, r]) => { grid[r][c] = '^'; });
        (def.coins || []).forEach(([c, r]) => { grid[r][c] = 'o'; });
        return Object.assign({}, def, {
            grid,
            baseGrid: grid.map(row => row.slice()),
            width: def.w * TS,
            height: def.h * TS
        });
    }

    const levels = LEVEL_DEFS.map(buildLevel);

    /* ================= 状态 ================= */
    const state = {
        levelIndex: 0,
        lives: 5,
        coins: 0,
        score: 0,
        playing: false,
        camX: 0,
        time: 0
    };

    let level = null;
    let player = null;
    let enemies = [];
    let coins = [];
    let popups = [];
    let projectiles = [];
    let skillCd = 0;
    let prevJump = false;

    const keys = { left: false, right: false, jump: false, skill: false };

    /* ================= 工具 ================= */
    function isSolidChar(ch) {
        return ch === '#' || ch === 'B' || ch === '?' || ch === 'X' || ch === '=';
    }

    function tileAt(row, col) {
        if (col < 0 || col >= level.w) return '#';
        if (row < 0 || row >= level.h) return ' ';
        return level.grid[row][col];
    }

    function overlaps(ax, ay, aw, ah, bx, by, bw, bh) {
        return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
    }

    function clamp(v, min, max) {
        return v < min ? min : (v > max ? max : v);
    }

    function sfx(name) {
        if (window.GameAudio) window.GameAudio.sfx(name);
    }

    function fillRoundRect(x, y, w, h, r) {
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(x, y, w, h, r);
        } else {
            const rr = Math.min(r, w / 2, h / 2);
            ctx.moveTo(x + rr, y);
            ctx.arcTo(x + w, y, x + w, y + h, rr);
            ctx.arcTo(x + w, y + h, x, y + h, rr);
            ctx.arcTo(x, y + h, x, y, rr);
            ctx.arcTo(x, y, x + w, y, rr);
            ctx.closePath();
        }
        ctx.fill();
    }

    /* ================= 关卡加载 ================= */
    function loadLevel(index) {
        state.levelIndex = index;
        level = levels[index];
        level.grid = level.baseGrid.map(row => row.slice());
        enemies = [];
        coins = [];
        popups = [];
        prevJump = false;

        for (let r = 0; r < level.h; r++) {
            for (let c = 0; c < level.w; c++) {
                const ch = level.grid[r][c];
                if (ch === 'o') {
                    coins.push({
                        col: c, row: r,
                        x: c * TS + TS / 2,
                        y: r * TS + TS / 2,
                        phase: Math.random() * Math.PI * 2
                    });
                } else if (ch === 'g') {
                    enemies.push(makeEnemy(c, r));
                    level.grid[r][c] = ' ';
                }
            }
        }

        spawnPlayer();
        (level.spiky || []).forEach(([c, r]) => enemies.push(makeEnemy(c, r, 'spiky')));
        (level.bats || []).forEach(([c, r]) => enemies.push(makeBat(c, r)));
        projectiles = [];
        skillCd = 0;

        state.camX = clamp(player.x + player.w / 2 - VIEW_W / 2, 0, Math.max(0, level.width - VIEW_W));
        updateHUD();
    }

    function spawnPlayer() {
        const st = level.start;
        player = {
            x: st.col * TS + (TS - 30) / 2,
            y: st.row * TS + TS - 44,
            w: 30,
            h: 44,
            vx: 0,
            vy: 0,
            onGround: false,
            face: 1,
            invuln: 0,
            walkTime: 0
        };
    }

    function makeEnemy(col, row, type) {
        const isSpiky = type === 'spiky';
        const w = isSpiky ? 40 : 38;
        const h = isSpiky ? 32 : 34;
        return {
            type: type || 'mushroom',
            x: col * TS + (TS - w) / 2,
            y: row * TS + TS - h,
            w,
            h,
            vx: -70,
            vy: 0,
            onGround: false,
            dead: false
        };
    }

    function makeBat(col, row) {
        return {
            type: 'bat',
            x: col * TS + 6,
            y: row * TS + 12,
            w: 36,
            h: 26,
            vx: -90,
            vy: 0,
            baseX: col * TS + 6,
            baseY: row * TS + 12,
            range: 150,
            phase: Math.random() * Math.PI * 2,
            dead: false
        };
    }

    /* ================= 输入 ================= */
    window.addEventListener('keydown', e => {
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) {
            e.preventDefault();
        }
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
        if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') keys.jump = true;
        if (e.key === 'j' || e.key === 'J' || e.key === 'k' || e.key === 'K') keys.skill = true;
    });

    window.addEventListener('keyup', e => {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
        if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') keys.jump = false;
        if (e.key === 'j' || e.key === 'J' || e.key === 'k' || e.key === 'K') keys.skill = false;
    });

    document.querySelectorAll('.touch-btn').forEach(btn => {
        const key = btn.dataset.key;
        const press = e => {
            e.preventDefault();
            keys[key] = true;
        };
        const release = e => {
            e.preventDefault();
            keys[key] = false;
        };
        btn.addEventListener('pointerdown', press);
        btn.addEventListener('pointerup', release);
        btn.addEventListener('pointercancel', release);
        btn.addEventListener('pointerleave', release);
    });

    /* ================= 物理 ================= */
    function updatePlayer(dt) {
        if (skillCd > 0) skillCd -= dt;
        if (keys.skill && skillCd <= 0) fireProjectile();

        const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
        player.vx = dir * MOVE_SPEED;
        if (dir !== 0) {
            player.face = dir;
            player.walkTime += dt;
        } else {
            player.walkTime = 0;
        }

        if (keys.jump && !prevJump && player.onGround) {
            player.vy = JUMP_VY;
            player.onGround = false;
            sfx('jump');
        }
        prevJump = keys.jump;

        player.vy = Math.min(player.vy + GRAV * dt, MAX_FALL);

        // 水平移动
        player.x += player.vx * dt;
        resolveHorizontal();

        // 垂直移动
        player.onGround = false;
        player.y += player.vy * dt;
        resolveVertical();

        // 边界
        if (player.x < 0) player.x = 0;
        if (player.x + player.w > level.width) player.x = level.width - player.w;

        if (player.invuln > 0) player.invuln -= dt;

        // 掉出地图
        if (player.y > level.height + 120) {
            hurt();
        }
    }

    function fireProjectile() {
        skillCd = 0.7;
        sfx('shoot');
        const dir = player.face;
        projectiles.push({
            x: player.x + player.w / 2 + dir * 20,
            y: player.y + 18,
            vx: dir * 560,
            life: 1.1,
            dir
        });
    }

    function resolveHorizontal() {
        if (player.vx === 0) return;
        const r1 = Math.floor(player.y / TS);
        const r2 = Math.floor((player.y + player.h - 1) / TS);
        if (player.vx > 0) {
            const c = Math.floor((player.x + player.w) / TS);
            for (let r = r1; r <= r2; r++) {
                if (isSolidChar(tileAt(r, c))) {
                    player.x = c * TS - player.w;
                    player.vx = 0;
                    return;
                }
            }
        } else {
            const c = Math.floor(player.x / TS);
            for (let r = r1; r <= r2; r++) {
                if (isSolidChar(tileAt(r, c))) {
                    player.x = (c + 1) * TS;
                    player.vx = 0;
                    return;
                }
            }
        }
    }

    function resolveVertical() {
        const c1 = Math.floor(player.x / TS);
        const c2 = Math.floor((player.x + player.w - 1) / TS);
        if (player.vy > 0) {
            const r = Math.floor((player.y + player.h) / TS);
            for (let c = c1; c <= c2; c++) {
                if (isSolidChar(tileAt(r, c))) {
                    player.y = r * TS - player.h;
                    player.vy = 0;
                    player.onGround = true;
                    return;
                }
            }
        } else if (player.vy < 0) {
            const r = Math.floor(player.y / TS);
            for (let c = c1; c <= c2; c++) {
                if (isSolidChar(tileAt(r, c))) {
                    player.y = (r + 1) * TS;
                    player.vy = 0;
                    if (level.grid[r][c] === '?') hitQuestionBlock(r, c);
                    return;
                }
            }
        }
    }

    function hitQuestionBlock(r, c) {
        level.grid[r][c] = 'X';
        state.coins += 1;
        state.score += 10;
        sfx('coin');
        addPopup(c * TS + TS / 2, r * TS, '+10', '#e0a000');
        updateHUD();
    }

    function updateEnemies(dt) {
        for (const e of enemies) {
            if (e.dead) continue;

            if (e.type === 'bat') {
                e.x += e.vx * dt;
                if (e.x < e.baseX - e.range) {
                    e.x = e.baseX - e.range;
                    e.vx = Math.abs(e.vx);
                } else if (e.x > e.baseX + e.range) {
                    e.x = e.baseX + e.range;
                    e.vx = -Math.abs(e.vx);
                }
                e.y = e.baseY + Math.sin(state.time * 2.2 + e.phase) * 16;
            } else {
                e.vy = Math.min(e.vy + GRAV * dt, MAX_FALL);

                // 水平
                e.x += e.vx * dt;
                const dir = e.vx > 0 ? 1 : -1;
                const front = dir > 0 ? e.x + e.w : e.x;
                const fc = Math.floor(front / TS);
                const rt = Math.floor((e.y + 6) / TS);
                const rb = Math.floor((e.y + e.h - 8) / TS);
                if (isSolidChar(tileAt(rt, fc)) || isSolidChar(tileAt(rb, fc))) {
                    e.vx *= -1;
                    e.x += e.vx * dt;
                }

                // 垂直
                e.y += e.vy * dt;
                const footRow = Math.floor((e.y + e.h) / TS);
                const footCol = Math.floor((e.x + e.w / 2) / TS);
                if (e.vy > 0 && isSolidChar(tileAt(footRow, footCol))) {
                    e.y = footRow * TS - e.h;
                    e.vy = 0;
                    e.onGround = true;
                } else {
                    e.onGround = false;
                }

                // 走到边缘掉头
                if (e.onGround) {
                    const aheadCol = Math.floor((e.x + (e.vx > 0 ? e.w + 2 : -2)) / TS);
                    if (!isSolidChar(tileAt(footRow, aheadCol))) e.vx *= -1;
                }
            }

            // 与玩家碰撞
            if (overlaps(player.x, player.y, player.w, player.h, e.x, e.y, e.w, e.h)) {
                const playerBottom = player.y + player.h;
                const stompable = e.type !== 'spiky';
                if (stompable && player.vy > 0 && playerBottom - e.y < 22) {
                    e.dead = true;
                    player.vy = -520;
                    state.score += 100;
                    sfx('stomp');
                    addPopup(e.x + e.w / 2, e.y, '+100', '#ff6b9d');
                    updateHUD();
                } else {
                    hurt();
                }
            }
        }
    }

    function updateProjectiles(dt) {
        for (const p of projectiles) {
            p.x += p.vx * dt;
            p.life -= dt;

            const col = Math.floor(p.x / TS);
            const row = Math.floor((p.y + 6) / TS);
            if (isSolidChar(tileAt(row, col))) {
                p.life = 0;
                addPopup(p.x, p.y, '✧', '#b28dff');
                continue;
            }

            for (const e of enemies) {
                if (e.dead) continue;
                if (overlaps(p.x - 8, p.y - 8, 16, 16, e.x, e.y, e.w, e.h)) {
                    e.dead = true;
                    p.life = 0;
                    state.score += 50;
                    addPopup(e.x + e.w / 2, e.y, '+50', '#7b61ff');
                    updateHUD();
                    break;
                }
            }
        }
        projectiles = projectiles.filter(p => p.life > 0);
    }

    function checkCoins() {
        for (const coin of coins) {
            if (coin.dead) continue;
            if (!overlaps(player.x, player.y, player.w, player.h, coin.x - 14, coin.y - 18, 28, 30)) continue;
            coin.dead = true;
            level.grid[coin.row][coin.col] = ' ';
            state.coins += 1;
            state.score += 10;
            sfx('coin');
            addPopup(coin.x, coin.y - 12, '+10', '#e0a000');
            updateHUD();
        }
    }

    function checkHazards() {
        for (const [c, r] of (level.spikes || [])) {
            const sx = c * TS + 8;
            const sy = r * TS + 16;
            if (overlaps(player.x, player.y, player.w, player.h, sx, sy, TS - 16, TS - 16)) {
                hurt();
                return;
            }
        }

        const fx = level.flag.col * TS + TS / 2;
        const fy = (level.flag.row - 2) * TS;
        if (overlaps(player.x, player.y, player.w, player.h, fx - 16, fy, 32, TS * 3)) {
            winLevel();
        }
    }

    function hurt() {
        if (!state.playing) return;
        if (player.invuln > 0) return;

        state.lives -= 1;
        sfx('hit');
        updateHUD();

        if (state.lives <= 0) {
            state.playing = false;
            sfx('lose');
            if (window.GameAudio) window.GameAudio.stopBgm();
            showOverlay('😵', '游戏结束', '生命耗尽啦，再挑战一次吧！', '重新开始', () => {
                resetGame();
            });
            return;
        }

        spawnPlayer();
        player.invuln = 1.6;
    }

    function winLevel() {
        if (!state.playing) return;
        state.playing = false;
        state.score += 300;
        sfx('win');
        if (window.GameAudio) window.GameAudio.stopBgm();
        updateHUD();

        if (state.levelIndex >= levels.length - 1) {
            showOverlay('🏆', '全部通关！', '总分 ' + state.score + ' · 金币 ' + state.coins, '再玩一次', () => {
                resetGame();
            });
        } else {
            showOverlay('🎉', '过关！', '金币 ' + state.coins + ' · 分数 ' + state.score, '下一关 →', () => {
                loadLevel(state.levelIndex + 1);
                state.playing = true;
                if (window.GameAudio) window.GameAudio.startBgm();
                hideOverlay();
            });
        }
    }

    /* ================= 更新 ================= */
    function update(dt) {
        state.time += dt;
        updatePlayer(dt);
        updateEnemies(dt);
        updateProjectiles(dt);
        checkCoins();
        checkHazards();

        document.getElementById('hudSkill').textContent = skillCd > 0 ? skillCd.toFixed(1) + 's' : '就绪';

        popups.forEach(p => { p.life -= dt; p.y -= 46 * dt; });
        popups = popups.filter(p => p.life > 0);

        const targetCam = clamp(player.x + player.w / 2 - VIEW_W / 2, 0, Math.max(0, level.width - VIEW_W));
        state.camX += (targetCam - state.camX) * Math.min(1, dt * 8);
    }

    function addPopup(x, y, text, color) {
        popups.push({ x, y, text, color, life: 0.9 });
    }

    /* ================= 绘制 ================= */
    function draw() {
        const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
        sky.addColorStop(0, '#a8e2ff');
        sky.addColorStop(0.65, '#d9f2ff');
        sky.addColorStop(1, '#eefbff');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);

        // 太阳
        ctx.fillStyle = 'rgba(255, 235, 150, 0.95)';
        ctx.beginPath();
        ctx.arc(790, 96, 46, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 245, 190, 0.45)';
        ctx.beginPath();
        ctx.arc(790, 96, 70, 0, Math.PI * 2);
        ctx.fill();

        drawClouds();
        drawHills();

        if (!level) return;

        ctx.save();
        ctx.translate(-Math.round(state.camX), 0);
        drawTiles();
        drawFlag();
        drawCoins();
        drawEnemies();
        drawProjectiles();
        drawPlayer();
        drawPopups();
        ctx.restore();
    }

    function drawClouds() {
        const clouds = [
            { x: 120, y: 90, s: 1 },
            { x: 460, y: 62, s: 0.8 },
            { x: 780, y: 130, s: 1.1 },
            { x: 1120, y: 78, s: 0.9 },
            { x: 1480, y: 112, s: 1 }
        ];
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        clouds.forEach(cl => {
            const x = cl.x - state.camX * 0.25;
            const wrapped = ((x % 1900) + 1900) % 1900 - 300;
            ctx.beginPath();
            ctx.arc(wrapped, cl.y, 26 * cl.s, 0, Math.PI * 2);
            ctx.arc(wrapped + 30 * cl.s, cl.y - 12 * cl.s, 20 * cl.s, 0, Math.PI * 2);
            ctx.arc(wrapped + 58 * cl.s, cl.y, 24 * cl.s, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    function drawHills() {
        ctx.fillStyle = 'rgba(150, 220, 170, 0.55)';
        for (let i = 0; i < 6; i++) {
            const baseX = i * 460 - state.camX * 0.45;
            const x = ((baseX % 2760) + 2760) % 2760 - 300;
            ctx.beginPath();
            ctx.arc(x, VIEW_H - 40, 170, Math.PI, Math.PI * 2);
            ctx.fill();
        }
        ctx.fillStyle = 'rgba(120, 205, 150, 0.45)';
        for (let i = 0; i < 5; i++) {
            const baseX = i * 520 + 220 - state.camX * 0.3;
            const x = ((baseX % 2600) + 2600) % 2600 - 260;
            ctx.beginPath();
            ctx.arc(x, VIEW_H - 30, 130, Math.PI, Math.PI * 2);
            ctx.fill();
        }
    }

    function drawTiles() {
        const startCol = Math.max(0, Math.floor(state.camX / TS) - 1);
        const endCol = Math.min(level.w - 1, Math.ceil((state.camX + VIEW_W) / TS) + 1);

        for (let r = 0; r < level.h; r++) {
            for (let c = startCol; c <= endCol; c++) {
                const ch = level.grid[r][c];
                if (ch === ' ') continue;
                const x = c * TS;
                const y = r * TS;

                if (ch === '#') {
                    ctx.fillStyle = '#c98a5b';
                    ctx.fillRect(x, y, TS, TS);
                    ctx.fillStyle = 'rgba(140, 84, 45, 0.28)';
                    ctx.fillRect(x + 8, y + 16, 8, 8);
                    ctx.fillRect(x + 30, y + 30, 7, 7);
                    if (!isSolidChar(tileAt(r - 1, c))) {
                        ctx.fillStyle = '#7ed957';
                        ctx.fillRect(x, y, TS, 12);
                        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
                        ctx.fillRect(x, y, TS, 4);
                    }
                } else if (ch === 'B') {
                    ctx.fillStyle = '#d9824a';
                    ctx.fillRect(x, y, TS, TS);
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(x + 2, y + 2, TS - 4, TS - 4);
                    ctx.beginPath();
                    ctx.moveTo(x, y + TS / 2);
                    ctx.lineTo(x + TS, y + TS / 2);
                    ctx.moveTo(x + TS / 2, y);
                    ctx.lineTo(x + TS / 2, y + TS / 2);
                    ctx.moveTo(x + TS / 4, y + TS / 2);
                    ctx.lineTo(x + TS / 4, y + TS);
                    ctx.moveTo(x + TS * 3 / 4, y + TS / 2);
                    ctx.lineTo(x + TS * 3 / 4, y + TS);
                    ctx.stroke();
                } else if (ch === '?' || ch === 'X') {
                    const used = ch === 'X';
                    ctx.fillStyle = used ? '#b98a63' : '#ffc93c';
                    ctx.fillRect(x + 2, y + 2, TS - 4, TS - 4);
                    ctx.strokeStyle = used ? '#8d6547' : '#d89b12';
                    ctx.lineWidth = 3;
                    ctx.strokeRect(x + 4, y + 4, TS - 8, TS - 8);
                    ctx.fillStyle = used ? '#8d6547' : '#8a5a00';
                    ctx.font = 'bold 26px Arial';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(used ? '·' : '?', x + TS / 2, y + TS / 2 + 1);
                } else if (ch === '=') {
                    ctx.fillStyle = '#7ed957';
                    ctx.fillRect(x, y, TS, 10);
                    ctx.fillStyle = '#4aa05a';
                    ctx.fillRect(x, y + 10, TS, TS - 10);
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
                    ctx.fillRect(x, y, TS, 3);
                } else if (ch === '^') {
                    ctx.fillStyle = '#b0b7c9';
                    for (let i = 0; i < 3; i++) {
                        ctx.beginPath();
                        ctx.moveTo(x + i * 16, y + TS);
                        ctx.lineTo(x + 8 + i * 16, y + 12);
                        ctx.lineTo(x + 16 + i * 16, y + TS);
                        ctx.closePath();
                        ctx.fill();
                    }
                    ctx.fillStyle = '#7d8598';
                    ctx.fillRect(x, y + TS - 5, TS, 5);
                }
            }
        }
    }

    function drawFlag() {
        const px = level.flag.col * TS + TS / 2;
        const baseY = (level.flag.row + 1) * TS;
        const topY = baseY - TS * 3;

        ctx.fillStyle = '#b98a63';
        ctx.fillRect(px - 18, baseY - 14, 36, 14);

        ctx.fillStyle = '#e6e9f2';
        ctx.fillRect(px - 3, topY, 6, baseY - topY);

        const wave = Math.sin(state.time * 3) * 4;
        ctx.fillStyle = '#ff5f5f';
        ctx.beginPath();
        ctx.moveTo(px + 3, topY + 6);
        ctx.lineTo(px + 52 + wave, topY + 22);
        ctx.lineTo(px + 3, topY + 40);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ffd93d';
        ctx.beginPath();
        ctx.arc(px, topY - 2, 7, 0, Math.PI * 2);
        ctx.fill();
    }

    function drawCoins() {
        for (const coin of coins) {
            if (coin.dead) continue;
            const bob = Math.sin(state.time * 3 + coin.phase) * 4;
            const y = coin.y + bob;
            ctx.fillStyle = '#ffd93d';
            ctx.beginPath();
            ctx.arc(coin.x, y, 13, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#e0a000';
            ctx.beginPath();
            ctx.arc(coin.x, y, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fff3b0';
            ctx.beginPath();
            ctx.arc(coin.x - 3, y - 3, 3, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function drawEnemies() {
        for (const e of enemies) {
            if (e.dead) continue;
            if (e.type === 'bat') {
                drawBat(e);
            } else if (e.type === 'spiky') {
                drawSpiky(e);
            } else {
                drawMushroom(e);
            }
        }
    }

    function drawMushroom(e) {
        const x = e.x;
        const y = e.y;

        // 身体
        ctx.fillStyle = '#ffe9c9';
        ctx.beginPath();
        ctx.ellipse(x + e.w / 2, y + e.h - 12, e.w / 2 - 2, 13, 0, 0, Math.PI * 2);
        ctx.fill();

        // 头盖
        ctx.fillStyle = '#ff5f5f';
        ctx.beginPath();
        ctx.arc(x + e.w / 2, y + 16, e.w / 2, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(x, y + 15, e.w, 9);

        // 白点
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(x + 10, y + 12, 5, 0, Math.PI * 2);
        ctx.arc(x + 27, y + 8, 4, 0, Math.PI * 2);
        ctx.fill();

        // 眼睛
        ctx.fillStyle = '#3a2f52';
        ctx.beginPath();
        ctx.arc(x + 13, y + 24, 2.4, 0, Math.PI * 2);
        ctx.arc(x + 25, y + 24, 2.4, 0, Math.PI * 2);
        ctx.fill();
    }

    function drawSpiky(e) {
        const x = e.x;
        const y = e.y;

        // 尖刺
        ctx.fillStyle = '#d0d5e2';
        for (let i = 0; i < 4; i++) {
            ctx.beginPath();
            ctx.moveTo(x + 4 + i * 9, y + 10);
            ctx.lineTo(x + 8.5 + i * 9, y - 4);
            ctx.lineTo(x + 13 + i * 9, y + 10);
            ctx.closePath();
            ctx.fill();
        }

        // 身体
        ctx.fillStyle = '#9b5de5';
        ctx.beginPath();
        ctx.ellipse(x + e.w / 2, y + e.h / 2 + 4, e.w / 2 - 2, e.h / 2 - 4, 0, 0, Math.PI * 2);
        ctx.fill();

        // 肚皮
        ctx.fillStyle = '#d9c3ff';
        ctx.beginPath();
        ctx.ellipse(x + e.w / 2, y + e.h - 10, e.w / 3, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // 眼睛
        ctx.fillStyle = '#2f2552';
        ctx.beginPath();
        ctx.arc(x + 14, y + 16, 2.6, 0, Math.PI * 2);
        ctx.arc(x + 26, y + 16, 2.6, 0, Math.PI * 2);
        ctx.fill();

        // 皱眉
        ctx.strokeStyle = '#2f2552';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 10, y + 10);
        ctx.lineTo(x + 17, y + 12);
        ctx.moveTo(x + 30, y + 10);
        ctx.lineTo(x + 23, y + 12);
        ctx.stroke();
    }

    function drawBat(e) {
        const x = e.x;
        const y = e.y;
        const cx = x + e.w / 2;
        const cy = y + e.h / 2;
        const flap = Math.sin(state.time * 12 + e.phase) * 8;

        // 翅膀
        ctx.fillStyle = '#5b4bd6';
        ctx.beginPath();
        ctx.moveTo(cx - 6, cy);
        ctx.lineTo(cx - 26, cy - 10 - flap);
        ctx.lineTo(cx - 22, cy + 4);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(cx + 6, cy);
        ctx.lineTo(cx + 26, cy - 10 - flap);
        ctx.lineTo(cx + 22, cy + 4);
        ctx.closePath();
        ctx.fill();

        // 身体
        ctx.fillStyle = '#4a3f78';
        ctx.beginPath();
        ctx.ellipse(cx, cy, 11, 12, 0, 0, Math.PI * 2);
        ctx.fill();

        // 耳朵
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy - 9);
        ctx.lineTo(cx - 5, cy - 18);
        ctx.lineTo(cx - 1, cy - 10);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(cx + 8, cy - 9);
        ctx.lineTo(cx + 5, cy - 18);
        ctx.lineTo(cx + 1, cy - 10);
        ctx.closePath();
        ctx.fill();

        // 眼睛
        ctx.fillStyle = '#ffd93d';
        ctx.beginPath();
        ctx.arc(cx - 4, cy - 2, 2.4, 0, Math.PI * 2);
        ctx.arc(cx + 4, cy - 2, 2.4, 0, Math.PI * 2);
        ctx.fill();
    }

    function drawProjectiles() {
        for (const p of projectiles) {
            // 拖尾
            ctx.fillStyle = 'rgba(178, 141, 255, 0.45)';
            ctx.fillRect(p.x - p.dir * 16 - 5, p.y - 2, 12, 4);

            // 光球
            ctx.save();
            ctx.shadowColor = '#9b7bff';
            ctx.shadowBlur = 16;
            const grad = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, 12);
            grad.addColorStop(0, '#ffffff');
            grad.addColorStop(0.45, '#b28dff');
            grad.addColorStop(1, 'rgba(123, 97, 255, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    function drawPlayer() {
        if (player.invuln > 0 && Math.floor(state.time * 18) % 2 === 0) return;

        const x = player.x;
        const y = player.y;
        const w = player.w;
        const h = player.h;
        const bob = player.onGround && player.walkTime > 0 && Math.floor(player.walkTime * 10) % 2 === 0 ? 1 : 0;

        ctx.save();
        ctx.translate(x + w / 2, y + bob);
        ctx.scale(player.face, 1);
        ctx.translate(-w / 2, 0);

        // 鞋子
        ctx.fillStyle = '#5b3b22';
        ctx.beginPath();
        ctx.ellipse(8, h - 4, 8, 5, 0, 0, Math.PI * 2);
        ctx.ellipse(w - 8, h - 4, 8, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // 背带裤
        ctx.fillStyle = '#4d7cff';
        fillRoundRect(5, h - 24, w - 10, 20, 6);
        ctx.fillStyle = '#ffd93d';
        ctx.beginPath();
        ctx.arc(10, h - 20, 2, 0, Math.PI * 2);
        ctx.arc(w - 10, h - 20, 2, 0, Math.PI * 2);
        ctx.fill();

        // 衣服
        ctx.fillStyle = '#ff5f5f';
        fillRoundRect(3, h - 32, w - 6, 14, 6);

        // 脸
        ctx.fillStyle = '#ffdcb8';
        fillRoundRect(5, 8, w - 10, 16, 7);

        // 帽子
        ctx.fillStyle = '#ff3b3b';
        fillRoundRect(4, 2, w - 8, 11, 6);
        ctx.fillRect(w - 18, 9, 16, 5);

        // 眼睛
        ctx.fillStyle = '#3a2f52';
        ctx.beginPath();
        ctx.arc(w - 13, 16, 2.2, 0, Math.PI * 2);
        ctx.fill();

        // 胡须
        ctx.fillStyle = '#6b4a2f';
        ctx.beginPath();
        ctx.roundRect(w - 18, 21, 12, 4, 2);
        ctx.fill();

        ctx.restore();
    }

    function drawPopups() {
        ctx.textAlign = 'center';
        ctx.font = 'bold 20px Arial';
        popups.forEach(p => {
            ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 0.9));
            ctx.fillStyle = p.color;
            ctx.fillText(p.text, p.x, p.y);
        });
        ctx.globalAlpha = 1;
    }

    /* ================= HUD / 弹窗 ================= */
    function updateHUD() {
        document.getElementById('hudLevel').textContent = state.levelIndex + 1;
        document.getElementById('hudCoins').textContent = state.coins;
        document.getElementById('hudLives').textContent = state.lives;
        document.getElementById('hudScore').textContent = state.score;
        document.getElementById('hudSkill').textContent = skillCd > 0 ? skillCd.toFixed(1) + 's' : '就绪';
    }

    let overlayAction = null;

    function showOverlay(icon, title, text, btnText, action) {
        document.getElementById('overlayIcon').textContent = icon;
        document.getElementById('overlayTitle').textContent = title;
        document.getElementById('overlayText').textContent = text;
        document.getElementById('overlayBtn').textContent = btnText;
        overlayAction = action;
        document.getElementById('gameOverlay').classList.remove('hidden');
    }

    function hideOverlay() {
        document.getElementById('gameOverlay').classList.add('hidden');
    }

    document.getElementById('overlayBtn').addEventListener('click', () => {
        const act = overlayAction;
        hideOverlay();
        if (act) act();
    });

    const audioBtn = document.getElementById('audioToggle');
    audioBtn.addEventListener('click', () => {
        if (!window.GameAudio) return;
        const muted = window.GameAudio.toggleMute();
        audioBtn.textContent = muted ? '🔇' : '🔊';
    });

    function resetGame() {
        state.lives = 5;
        state.coins = 0;
        state.score = 0;
        state.playing = false;
        loadLevel(0);

        showOverlay('🍄', '像素闯关', '踩小怪、顶金币，抵达终点旗杆！', '开始冒险', () => {
            state.playing = true;
            if (window.GameAudio) {
                window.GameAudio.unlock();
                window.GameAudio.startBgm();
            }
        });
    }

    /* ================= 主循环 ================= */
    let lastTime = 0;

    function frame(ts) {
        const dt = lastTime ? Math.min((ts - lastTime) / 1000, 0.033) : 0;
        lastTime = ts;

        if (state.playing) update(dt);
        draw();

        requestAnimationFrame(frame);
    }

    resetGame(true);
    requestAnimationFrame(frame);
})();
