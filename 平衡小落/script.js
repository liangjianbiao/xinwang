/* ===== 平衡小落 ===== */

(() => {
    'use strict';

    const W = 480;
    const H = 720;
    const BLOCK_W = 112;
    const BLOCK_H = 30;
    const BASE_W = 200;
    const BASE_H = 26;
    const BASE_Y = 612;
    const MAX_RATIO = 0.98;
    const BEST_KEY = 'balance_drop_best';
    const SPAWN_Y = 92;        // 移动积木在屏幕上的固定高度
    const TOP_SCREEN_Y = 214;  // 塔顶在屏幕上的目标高度（超出即整体下移）

    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');

    const hudLayers = document.getElementById('hudLayers');
    const hudScore = document.getElementById('hudScore');
    const hudBest = document.getElementById('hudBest');
    const overlay = document.getElementById('overlay');
    const overlayIcon = document.getElementById('overlayIcon');
    const overlayTitle = document.getElementById('overlayTitle');
    const overlayText = document.getElementById('overlayText');
    const overlayBtn = document.getElementById('overlayBtn');

    const base = { x: (W - BASE_W) / 2, y: BASE_Y, w: BASE_W, h: BASE_H };
    const COLORS = ['#ff9aa2', '#ffd93d', '#8fd6c0', '#a5b4fc', '#f7a8d8', '#ffc78f'];

    const game = {
        phase: 'ready',      // ready | moving | falling | over
        blocks: [],
        current: null,
        score: 0,
        tilt: 0,
        round: 0,
        camY: 0,             // 镜头纵向偏移（世界坐标 -> 屏幕坐标）
        camTarget: 0
    };

    let popups = [];
    let best = parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0;

    function sfx(name) {
        if (window.GameAudio) window.GameAudio.sfx(name);
    }

    function clamp(v, min, max) {
        return v < min ? min : (v > max ? max : v);
    }

    function rnd(a, b) {
        return a + Math.random() * (b - a);
    }

    function rr(x, y, w, h, r) {
        const rad = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(x, y, w, h, rad);
        } else {
            ctx.moveTo(x + rad, y);
            ctx.arcTo(x + w, y, x + w, y + h, rad);
            ctx.arcTo(x + w, y + h, x, y + h, rad);
            ctx.arcTo(x, y + h, x, y, rad);
            ctx.arcTo(x, y, x + w, y, rad);
            ctx.closePath();
        }
    }

    function updateHud() {
        hudLayers.textContent = game.blocks.length;
        hudScore.textContent = game.score;
        hudBest.textContent = best;
    }

    /* ---------- 镜头 ---------- */
    function stackTopWorld() {
        return BASE_Y - game.blocks.length * BLOCK_H;
    }

    // 下一块将要落到的世界坐标
    function nextLandWorld() {
        return BASE_Y - (game.blocks.length + 1) * BLOCK_H;
    }

    // 塔越高，镜头越往下移，让塔顶始终留在屏幕可视区
    function updateCameraTarget() {
        game.camTarget = Math.max(0, TOP_SCREEN_Y - nextLandWorld());
    }

    function showOverlay() {
        overlay.classList.remove('hidden');
    }

    function hideOverlay() {
        overlay.classList.add('hidden');
    }

    /* ---------- 流程 ---------- */
    function start() {
        game.phase = 'moving';
        game.blocks = [];
        game.current = null;
        game.score = 0;
        game.tilt = 0;
        game.round++;
        game.camY = 0;
        game.camTarget = 0;
        popups = [];
        updateHud();
        hideOverlay();
        spawnBlock();
        if (window.GameAudio) {
            window.GameAudio.unlock();
            window.GameAudio.startBgm();
        }
    }

    function spawnBlock() {
        const speed = Math.min(330, 150 + game.blocks.length * 8);
        game.current = {
            x: rnd(14, W - 14 - BLOCK_W),
            y: SPAWN_Y - game.camY,
            w: BLOCK_W,
            h: BLOCK_H,
            vx: speed,
            dir: Math.random() < 0.5 ? -1 : 1,
            vy: 0,
            targetY: 0
        };
        updateCameraTarget();
        game.phase = 'moving';
    }

    function drop() {
        if (game.phase !== 'moving' || !game.current) return;
        game.phase = 'falling';
        game.current.vy = 0;
        game.current.targetY = BASE_Y - (game.blocks.length + 1) * BLOCK_H;
        sfx('click');
    }

    function land() {
        const b = game.current;
        const below = game.blocks.length
            ? game.blocks[game.blocks.length - 1]
            : { x: base.x, w: base.w };

        const overlap = Math.min(b.x + b.w, below.x + below.w) - Math.max(b.x, below.x);
        if (overlap <= 0) {
            game.phase = 'over';
            b.vy = 420;
            const round = game.round;
            setTimeout(() => {
                if (game.round === round) gameOver('miss');
            }, 480);
            return;
        }

        const centerDiff = Math.abs((b.x + b.w / 2) - (below.x + below.w / 2));
        const perfect = centerDiff <= 6;
        game.blocks.push(b);
        game.score += perfect ? 20 : 10;
        updateCameraTarget();

        popups.push({
            x: b.x + b.w / 2,
            y: b.y - 8,
            text: '+' + (perfect ? 20 : 10) + (perfect ? ' 完美' : ''),
            life: 0.9,
            color: perfect ? '#e08a00' : '#3aa675'
        });

        let wsum = 0;
        let msum = 0;
        game.blocks.forEach(s => {
            wsum += s.w;
            msum += (s.x + s.w / 2) * s.w;
        });
        const com = msum / wsum;
        const ratio = (com - (base.x + base.w / 2)) / (base.w / 2);
        game.tilt = clamp(ratio, -1.5, 1.5);

        updateHud();

        if (Math.abs(ratio) > MAX_RATIO) {
            game.phase = 'over';
            sfx('error');
            const round = game.round;
            setTimeout(() => {
                if (game.round === round) gameOver('balance');
            }, 420);
            return;
        }

        sfx(perfect ? 'coin' : 'place');
        game.current = null;
        spawnBlock();
    }

    function gameOver(type) {
        game.phase = 'over';
        if (game.score > best) {
            best = game.score;
            try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) { /* ignore */ }
        }
        updateHud();

        overlayIcon.textContent = type === 'balance' ? '⚖️' : '🕳️';
        overlayTitle.textContent = type === 'balance' ? '重心失衡，塔倒了！' : '积木掉下去了！';
        overlayText.textContent = '本局叠了 ' + game.blocks.length + ' 层，得分 ' + game.score + ' 分。' +
            (type === 'balance' ? '下次注意左右平衡～' : '看准位置再落下～');
        overlayBtn.textContent = '再玩一次';
        showOverlay();
        sfx('lose');
    }

    /* ---------- 更新 ---------- */
    function update(dt) {
        // 镜头平滑跟随塔顶
        if (Math.abs(game.camTarget - game.camY) > 0.4) {
            game.camY += (game.camTarget - game.camY) * Math.min(1, dt * 9);
        } else {
            game.camY = game.camTarget;
        }

        if (game.phase === 'moving' && game.current) {
            const c = game.current;
            c.y = SPAWN_Y - game.camY;   // 屏幕上高度固定，不随镜头漂移
            c.x += c.vx * c.dir * dt;
            const min = 12;
            const max = W - 12 - c.w;
            if (c.x <= min) { c.x = min; c.dir = 1; }
            if (c.x >= max) { c.x = max; c.dir = -1; }
        } else if (game.phase === 'falling' && game.current) {
            const c = game.current;
            c.vy += 3200 * dt;
            c.y += c.vy * dt;
            if (c.y >= c.targetY) {
                c.y = c.targetY;
                land();
            }
        } else if (game.phase === 'over' && game.current && game.current.vy > 0) {
            const c = game.current;
            c.vy += 2400 * dt;
            c.y += c.vy * dt;
        }

        popups = popups.filter(p => {
            p.life -= dt;
            p.y -= 42 * dt;
            return p.life > 0;
        });
    }

    /* ---------- 绘制 ---------- */
    function drawCloud(x, y, s) {
        ctx.save();
        ctx.globalAlpha = 0.75;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(x, y, 18 * s, 0, Math.PI * 2);
        ctx.arc(x + 20 * s, y - 8 * s, 22 * s, 0, Math.PI * 2);
        ctx.arc(x + 44 * s, y, 16 * s, 0, Math.PI * 2);
        ctx.rect(x - 4 * s, y, 52 * s, 16 * s);
        ctx.fill();
        ctx.restore();
    }

    function drawSky() {
        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#ffe4cf');
        sky.addColorStop(0.5, '#e9edff');
        sky.addColorStop(1, '#f8f1ff');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        ctx.fillStyle = 'rgba(255, 205, 130, 0.9)';
        ctx.beginPath();
        ctx.arc(392, 92, 34, 0, Math.PI * 2);
        ctx.fill();

        drawCloud(56, 132, 1);
        drawCloud(330, 196, 0.78);
        drawCloud(190, 64, 0.6);

        // 远山
        ctx.fillStyle = 'rgba(173, 184, 235, 0.46)';
        ctx.beginPath();
        ctx.moveTo(0, 610);
        ctx.quadraticCurveTo(90, 520, 200, 596);
        ctx.quadraticCurveTo(300, 528, 480, 604);
        ctx.lineTo(480, 720);
        ctx.lineTo(0, 720);
        ctx.closePath();
        ctx.fill();

        // 地面
        ctx.fillStyle = '#f1e6d8';
        ctx.fillRect(0, 648, W, H - 648);
    }

    function drawBase() {
        ctx.save();
        ctx.fillStyle = 'rgba(96, 76, 128, 0.16)';
        ctx.beginPath();
        ctx.ellipse(base.x + base.w / 2, base.y + base.h + 14, base.w / 2 + 16, 12, 0, 0, Math.PI * 2);
        ctx.fill();

        const g = ctx.createLinearGradient(0, base.y, 0, base.y + base.h);
        g.addColorStop(0, '#9a86c7');
        g.addColorStop(1, '#6f5f9e');
        ctx.fillStyle = g;
        rr(base.x, base.y, base.w, base.h, 9);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
        rr(base.x + 10, base.y + 4, base.w - 20, 5, 3);
        ctx.fill();
        ctx.restore();
    }

    function drawBlock(b, index, isMoving) {
        const color = COLORS[index % COLORS.length];
        ctx.save();
        ctx.shadowColor = 'rgba(80, 60, 120, 0.2)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 4;

        const g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
        g.addColorStop(0, color);
        g.addColorStop(1, 'rgba(255,255,255,0.65)');
        ctx.fillStyle = g;
        rr(b.x, b.y, b.w, b.h, 8);
        ctx.fill();

        ctx.shadowColor = 'transparent';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        rr(b.x + 9, b.y + 4, b.w - 18, 4, 2);
        ctx.fill();

        if (isMoving) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
            ctx.lineWidth = 2.5;
            rr(b.x, b.y, b.w, b.h, 8);
            ctx.stroke();
        }

        // 小表情
        const cx = b.x + b.w / 2;
        const cy = b.y + b.h / 2 + 2;
        ctx.fillStyle = 'rgba(63, 50, 96, 0.72)';
        ctx.beginPath();
        ctx.arc(cx - 11, cy - 4, 2.4, 0, Math.PI * 2);
        ctx.arc(cx + 11, cy - 4, 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(63, 50, 96, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy + 1, 7, 0.18 * Math.PI, 0.82 * Math.PI);
        ctx.stroke();

        ctx.restore();
    }

    function drawGuide() {
        if (game.phase !== 'moving' || !game.current) return;
        const c = game.current;
        ctx.save();
        ctx.setLineDash([6, 8]);
        ctx.strokeStyle = 'rgba(90, 80, 140, 0.28)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(c.x + c.w / 2, c.y + c.h);
        ctx.lineTo(c.x + c.w / 2, stackTopWorld());
        ctx.stroke();
        ctx.restore();
    }

    function drawBalanceMeter() {
        const cx = W / 2;
        const y = 692;
        const half = 110;

        ctx.save();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
        rr(cx - half, y - 7, half * 2, 14, 7);
        ctx.fill();

        ctx.fillStyle = 'rgba(58, 166, 117, 0.28)';
        rr(cx - 100, y - 7, 200, 14, 7);
        ctx.fill();

        let ratio = 0;
        if (game.blocks.length) {
            let wsum = 0;
            let msum = 0;
            game.blocks.forEach(s => {
                wsum += s.w;
                msum += (s.x + s.w / 2) * s.w;
            });
            ratio = (msum / wsum - (base.x + base.w / 2)) / (base.w / 2);
        }
        const mx = cx + clamp(ratio, -1.2, 1.2) * 100;
        ctx.fillStyle = Math.abs(ratio) > MAX_RATIO ? '#d64545' : '#5b5bd6';
        ctx.beginPath();
        ctx.moveTo(mx, y - 14);
        ctx.lineTo(mx + 7, y - 4);
        ctx.lineTo(mx - 7, y - 4);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#8d87a8';
        ctx.font = '700 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('重心', cx - 138, y + 4);
        ctx.restore();
    }

    function drawPopups() {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.font = '800 15px system-ui, sans-serif';
        popups.forEach(p => {
            ctx.globalAlpha = Math.min(1, p.life * 1.6);
            ctx.fillStyle = p.color;
            ctx.fillText(p.text, p.x, p.y);
        });
        ctx.restore();
    }

    function draw() {
        drawSky();

        // 世界层：跟随镜头上下移动
        ctx.save();
        ctx.translate(0, game.camY);

        drawGuide();
        drawBase();

        ctx.save();
        // 高塔会让底座滚出画面，改用塔身中点作为倾斜轴心，避免塔顶甩出屏幕
        const px = base.x + base.w / 2;
        const py = (stackTopWorld() + BASE_Y) / 2;
        ctx.translate(px, py);
        ctx.rotate(clamp(game.tilt, -1.2, 1.2) * 0.1);
        ctx.translate(-px, -py);
        game.blocks.forEach((b, i) => drawBlock(b, i, false));
        if (game.current && (game.phase === 'falling' || game.phase === 'over')) {
            drawBlock(game.current, game.blocks.length, false);
        }
        ctx.restore();

        if (game.phase === 'moving' && game.current) {
            drawBlock(game.current, game.blocks.length, true);
        }

        drawPopups();
        ctx.restore();

        // 屏幕层：重心条固定在画面底部
        drawBalanceMeter();
    }

    /* ---------- 输入与循环 ---------- */
    canvas.addEventListener('pointerdown', e => {
        e.preventDefault();
        drop();
    });

    window.addEventListener('keydown', e => {
        if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') {
            e.preventDefault();
            drop();
        }
    });

    overlayBtn.addEventListener('click', () => {
        sfx('click');
        start();
    });

    let last = performance.now();
    function loop(now) {
        const dt = Math.min(0.033, (now - last) / 1000);
        last = now;
        update(dt);
        draw();
        requestAnimationFrame(loop);
    }

    updateHud();
    requestAnimationFrame(loop);
})();
