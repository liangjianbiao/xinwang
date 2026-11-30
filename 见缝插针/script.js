/* ===== 见缝插针 ===== */

(() => {
    'use strict';

    const W = 480;
    const H = 720;
    const CX = W / 2;
    const CY = 300;
    const R = 64;
    const NEEDLE_LEN = 46;
    const HIT_TOLERANCE = 0.16;

    const PALETTE = ['#ffd93d', '#ff8fb1', '#7ee0b8', '#8fb8ff', '#c9a2ff', '#ffb26b'];

    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');

    const state = {
        level: 1,
        score: 0,
        best: Number(localStorage.getItem('needleBest') || 0),
        remaining: 0,
        stuck: [],
        ballAngle: 0,
        speed: 1,
        dir: 1,
        color: PALETTE[0],
        phase: 'idle',
        flying: null,
        loaded: true,
        loadTimer: 0,
        flash: 0,
        shake: 0,
        time: 0
    };

    const stars = Array.from({ length: 56 }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        s: Math.random() < 0.75 ? 2 : 3,
        phase: Math.random() * Math.PI * 2
    }));

    /* ---------- 工具 ---------- */
    function norm(a) {
        const t = Math.PI * 2;
        return ((a % t) + t) % t;
    }

    function angDist(a, b) {
        let d = Math.abs(norm(a) - norm(b));
        if (d > Math.PI) d = Math.PI * 2 - d;
        return d;
    }

    function sfx(name) {
        if (window.GameAudio) window.GameAudio.sfx(name);
    }

    /* ---------- 关卡 ---------- */
    function levelConfig(lv) {
        return {
            needles: 4 + Math.min(lv, 8),
            speed: 0.9 + (lv - 1) * 0.16,
            dir: lv % 2 === 1 ? 1 : -1,
            pins: Math.floor((lv - 1) / 2),
            color: PALETTE[(lv - 1) % PALETTE.length]
        };
    }

    function startLevel(lv) {
        const cfg = levelConfig(lv);
        state.level = lv;
        state.speed = cfg.speed;
        state.dir = cfg.dir;
        state.color = cfg.color;
        state.remaining = cfg.needles;
        state.ballAngle = 0;
        state.flying = null;
        state.loaded = true;
        state.loadTimer = 0;
        state.flash = 0;
        state.shake = 0;
        state.phase = 'playing';

        state.stuck = [];
        let tries = 0;
        while (state.stuck.length < cfg.pins && tries < 200) {
            tries++;
            const theta = Math.random() * Math.PI * 2;
            if (angDist(theta, Math.PI / 2) < 0.5) continue;
            if (state.stuck.some(s => angDist(s.theta, theta) < 0.55)) continue;
            state.stuck.push({ theta, len: NEEDLE_LEN });
        }

        hideOverlay();
        updateHUD();
    }

    /* ---------- 发射 ---------- */
    function fire() {
        if (state.phase !== 'playing') return;
        if (!state.loaded || state.flying) return;
        state.loaded = false;
        state.flying = { y: H - 118 };
        sfx('shoot');
    }

    function stick() {
        state.flying = null;
        const theta = norm(Math.PI / 2 - state.ballAngle);

        let min = Math.PI;
        state.stuck.forEach(s => {
            min = Math.min(min, angDist(theta, s.theta));
        });

        if (min < HIT_TOLERANCE) {
            state.phase = 'fail';
            state.flash = 1;
            state.shake = 1;
            sfx('fail');
            saveBest();
            setTimeout(() => {
                if (state.phase === 'fail') {
                    showOverlay('💥', '撞到针了！', '分数 ' + state.score + ' · 再试一次吧', '重试本关', () => {
                        startLevel(state.level);
                    });
                }
            }, 420);
            return;
        }

        state.stuck.push({ theta, len: NEEDLE_LEN });
        state.remaining--;
        state.score += 5;
        state.shake = Math.max(state.shake, 0.35);
        sfx('stick');
        updateHUD();

        if (state.remaining <= 0) {
            state.phase = 'clear';
            state.score += 50;
            saveBest();
            updateHUD();
            sfx('clear');
            setTimeout(() => {
                if (state.phase === 'clear') {
                    showOverlay('🎉', '过关！', '第 ' + state.level + ' 关完成 · 得分 ' + state.score, '下一关 →', () => {
                        startLevel(state.level + 1);
                    });
                }
            }, 360);
        } else {
            state.loaded = false;
            state.loadTimer = 0.16;
        }
    }

    function saveBest() {
        if (state.score > state.best) {
            state.best = state.score;
            localStorage.setItem('needleBest', String(state.best));
            updateHUD();
        }
    }

    /* ---------- 更新 ---------- */
    function update(dt) {
        state.time += dt;

        if (state.phase === 'playing' || state.phase === 'clear') {
            state.ballAngle = norm(state.ballAngle + state.dir * state.speed * dt);
        }

        if (state.phase === 'playing') {
            if (state.flying) {
                state.flying.y -= 1500 * dt;
                if (state.flying.y <= CY + R) {
                    stick();
                }
            }
            if (!state.loaded && !state.flying && state.remaining > 0) {
                state.loadTimer -= dt;
                if (state.loadTimer <= 0) state.loaded = true;
            }
        }

        if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 2.2);
        if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2.4);
    }

    /* ---------- 绘制 ---------- */
    function draw() {
        // 背景
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#101a33');
        bg.addColorStop(0.6, '#182546');
        bg.addColorStop(1, '#0e1730');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // 像素星星
        stars.forEach(st => {
            const tw = 0.45 + 0.55 * Math.abs(Math.sin(state.time * 1.6 + st.phase));
            ctx.fillStyle = 'rgba(255, 255, 255, ' + tw.toFixed(2) + ')';
            ctx.fillRect(st.x, st.y, st.s, st.s);
        });

        ctx.save();
        if (state.shake > 0) {
            const amp = state.shake * 8;
            ctx.translate((Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp);
        }

        drawPedestal();
        drawStuckNeedles();
        drawBall();
        drawActiveNeedle();

        ctx.restore();

        if (state.flash > 0) {
            ctx.fillStyle = 'rgba(255, 70, 90, ' + (state.flash * 0.35).toFixed(3) + ')';
            ctx.fillRect(0, 0, W, H);
        }
    }

    function drawPedestal() {
        ctx.fillStyle = '#2c3a63';
        ctx.fillRect(CX - 78, H - 54, 156, 14);
        ctx.fillStyle = '#3d5188';
        ctx.fillRect(CX - 60, H - 70, 120, 16);
        ctx.fillStyle = '#223054';
        ctx.fillRect(CX - 78, H - 40, 156, 10);
    }

    function drawStuckNeedles() {
        state.stuck.forEach(s => {
            const a = state.ballAngle + s.theta;
            const cos = Math.cos(a);
            const sin = Math.sin(a);
            const x1 = CX + cos * (R - 8);
            const y1 = CY + sin * (R - 8);
            const x2 = CX + cos * (R + s.len);
            const y2 = CY + sin * (R + s.len);

            // 针杆
            ctx.strokeStyle = '#e8ecf7';
            ctx.lineWidth = 5;
            ctx.lineCap = 'butt';
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();

            // 针尖
            ctx.fillStyle = '#ff4d6d';
            ctx.beginPath();
            ctx.arc(x2, y2, 5, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    function drawBall() {
        // 外圈光晕
        ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.beginPath();
        ctx.arc(CX, CY, R + 16, 0, Math.PI * 2);
        ctx.fill();

        // 球体
        ctx.fillStyle = state.color;
        ctx.beginPath();
        ctx.arc(CX, CY, R, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 7;
        ctx.strokeStyle = '#1b1630';
        ctx.stroke();

        // 旋转标记
        for (let i = 0; i < 4; i++) {
            const a = state.ballAngle + i * Math.PI / 2 + Math.PI / 4;
            const x = CX + Math.cos(a) * (R - 16);
            const y = CY + Math.sin(a) * (R - 16);
            ctx.fillStyle = 'rgba(27, 22, 48, 0.16)';
            ctx.fillRect(x - 4, y - 4, 8, 8);
        }

        // 眼睛
        ctx.fillStyle = '#1b1630';
        ctx.beginPath();
        ctx.arc(CX - 20, CY - 26, 6, 0, Math.PI * 2);
        ctx.arc(CX + 20, CY - 26, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(CX - 22, CY - 28, 2.2, 0, Math.PI * 2);
        ctx.arc(CX + 18, CY - 28, 2.2, 0, Math.PI * 2);
        ctx.fill();

        // 剩余数字
        ctx.fillStyle = '#1b1630';
        ctx.font = 'bold 40px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(Math.max(0, state.remaining)), CX, CY + 16);
    }

    function drawActiveNeedle() {
        if (state.flying) {
            drawNeedleAt(CX, state.flying.y);
            return;
        }
        if (state.loaded) {
            drawNeedleAt(CX, H - 116);
        }
    }

    function drawNeedleAt(x, tipY) {
        ctx.strokeStyle = '#e8ecf7';
        ctx.lineWidth = 5;
        ctx.lineCap = 'butt';
        ctx.beginPath();
        ctx.moveTo(x, tipY);
        ctx.lineTo(x, tipY + NEEDLE_LEN);
        ctx.stroke();

        ctx.fillStyle = '#ff4d6d';
        ctx.beginPath();
        ctx.arc(x, tipY - 3, 5, 0, Math.PI * 2);
        ctx.fill();
    }

    /* ---------- HUD / 弹窗 ---------- */
    function updateHUD() {
        document.getElementById('hudLevel').textContent = state.level;
        document.getElementById('hudLeft').textContent = Math.max(0, state.remaining);
        document.getElementById('hudScore').textContent = state.score;
        document.getElementById('hudBest').textContent = state.best;
    }

    let overlayAction = null;

    function showOverlay(icon, title, text, btnText, action) {
        document.getElementById('overlayIcon').textContent = icon;
        document.getElementById('overlayTitle').textContent = title;
        document.getElementById('overlayText').textContent = text;
        document.getElementById('overlayBtn').textContent = btnText;
        overlayAction = action;
        document.getElementById('overlay').classList.remove('hidden');
    }

    function hideOverlay() {
        document.getElementById('overlay').classList.add('hidden');
    }

    document.getElementById('overlayBtn').addEventListener('click', () => {
        const act = overlayAction;
        hideOverlay();
        if (act) act();
    });

    /* ---------- 输入 ---------- */
    canvas.addEventListener('pointerdown', e => {
        e.preventDefault();
        fire();
    });

    window.addEventListener('keydown', e => {
        if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            fire();
        }
    });

    const audioBtn = document.getElementById('audioToggle');
    audioBtn.addEventListener('click', () => {
        if (!window.GameAudio) return;
        const muted = window.GameAudio.toggleMute();
        audioBtn.textContent = muted ? '🔇' : '🔊';
    });

    /* ---------- 主循环 ---------- */
    let last = 0;
    function frame(ts) {
        const dt = last ? Math.min((ts - last) / 1000, 0.033) : 0;
        last = ts;
        if (dt) update(dt);
        draw();
        requestAnimationFrame(frame);
    }

    /* ---------- 初始化 ---------- */
    updateHUD();
    showOverlay('📌', '见缝插针', '点击画面发射针，插满小球就过关', '开始游戏', () => {
        state.score = 0;
        updateHUD();
        if (window.GameAudio) {
            window.GameAudio.unlock();
            window.GameAudio.startBgm();
        }
        startLevel(1);
    });

    requestAnimationFrame(frame);
})();
