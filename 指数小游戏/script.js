/* ===== 指数小游戏（指数增长动态展示 + 翻倍竞猜）===== */

(() => {
    'use strict';

    const BEST_KEY = 'expo_game_best';
    const STEP_MS = 480;          // 1× 速度下每步毫秒数
    const WIN_LEN = 100;          // 线性模式下显示最近多少步
    const HIST_MAX = 1200;
    const LAB_MAX_STEPS = 800;
    const LAB_MAX_VALUE = 1e12;

    const LEVELS = [
        { r: 0.5,  target: 64, speed: 1 },
        { r: 0.2,  target: 64, speed: 2 },
        { r: 0.1,  target: 64, speed: 4 },
        { r: 0.05, target: 64, speed: 8 },
        { r: 0.02, target: 32, speed: 8 },
        { r: 0.01, target: 32, speed: 8 }
    ];

    const $ = id => document.getElementById(id);

    const canvas = $('chart');
    const ctx = canvas.getContext('2d');

    const hudMode = $('hudMode');
    const hudScore = $('hudScore');
    const hudBest = $('hudBest');
    const curValue = $('curValue');
    const curMulti = $('curMulti');
    const curStep = $('curStep');

    const labPanel = $('labPanel');
    const chalPanel = $('chalPanel');
    const labRun = $('labRun');
    const labReset = $('labReset');
    const chalRun = $('chalRun');
    const chalStop = $('chalStop');
    const guessBtn = $('guessBtn');
    const chalInfo = $('chalInfo');
    const chalBar = $('chalBar');

    const overlay = $('overlay');
    const overlayIcon = $('overlayIcon');
    const overlayTitle = $('overlayTitle');
    const overlayText = $('overlayText');
    const overlayBtn = $('overlayBtn');

    const guessOverlay = $('guessOverlay');
    const guessText = $('guessText');
    const guessOpts = $('guessOpts');
    const guessCancel = $('guessCancel');

    const toastEl = $('expoToast');

    /* 互动玩法 DOM */
    const interactPanel = $('interactPanel');
    const valuePanel = document.querySelector('.expo-value-panel');
    const igViews = {
        tap: $('igTap'),
        timing: $('igTiming'),
        race: $('igRace')
    };
    const tapZone = $('tapZone');
    const tapBig = $('tapBig');
    const tapClicks = $('tapClicks');
    const tapMulti = $('tapMulti');
    const cmpN = $('cmpN');
    const tapReset = $('tapReset');

    const tRound = $('tRound');
    const tScore = $('tScore');
    const tBand = $('tBand');
    const tCursor = $('tCursor');
    const tValue = $('tValue');
    const tGoal = $('tGoal');
    const tStopBtn = $('tStopBtn');

    const raceCanvas = $('raceCanvas');
    const raceCtx = raceCanvas.getContext('2d');
    const raceInfo = $('raceInfo');
    const raceStart = $('raceStart');
    const raceAgain = $('raceAgain');

    const state = {
        tab: 'lab',
        running: false,
        timer: null,
        r: 0.01,
        speed: 1,
        scale: 'linear',
        value: 1,
        step: 0,
        history: [1],
        dropped: 0,
        nextDouble: 2,
        nextTen: 10,
        score: 0,
        level: 1,
        target: 64,
        guess: null
    };

    let best = parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0;
    let toastTimer = null;

    function sfx(name) {
        if (window.GameAudio) window.GameAudio.sfx(name);
    }

    /* ---------- 格式化 ---------- */
    function fmtNum(v) {
        if (v >= 1e16) return (v / 1e16).toFixed(2) + '亿亿';
        if (v >= 1e12) return (v / 1e12).toFixed(2) + '万亿';
        if (v >= 1e8) return (v / 1e8).toFixed(2) + '亿';
        if (v >= 1e4) return (v / 1e4).toFixed(2) + '万';
        if (v >= 100) return String(Math.round(v));
        return String(Math.round(v * 100) / 100);
    }

    function trimZeros(s) {
        return s.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
    }

    function fmtValue(v) {
        if (v < 1000) {
            const s = v >= 100 ? v.toFixed(1) : v >= 10 ? v.toFixed(2) : v.toFixed(6);
            return trimZeros(s);
        }
        return fmtNum(v);
    }

    function fmtMulti(v) {
        if (v < 100) return '×' + trimZeros(v.toFixed(2));
        return '×' + fmtNum(Math.round(v));
    }

    function toast(text) {
        toastEl.textContent = text;
        toastEl.classList.add('show');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1700);
    }

    /* ---------- 增长核心 ---------- */
    function intervalMs() {
        return STEP_MS / state.speed;
    }

    function startTimer() {
        stopTimer();
        state.timer = setInterval(step, intervalMs());
    }

    function stopTimer() {
        if (state.timer) {
            clearInterval(state.timer);
            state.timer = null;
        }
    }

    function resetRun() {
        state.value = 1;
        state.step = 0;
        state.history = [1];
        state.dropped = 0;
        state.nextDouble = 2;
        state.nextTen = 10;
        state.guess = null;
        updateValuePanel();
        drawChart();
    }

    function setRunning(on) {
        state.running = on;
        if (on) startTimer(); else stopTimer();
        labRun.textContent = on ? '⏸ 暂停' : '▶ 开始增长';
        labRun.classList.toggle('running', on);
        updateChalButtons();
    }

    function step() {
        state.value *= (1 + state.r);
        state.step++;
        state.history.push(state.value);
        if (state.history.length > HIST_MAX) {
            state.history.shift();
            state.dropped++;
        }

        while (state.value >= state.nextDouble * 2 * (1 - 1e-9)) {
            state.nextDouble *= 2;
            toast('🎉 翻倍 ' + fmtMulti(state.nextDouble) + '！');
            sfx('coin');
        }
        while (state.value >= state.nextTen * 10 * (1 - 1e-9)) {
            state.nextTen *= 10;
            toast('💥 突破 ' + fmtNum(state.nextTen) + ' 倍！');
            sfx('clear');
        }

        updateValuePanel();
        drawChart();

        if (state.tab === 'challenge') {
            updateChalBar();
            resolveGuess();
            if (state.value >= state.target) {
                levelComplete();
            }
        } else if (state.step >= LAB_MAX_STEPS || state.value >= LAB_MAX_VALUE) {
            setRunning(false);
            toast('演示到顶啦，点「重置」再来一轮');
        }
    }

    function updateValuePanel() {
        curValue.textContent = fmtValue(state.value);
        curMulti.textContent = fmtMulti(state.value);
        if (state.tab === 'lab') {
            curStep.textContent = '第 ' + state.step + ' 步 · 每步 ×' + trimZeros((1 + state.r).toFixed(6)) + '（+' + Math.round(state.r * 100) + '%）';
        } else {
            curStep.textContent = '第 ' + state.step + ' 步 · 目标 ' + fmtMulti(state.target);
        }
        hudScore.textContent = state.score;
        hudBest.textContent = Math.max(best, state.score);
    }

    /* ---------- 标签页 ---------- */
    function switchTab(tab) {
        if (state.tab === tab) return;
        setRunning(false);
        stopInteract();
        state.tab = tab;
        document.querySelectorAll('.expo-tab').forEach(b => {
            b.classList.toggle('active', b.dataset.tab === tab);
        });
        labPanel.classList.toggle('hidden', tab !== 'lab');
        chalPanel.classList.toggle('hidden', tab !== 'challenge');
        interactPanel.classList.toggle('hidden', tab !== 'interact');
        canvas.style.display = tab === 'interact' ? 'none' : 'block';
        valuePanel.style.display = tab === 'interact' ? 'none' : 'flex';

        if (tab === 'challenge') {
            loadLevel(state.level);
        } else if (tab === 'interact') {
            hudMode.textContent = '🎮 互动玩法';
            activateIg(igMode);
        } else {
            state.r = 0.01;
            state.speed = 1;
            hudMode.textContent = '🧪 实验室';
            resetRun();
            syncControls();
        }
    }

    /* ---------- 挑战关卡 ---------- */
    function loadLevel(level) {
        state.level = level;
        const cfg = LEVELS[level - 1];
        state.r = cfg.r;
        state.speed = cfg.speed;
        state.target = cfg.target;
        state.guess = null;
        chalInfo.textContent = '第 ' + level + ' 关 · 增长率 ' + Math.round(cfg.r * 100) + '% · 目标 ' + fmtMulti(cfg.target);
        hudMode.textContent = '🎯 第 ' + level + ' 关';
        chalBar.style.width = '0%';
        resetRun();
        syncControls();
        updateChalButtons();
    }

    function updateChalBar() {
        const pct = Math.min(100, state.value / state.target * 100);
        chalBar.style.width = pct.toFixed(1) + '%';
    }

    function updateChalButtons() {
        chalRun.textContent = state.running ? '⏸ 暂停' : (state.step > 0 && state.value < state.target ? '▶ 继续挑战' : '▶ 开始挑战');
        guessBtn.classList.toggle('pending', !!state.guess || !state.running);
    }

    function levelComplete() {
        setRunning(false);
        state.score += 50;
        saveBest();
        updateValuePanel();
        sfx('win');

        if (state.level < LEVELS.length) {
            overlay.dataset.mode = 'win';
            overlayIcon.textContent = '🎊';
            overlayTitle.textContent = '第 ' + state.level + ' 关完成！';
            overlayText.textContent = '增长率 ' + Math.round(state.r * 100) + '% 时，涨到 ' + fmtMulti(state.target) +
                ' 只用了 ' + state.step + ' 步。当前总分 ' + state.score + '。';
            overlayBtn.textContent = '进入第 ' + (state.level + 1) + ' 关';
        } else {
            overlay.dataset.mode = 'final';
            overlayIcon.textContent = '🏆';
            overlayTitle.textContent = '全部通关！';
            overlayText.textContent = '你见证了 1% 的慢增长也能冲上 ' + fmtMulti(state.target) +
                '！总分 ' + state.score + '，最高 ' + best + '。';
            overlayBtn.textContent = '再玩一轮';
        }
        overlay.classList.remove('hidden');
    }

    function saveBest() {
        if (state.score > best) {
            best = state.score;
            try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) { /* ignore */ }
        }
    }

    /* ---------- 翻倍竞猜 ---------- */
    function doublingSteps(r) {
        return Math.ceil(Math.log(2) / Math.log(1 + r));
    }

    function openGuess() {
        if (!state.running || state.guess) return;
        const correct = doublingSteps(state.r);
        const opts = new Set([correct]);
        [0.6, 0.8, 1.3, 1.7].forEach(k => {
            if (opts.size < 4) {
                const c = Math.max(1, Math.round(correct * k));
                if (c !== correct) opts.add(c);
            }
        });
        let filler = 1;
        while (opts.size < 4) {
            if (!opts.has(filler) && filler !== correct) opts.add(filler);
            filler++;
        }
        const arr = Array.from(opts).sort(() => Math.random() - 0.5);

        guessText.textContent = '当前 ' + fmtMulti(state.value) + '。从这一步起，再过多少步会翻倍（达到 2 倍）？';
        guessOpts.innerHTML = '';
        arr.forEach(n => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'guess-opt';
            btn.textContent = n + ' 步';
            btn.addEventListener('click', () => makeGuess(n));
            guessOpts.appendChild(btn);
        });
        guessOverlay.classList.remove('hidden');
        sfx('select');
    }

    function makeGuess(n) {
        guessOverlay.classList.add('hidden');
        state.guess = { base: state.value, atStep: state.step, chosen: n };
        updateChalButtons();
        toast('竞猜成功！翻倍那一刻见分晓～');
        sfx('place');
    }

    function resolveGuess() {
        const g = state.guess;
        if (!g) return;
        if (state.value < g.base * 2 * (1 - 1e-9)) return;

        const actual = state.step - g.atStep;
        const diff = Math.abs(g.chosen - actual);
        let gain = 0;
        let msg;
        if (diff === 0) {
            gain = 100;
            msg = '🎯 完全命中！正好 ' + actual + ' 步翻倍 +100';
            sfx('win');
        } else if (diff <= Math.max(1, Math.round(actual * 0.1))) {
            gain = 60;
            msg = '🔥 很接近！正确是 ' + actual + ' 步 +60';
            sfx('clear');
        } else if (diff <= Math.round(actual * 0.25)) {
            gain = 30;
            msg = '👍 方向对了！正确是 ' + actual + ' 步 +30';
            sfx('match');
        } else {
            msg = '😅 正确答案是 ' + actual + ' 步，再接再厉！';
            sfx('error');
        }

        state.score += gain;
        saveBest();
        state.guess = null;
        toast(msg);
        updateValuePanel();
        updateChalButtons();
    }

    /* ---------- 图表 ---------- */
    function hexRgb(h) {
        return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    }

    function mixColor(a, b, t) {
        const A = hexRgb(a);
        const B = hexRgb(b);
        return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')';
    }

    function drawChart() {
        const W = canvas.width;
        const H = canvas.height;
        const pad = { l: 58, r: 14, t: 14, b: 30 };
        const pw = W - pad.l - pad.r;
        const ph = H - pad.t - pad.b;

        ctx.clearRect(0, 0, W, H);
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#fff9f0');
        bg.addColorStop(1, '#f2effe');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        ctx.strokeStyle = 'rgba(91, 91, 214, 0.12)';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
            const y = pad.t + ph * i / 4;
            ctx.beginPath();
            ctx.moveTo(pad.l, y);
            ctx.lineTo(W - pad.r, y);
            ctx.stroke();
        }

        if (state.scale === 'log') {
            drawLog(pad, pw, ph, W, H);
        } else {
            drawLinear(pad, pw, ph, W, H);
        }
    }

    function drawLinear(pad, pw, ph, W, H) {
        const data = state.history.slice(-WIN_LEN);
        const isChal = state.tab === 'challenge';
        let ymax = Math.max(2, ...data);
        if (isChal) ymax = Math.max(ymax, state.target);
        ymax *= 1.08;
        const startStep = state.dropped + (state.history.length - data.length);

        ctx.fillStyle = '#8d87a8';
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'right';
        for (let i = 0; i <= 4; i++) {
            const v = ymax * (1 - i / 4);
            ctx.fillText(fmtNum(v), pad.l - 6, pad.t + ph * i / 4 + 4);
        }
        ctx.textAlign = 'center';
        for (let i = 0; i <= 4; i++) {
            const s = data.length > 1
                ? Math.round(startStep + (data.length - 1) * i / 4)
                : startStep;
            ctx.fillText('第' + s + '步', pad.l + pw * i / 4, H - 8);
        }

        const bw = pw / Math.max(1, data.length);
        data.forEach((v, i) => {
            const h = Math.max(2, v / ymax * ph);
            const x = pad.l + i * bw;
            const y = pad.t + ph - h;
            ctx.fillStyle = mixColor('#5b5bd6', '#ff9f43', Math.min(1, v / ymax) * 0.9);
            ctx.fillRect(x + bw * 0.12, y, Math.max(1, bw * 0.76), h);
        });

        if (isChal && state.target <= ymax) {
            drawTargetLine(pad, pw, pad.t + ph - state.target / ymax * ph);
        }
    }

    function drawLog(pad, pw, ph, W, H) {
        const data = state.history;
        if (!data.length) return;
        const isChal = state.tab === 'challenge';
        const maxV = Math.max(data[data.length - 1], isChal ? state.target : 2, 2);
        const yMax = Math.log10(maxV) + 0.15;
        const n = data.length;
        const xStep = n > 1 ? pw / (n - 1) : pw;

        ctx.font = '11px sans-serif';
        ctx.textAlign = 'right';
        for (let p = 0; p <= yMax; p++) {
            const y = pad.t + ph - (p / yMax) * ph;
            if (p > 0) {
                ctx.strokeStyle = 'rgba(232, 90, 138, 0.28)';
                ctx.setLineDash([4, 4]);
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(pad.l, y);
                ctx.lineTo(pad.l + pw, y);
                ctx.stroke();
                ctx.setLineDash([]);
            }
            ctx.fillStyle = '#8d87a8';
            ctx.fillText(fmtNum(Math.pow(10, p)), pad.l - 6, y + 4);
        }

        ctx.textAlign = 'center';
        ctx.fillStyle = '#8d87a8';
        for (let i = 0; i <= 4; i++) {
            const s = n > 1 ? Math.round(state.dropped + (n - 1) * i / 4) : state.dropped;
            ctx.fillText('第' + s + '步', pad.l + pw * i / 4, H - 8);
        }

        // 面积
        ctx.beginPath();
        data.forEach((v, i) => {
            const x = pad.l + i * xStep;
            const y = pad.t + ph - (Math.log10(Math.max(v, 1)) / yMax) * ph;
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.lineTo(pad.l + (n - 1) * xStep, pad.t + ph);
        ctx.lineTo(pad.l, pad.t + ph);
        ctx.closePath();
        ctx.fillStyle = 'rgba(91, 91, 214, 0.14)';
        ctx.fill();

        // 折线
        ctx.beginPath();
        data.forEach((v, i) => {
            const x = pad.l + i * xStep;
            const y = pad.t + ph - (Math.log10(Math.max(v, 1)) / yMax) * ph;
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.strokeStyle = '#5b5bd6';
        ctx.lineWidth = 3;
        ctx.lineJoin = 'round';
        ctx.stroke();

        if (isChal) {
            drawTargetLine(pad, pw, pad.t + ph - (Math.log10(state.target) / yMax) * ph);
        }

        // 当前点
        const lastX = pad.l + (n - 1) * xStep;
        const lastY = pad.t + ph - (Math.log10(Math.max(data[n - 1], 1)) / yMax) * ph;
        ctx.beginPath();
        ctx.arc(lastX, lastY, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#ff9f43';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    function drawTargetLine(pad, pw, y) {
        ctx.strokeStyle = '#e85a8a';
        ctx.setLineDash([6, 5]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pad.l, y);
        ctx.lineTo(pad.l + pw, y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#e85a8a';
        ctx.textAlign = 'left';
        ctx.fillText('目标 ' + fmtMulti(state.target), pad.l + 4, y - 4);
    }

    /* ---------- 控件事件 ---------- */
    document.querySelectorAll('.expo-tab').forEach(b => {
        b.addEventListener('click', () => {
            sfx('click');
            switchTab(b.dataset.tab);
        });
    });

    document.querySelectorAll('.rate-btn').forEach(b => {
        b.addEventListener('click', () => {
            state.r = parseFloat(b.dataset.r);
            syncControls();
            sfx('select');
            updateValuePanel();
        });
    });

    document.querySelectorAll('.speed-btn').forEach(b => {
        b.addEventListener('click', () => {
            state.speed = parseInt(b.dataset.s, 10);
            if (state.running) startTimer();
            syncControls();
            sfx('select');
        });
    });

    document.querySelectorAll('.scale-btn').forEach(b => {
        b.addEventListener('click', () => {
            state.scale = b.dataset.scale;
            syncControls();
            sfx('select');
            drawChart();
        });
    });

    labRun.addEventListener('click', () => {
        sfx('click');
        unlockAudio();
        setRunning(!state.running);
    });

    labReset.addEventListener('click', () => {
        sfx('click');
        setRunning(false);
        resetRun();
    });

    chalRun.addEventListener('click', () => {
        sfx('click');
        unlockAudio();
        if (state.running) {
            setRunning(false);
            return;
        }
        if (state.value >= state.target) resetRun();
        setRunning(true);
    });

    chalStop.addEventListener('click', () => {
        sfx('click');
        setRunning(false);
        overlay.dataset.mode = 'stop';
        overlayIcon.textContent = '🤔';
        overlayTitle.textContent = '本关暂停';
        overlayText.textContent = '第 ' + state.level + ' 关进行到 ' + fmtMulti(state.value) + '。要重新开始这一关吗？';
        overlayBtn.textContent = '重新挑战本关';
        overlay.classList.remove('hidden');
    });

    guessBtn.addEventListener('click', openGuess);
    guessCancel.addEventListener('click', () => {
        guessOverlay.classList.add('hidden');
        sfx('click');
    });

    overlayBtn.addEventListener('click', () => {
        sfx('click');
        unlockAudio();
        const mode = overlay.dataset.mode || 'start';
        overlay.classList.add('hidden');
        if (mode === 'win') {
            loadLevel(state.level + 1);
            setRunning(true);
        } else if (mode === 'final') {
            state.score = 0;
            loadLevel(1);
            setRunning(true);
        } else if (mode === 'stop') {
            loadLevel(state.level);
        } else if (mode === 'timing') {
            timingReset();
        }
    });

    function unlockAudio() {
        if (window.GameAudio) {
            window.GameAudio.unlock();
            window.GameAudio.startBgm();
        }
    }

    function syncControls() {
        document.querySelectorAll('.rate-btn').forEach(b => {
            b.classList.toggle('active', parseFloat(b.dataset.r) === state.r);
        });
        document.querySelectorAll('.speed-btn').forEach(b => {
            b.classList.toggle('active', parseInt(b.dataset.s, 10) === state.speed);
        });
        document.querySelectorAll('.scale-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.scale === state.scale);
        });
    }

    /* ================= 互动玩法 ================= */
    let igMode = 'tap';

    /* ---- 玩法一：手速增长 ---- */
    let tapCount = 0;

    function updateTapStats() {
        const multi = Math.pow(1.01, tapCount);
        tapBig.textContent = fmtMulti(multi);
        tapClicks.textContent = tapCount;
        tapMulti.textContent = fmtMulti(multi);
        cmpN.textContent = tapCount;
        [
            [0.01, 'cmpBar1', 'cmpVal1'],
            [0.1, 'cmpBar10', 'cmpVal10'],
            [0.5, 'cmpBar50', 'cmpVal50']
        ].forEach(([r, barId, valId]) => {
            const v = Math.pow(1 + r, tapCount);
            const lg = Math.log10(v);
            $(barId).style.width = Math.min(100, Math.max(2, lg / 18 * 100)).toFixed(1) + '%';
            $(valId).textContent = fmtMulti(v);
        });
    }

    function onTapGrow() {
        tapCount++;
        updateTapStats();
        tapZone.classList.remove('hit');
        void tapZone.offsetWidth;
        tapZone.classList.add('hit');
        if (tapCount % 10 === 0) {
            sfx('coin');
            if (tapCount === 100) toast('100 步：1% 只有 ×2.7，50% 已到 40 亿亿倍');
        } else {
            sfx('click');
        }
    }

    tapZone.addEventListener('click', onTapGrow);
    tapReset.addEventListener('click', () => {
        sfx('click');
        tapCount = 0;
        updateTapStats();
    });

    /* ---- 玩法二：节奏踩点 ---- */
    const T_EXTRA = 6;
    const timing = {
        round: 0,
        total: 8,
        score: 0,
        target: 0,
        step: 0,
        maxStep: 0,
        dur: 0,
        t0: 0,
        running: false,
        raf: 0,
        gen: 0
    };

    function timingReset() {
        cancelAnimationFrame(timing.raf);
        timing.gen++;
        timing.round = 0;
        timing.score = 0;
        timing.running = false;
        tScore.textContent = '0';
        startTimingRound();
    }

    function startTimingRound() {
        timing.round++;
        if (timing.round > timing.total) {
            finishTiming();
            return;
        }
        tRound.textContent = timing.round;
        timing.target = 8 + Math.round(Math.random() * 16) + (8 - timing.round) * 2;
        timing.maxStep = timing.target + T_EXTRA;
        timing.step = 0;
        timing.dur = Math.max(2200, 4600 - (timing.round - 1) * 330);
        tGoal.textContent = '×' + trimZeros(Math.pow(1.01, timing.target).toFixed(2));

        const bandL = (timing.target - 1.2) / timing.maxStep * 100;
        const bandW = Math.max(5, 2.4 / timing.maxStep * 100);
        tBand.style.left = bandL + '%';
        tBand.style.width = bandW + '%';

        updateTimingUI();
        timing.running = true;
        timing.t0 = performance.now();
        timing.raf = requestAnimationFrame(timingLoop);
    }

    function timingLoop(now) {
        if (!timing.running) return;
        const p = Math.min(1, (now - timing.t0) / timing.dur);
        timing.step = p * timing.maxStep;
        updateTimingUI();
        if (p >= 1) {
            stopTimingNow(true);
            return;
        }
        timing.raf = requestAnimationFrame(timingLoop);
    }

    function updateTimingUI() {
        tCursor.style.left = Math.min(100, timing.step / timing.maxStep * 100) + '%';
        tValue.textContent = '×' + trimZeros(Math.pow(1.01, timing.step).toFixed(2));
    }

    function stopTimingNow(auto) {
        timing.running = false;
        cancelAnimationFrame(timing.raf);
        const d = Math.abs(timing.step - timing.target);
        let gain, msg, snd;
        if (!auto && d <= 0.5) {
            gain = 100;
            msg = '🎯 完美！误差仅 ' + d.toFixed(1) + ' 步 +100';
            snd = 'win';
        } else if (!auto && d <= 1.2) {
            gain = 60;
            msg = '🔥 很准！差 ' + d.toFixed(1) + ' 步 +60';
            snd = 'clear';
        } else if (!auto && d <= 2.2) {
            gain = 30;
            msg = '👍 差 ' + d.toFixed(1) + ' 步 +30';
            snd = 'coin';
        } else {
            gain = 10;
            msg = (auto ? '⏰ 冲过头了' : '😅 偏离较远') + '，差 ' + d.toFixed(1) + ' 步 +10';
            snd = 'error';
        }
        timing.score += gain;
        tScore.textContent = timing.score;
        toast(msg);
        sfx(snd);

        const gen = timing.gen;
        setTimeout(() => {
            if (timing.gen === gen && state.tab === 'interact' && igMode === 'timing') {
                startTimingRound();
            }
        }, 1100);
    }

    function finishTiming() {
        overlay.dataset.mode = 'timing';
        overlayIcon.textContent = '🎯';
        overlayTitle.textContent = '节奏踩点完成';
        overlayText.textContent = '8 轮共得 ' + timing.score + ' 分。' +
            (timing.score >= 600 ? '节奏感相当精准，指数增长的节奏被你拿捏住了！'
                : timing.score >= 350 ? '手感不错，再来一轮冲击更高分。'
                    : '多练几轮，对指数的加速感会更敏锐。');
        overlayBtn.textContent = '再玩一轮';
        overlay.classList.remove('hidden');
    }

    tStopBtn.addEventListener('click', () => {
        if (!timing.running) return;
        stopTimingNow(false);
    });

    /* ---- 玩法三：曲线竞速 ---- */
    const RACE_R = 0.01;
    const RACE_LIN = 0.25;
    const RACE_GOALS = [50, 100, 500, 2000];
    const race = {
        bet: null,
        running: false,
        finished: false,
        raf: 0,
        lastT: 0,
        goal: 100,
        expoSteps: 0,
        linSteps: 0,
        step: 0,
        endStep: 0,
        score: 0
    };

    function raceSetup() {
        cancelAnimationFrame(race.raf);
        race.running = false;
        race.finished = false;
        race.lastT = 0;
        race.step = 0;
        race.bet = null;
        race.goal = RACE_GOALS[Math.floor(Math.random() * RACE_GOALS.length)];
        race.expoSteps = Math.ceil(Math.log(race.goal) / Math.log(1 + RACE_R));
        race.linSteps = Math.ceil(race.goal / RACE_LIN);
        race.endStep = Math.max(race.expoSteps, race.linSteps);
        document.querySelectorAll('.race-bet-btn').forEach(b => {
            b.classList.remove('active');
            b.disabled = false;
        });
        raceStart.disabled = false;
        raceStart.textContent = '▶ 开始竞速';
        raceInfo.textContent = '目标 ×' + race.goal + ' · 先选一个押注，再开始';
        drawRace();
    }

    function raceRun() {
        if (race.running || race.finished) return;
        if (!race.bet) {
            toast('先押「指数」或「线性」再开始');
            return;
        }
        unlockAudio();
        race.running = true;
        race.lastT = 0;
        race.step = 0;
        raceStart.disabled = true;
        document.querySelectorAll('.race-bet-btn').forEach(b => { b.disabled = true; });
        raceInfo.textContent = '目标 ×' + race.goal + ' · 两条曲线赛跑中…';
        race.raf = requestAnimationFrame(raceLoop);
    }

    function raceLoop(now) {
        if (!race.running) return;
        if (!race.lastT) race.lastT = now;
        const dt = Math.min(60, now - race.lastT);
        race.lastT = now;
        race.step += race.endStep / 3600 * dt;
        if (race.step >= race.endStep) {
            race.step = race.endStep;
            race.running = false;
            drawRace();
            raceFinish();
            return;
        }
        drawRace();
        race.raf = requestAnimationFrame(raceLoop);
    }

    function raceFinish() {
        race.finished = true;
        const expoWin = race.expoSteps < race.linSteps;
        const correct = race.bet === (expoWin ? 'expo' : 'linear');
        const gain = correct ? 80 : 10;
        race.score += gain;
        sfx(correct ? 'win' : 'error');
        raceInfo.textContent =
            '📈 指数 ' + race.expoSteps + ' 步 · 📏 线性 ' + race.linSteps + ' 步 → ' +
            (expoWin ? '指数先到！' : '线性先到！') + ' ' +
            (correct ? '押注正确 +80' : '押错了 +10') + '（累计 ' + race.score + '）';
        raceStart.disabled = true;
        raceStart.textContent = '本局结束';
        toast(expoWin ? '目标越大，指数越猛——后发先至！' : '短距离线性还能领先，把目标放大试试指数');
    }

    function drawRace() {
        const W = raceCanvas.width;
        const H = raceCanvas.height;
        const pad = { l: 46, r: 14, t: 18, b: 26 };
        const pw = W - pad.l - pad.r;
        const ph = H - pad.t - pad.b;
        const yCap = race.goal * 1.05;

        raceCtx.clearRect(0, 0, W, H);
        const bg = raceCtx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#fffdf8');
        bg.addColorStop(1, '#f4f1fd');
        raceCtx.fillStyle = bg;
        raceCtx.fillRect(0, 0, W, H);

        const xOf = s => pad.l + (Math.min(s, race.endStep) / race.endStep) * pw;
        const yOf = v => pad.t + ph - Math.min(1, v / yCap) * ph;

        // 网格
        raceCtx.strokeStyle = 'rgba(91, 91, 214, 0.12)';
        raceCtx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
            const y = pad.t + ph * i / 4;
            raceCtx.beginPath();
            raceCtx.moveTo(pad.l, y);
            raceCtx.lineTo(W - pad.r, y);
            raceCtx.stroke();
        }

        // 纵轴刻度
        raceCtx.fillStyle = '#8d87a8';
        raceCtx.font = '11px sans-serif';
        raceCtx.textAlign = 'right';
        for (let i = 0; i <= 4; i++) {
            raceCtx.fillText(fmtNumMath(yCap * (1 - i / 4)), pad.l - 6, pad.t + ph * i / 4 + 4);
        }
        raceCtx.textAlign = 'center';
        raceCtx.fillText('步数 0', pad.l + 18, H - 8);
        raceCtx.fillText('步数 ' + race.endStep, W - pad.r - 26, H - 8);

        // 目标线
        const yGoal = yOf(race.goal);
        raceCtx.strokeStyle = '#e8456f';
        raceCtx.setLineDash([6, 5]);
        raceCtx.lineWidth = 1.5;
        raceCtx.beginPath();
        raceCtx.moveTo(pad.l, yGoal);
        raceCtx.lineTo(W - pad.r, yGoal);
        raceCtx.stroke();
        raceCtx.setLineDash([]);
        raceCtx.fillStyle = '#e8456f';
        raceCtx.textAlign = 'left';
        raceCtx.fillText('目标 ×' + race.goal, pad.l + 4, yGoal - 5);

        // 指数曲线
        const expoSeg = Math.min(race.step, race.expoSteps);
        raceCtx.beginPath();
        const samples = 140;
        for (let i = 0; i <= samples; i++) {
            const s = expoSeg * i / samples;
            const v = Math.pow(1 + RACE_R, s);
            const x = xOf(s);
            const y = yOf(v);
            if (i === 0) raceCtx.moveTo(x, y); else raceCtx.lineTo(x, y);
        }
        raceCtx.strokeStyle = '#5b5bd6';
        raceCtx.lineWidth = 3;
        raceCtx.lineJoin = 'round';
        raceCtx.stroke();

        // 线性曲线
        const linSeg = Math.min(race.step, race.linSteps);
        raceCtx.beginPath();
        raceCtx.moveTo(xOf(0), yOf(0));
        raceCtx.lineTo(xOf(linSeg), yOf(RACE_LIN * linSeg));
        raceCtx.strokeStyle = '#ff8a2b';
        raceCtx.lineWidth = 3;
        raceCtx.stroke();

        // 端点
        const dot = (x, y, color) => {
            raceCtx.beginPath();
            raceCtx.arc(x, y, 5, 0, Math.PI * 2);
            raceCtx.fillStyle = color;
            raceCtx.fill();
            raceCtx.strokeStyle = '#ffffff';
            raceCtx.lineWidth = 2;
            raceCtx.stroke();
        };
        dot(xOf(expoSeg), yOf(Math.pow(1 + RACE_R, expoSeg)), '#5b5bd6');
        dot(xOf(linSeg), yOf(RACE_LIN * linSeg), '#ff8a2b');

        // 图例
        raceCtx.font = 'bold 12px sans-serif';
        raceCtx.textAlign = 'left';
        raceCtx.fillStyle = '#5b5bd6';
        raceCtx.fillText('📈 指数 1.01ⁿ', pad.l + 6, pad.t + 12);
        raceCtx.fillStyle = '#ff8a2b';
        raceCtx.fillText('📏 线性 +0.25n', pad.l + 6, pad.t + 28);
    }

    function fmtNumMath(v) {
        if (v >= 1000) return Math.round(v / 100) / 10 + 'k';
        return String(Math.round(v));
    }

    document.querySelectorAll('.race-bet-btn').forEach(b => {
        b.addEventListener('click', () => {
            if (race.running || race.finished) return;
            race.bet = b.dataset.bet;
            document.querySelectorAll('.race-bet-btn').forEach(x => {
                x.classList.toggle('active', x === b);
            });
            sfx('select');
            raceInfo.textContent = '目标 ×' + race.goal + ' · 已押「' +
                (race.bet === 'expo' ? '指数' : '线性') + '」，点开始竞速';
        });
    });

    raceStart.addEventListener('click', raceRun);
    raceAgain.addEventListener('click', () => {
        sfx('click');
        raceSetup();
    });

    /* ---- 玩法切换 ---- */
    function activateIg(mode) {
        igMode = mode;
        document.querySelectorAll('.ig-nav-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.ig === mode);
        });
        Object.keys(igViews).forEach(k => {
            igViews[k].classList.toggle('hidden', k !== mode);
        });
        if (mode === 'timing') {
            timingReset();
        } else if (mode === 'race') {
            raceSetup();
        }
    }

    function stopInteract() {
        timing.gen++;
        if (timing.running) {
            timing.running = false;
            cancelAnimationFrame(timing.raf);
        }
        if (race.running) {
            race.running = false;
            cancelAnimationFrame(race.raf);
        }
    }

    document.querySelectorAll('.ig-nav-btn').forEach(b => {
        b.addEventListener('click', () => {
            if (igMode === b.dataset.ig) return;
            sfx('click');
            stopInteract();
            activateIg(b.dataset.ig);
        });
    });

    /* ---------- 初始化 ---------- */
    hudBest.textContent = best;
    loadLevel(1);          // 预填挑战关信息
    state.r = 0.01;        // 恢复实验室默认：1 的 1% 指数增长
    state.speed = 1;
    hudMode.textContent = '🧪 实验室';
    resetRun();
    syncControls();
    overlay.classList.remove('hidden');   // 显示开场弹窗
})();
