/* ===== 扑克算术抢答 —— 核心逻辑 ===== */
(() => {
    'use strict';

    const $ = id => document.getElementById(id);

    const CARDS_PER_PLAYER = 10;

    /* 难度档位：牌面范围 / 抢答与作答时间 / 候选数量 / 电脑反应与正确率 */
    const DIFFS = {
        easy: { range: 9, buzzMs: 8000, answerMs: 8000, choices: 4, aiMin: 2600, aiMax: 4400, aiAcc: 0.72 },
        hard: { range: 13, buzzMs: 4500, answerMs: 5000, choices: 6, aiMin: 900, aiMax: 2200, aiAcc: 0.93 }
    };

    const SUITS = [
        { s: '♠', red: false },
        { s: '♥', red: true },
        { s: '♦', red: true },
        { s: '♣', red: false }
    ];

    const state = {
        mode: 'duo',       // duo | solo
        op: 'sub',         // sub | mix
        diff: 'easy',      // easy | hard
        range: 9,
        buzzMs: 8000,
        answerMs: 8000,
        choiceCount: 4,
        aiMin: 2600,
        aiMax: 4400,
        aiAcc: 0.72,
        phase: 'idle',     // idle | deal | buzz | answer | judge | over
        round: 0,
        totalRounds: CARDS_PER_PLAYER,
        myScore: 0,
        rivalScore: 0,
        deckA: [],
        deckB: [],
        q: null,
        buzzer: null,      // me | rival
        choiceValue: [],
        timers: [],
        stats: { myWin: 0, rivalWin: 0, draw: 0, myRight: 0, myWrong: 0 }
    };

    function applyDiff(key) {
        const d = DIFFS[key] || DIFFS.easy;
        state.diff = key;
        state.range = d.range;
        state.buzzMs = d.buzzMs;
        state.answerMs = d.answerMs;
        state.choiceCount = d.choices;
        state.aiMin = d.aiMin;
        state.aiMax = d.aiMax;
        state.aiAcc = d.aiAcc;
    }

    /* ---------- 工具 ---------- */
    function later(fn, ms) { state.timers.push(setTimeout(fn, ms)); }
    function clearTimers() { state.timers.forEach(clearTimeout); state.timers = []; }
    function rand(n) { return Math.floor(Math.random() * n); }
    function pick(arr) { return arr[rand(arr.length)]; }

    function shuffle(arr) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = rand(i + 1);
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
    }

    function sfx(name) { if (window.GameAudio) GameAudio.sfx(name); }

    function floatText(text, bad) {
        const d = document.createElement('div');
        d.className = 'cm-float' + (bad ? ' bad' : '');
        d.textContent = text;
        document.body.appendChild(d);
        setTimeout(() => d.remove(), 1200);
    }

    /* ---------- 牌 ---------- */
    function makeDeck() {
        const deck = [];
        for (let i = 0; i < CARDS_PER_PLAYER; i++) deck.push(1 + rand(state.range));
        return shuffle(deck);
    }

    function cardHtml(value) {
        const suit = pick(SUITS);
        return '<div class="pcard ' + (suit.red ? 'red' : 'black') + '">' +
            '<span class="corner tl">' + suit.s + '</span>' +
            '<span class="val">' + value + '</span>' +
            '<span class="corner br">' + suit.s + '</span>' +
            '</div>';
    }

    function emptyCardHtml() {
        return '<div class="pcard empty"></div>';
    }

    function backCardHtml() {
        return '<div class="pcard back"></div>';
    }

    /* ---------- HUD ---------- */
    function updateHud() {
        $('myScore').textContent = state.myScore;
        $('rivalScore').textContent = state.rivalScore;
        $('roundNo').textContent = Math.min(state.round, state.totalRounds);
        $('roundTotal').textContent = state.totalRounds;
        $('deckLeftCount').textContent = state.deckA.length;
        $('deckRightCount').textContent = state.deckB.length;
    }

    function setTimer(sec) {
        const t = $('cmTimer');
        t.textContent = sec > 0 ? sec.toFixed(1) + 's' : '--';
        t.classList.toggle('urgent', sec > 0 && sec <= 2);
    }

    function setQuestion(text, highlight) {
        const q = $('questionBar');
        q.textContent = text;
        q.classList.toggle('highlight', !!highlight);
    }

    function setBuzzOpen(open) {
        $('cmTable').classList.toggle('buzz-open', open);
    }

    /* ---------- 开局 ---------- */
    function startGame() {
        clearTimers();
        applyDiff(state.diff);
        state.phase = 'idle';
        state.round = 0;
        state.myScore = 0;
        state.rivalScore = 0;
        state.deckA = makeDeck();
        state.deckB = makeDeck();
        state.buzzer = null;
        state.stats = { myWin: 0, rivalWin: 0, draw: 0, myRight: 0, myWrong: 0 };

        $('rivalName').textContent = state.mode === 'solo' ? '🤖 电脑' : '👨 对方';
        $('rivalLabel').textContent = state.mode === 'solo' ? '电脑' : '对方';
        $('btnBuzzRight').innerHTML = state.mode === 'solo' ? '🤖 电脑自动抢答' : '抢答 <kbd>L</kbd>';
        $('btnBuzzRight').classList.toggle('ai', state.mode === 'solo');

        $('slotA').innerHTML = emptyCardHtml();
        $('slotB').innerHTML = emptyCardHtml();
        $('opSign').textContent = '?';
        $('choiceGrid').innerHTML = '';
        setTimer(0);
        setBuzzOpen(false);
        updateHud();
        setQuestion('准备发牌…');

        $('btnStart').disabled = true;
        later(nextRound, 500);
    }

    /* ---------- 每轮 ---------- */
    function nextRound() {
        if (state.round >= state.totalRounds) { endGame(); return; }

        state.round++;
        state.buzzer = null;
        state.phase = 'deal';
        $('btnStart').disabled = false;
        $('choiceGrid').innerHTML = '';
        setBuzzOpen(false);
        updateHud();

        const a = state.deckA.shift();
        const b = state.deckB.shift();
        updateHud();

        // 出题
        let sign = '−';
        let left, right, answer;
        if (state.op === 'mix' && Math.random() < 0.42) {
            sign = '+';
            left = a; right = b; answer = a + b;
        } else {
            const hi = Math.max(a, b), lo = Math.min(a, b);
            sign = '−';
            left = hi; right = lo; answer = hi - lo;
        }
        state.q = { a: left, b: right, sign: sign, answer: answer };

        // 发牌动画：先背面
        $('slotA').innerHTML = backCardHtml();
        $('slotB').innerHTML = backCardHtml();
        $('opSign').textContent = '?';
        $('deckLeft').classList.add('deal');
        $('deckRight').classList.add('deal');
        sfx('deal');
        setQuestion('第 ' + state.round + ' 轮：发牌中…');
        setTimer(0);

        later(() => {
            $('deckLeft').classList.remove('deal');
            $('deckRight').classList.remove('deal');
            $('slotA').innerHTML = cardHtml(left);
            $('slotB').innerHTML = cardHtml(right);
            $('opSign').textContent = sign;
            $('opSign').classList.add('hot');
            sfx('flip');
            later(() => $('opSign').classList.remove('hot'), 420);
            openBuzz();
        }, 620);
    }

    /* ---------- 抢答阶段 ---------- */
    function openBuzz() {
        state.phase = 'buzz';
        setBuzzOpen(true);
        const q = state.q;
        setQuestion('⚡ ' + q.a + ' ' + q.sign + ' ' + q.b + ' 等于几？抢答！', true);

        let left = state.buzzMs / 1000;
        setTimer(left);
        const tickId = setInterval(() => {
            left -= 0.1;
            if (left > 0) setTimer(left);
        }, 100);
        state.timers.push(tickId);

        const timeoutId = setTimeout(() => {
            clearInterval(tickId);
            if (state.phase === 'buzz') nobodyBuzzed();
        }, state.buzzMs);
        state.timers.push(timeoutId);

        if (state.mode === 'solo') {
            // 电脑抢答：难度越高，反应越快
            const delay = state.aiMin + rand(state.aiMax - state.aiMin);
            const aiId = setTimeout(() => {
                if (state.phase === 'buzz') buzz('rival');
            }, delay);
            state.timers.push(aiId);
        }
    }

    function buzz(who) {
        if (state.phase !== 'buzz') return;
        if (who === 'rival' && state.mode === 'solo' && state.buzzer) return;
        state.buzzer = who;
        state.phase = 'answer';
        setBuzzOpen(false);
        sfx('tap');

        const btn = who === 'me' ? $('btnBuzzLeft') : $('btnBuzzRight');
        btn.classList.add('won');
        setTimeout(() => btn.classList.remove('won'), 520);

        // 停止抢答计时
        clearTimers();
        const name = who === 'me' ? '🙋 我' : (state.mode === 'solo' ? '🤖 电脑' : '👨 对方');
        setQuestion(name + ' 抢到了！选出答案', true);

        renderChoices();

        let left = state.answerMs / 1000;
        setTimer(left);
        const tickId = setInterval(() => {
            left -= 0.1;
            if (left > 0) setTimer(left);
        }, 100);
        state.timers.push(tickId);

        const toId = setTimeout(() => {
            clearInterval(tickId);
            if (state.phase === 'answer') submitAnswer(-1);
        }, state.answerMs);
        state.timers.push(toId);

        // 仅电脑陪练模式才自动作答；双人模式由对方自己点击选答
        if (state.buzzer === 'rival' && state.mode === 'solo') {
            // 电脑作答：有概率算错
            const think = 700 + rand(1000);
            const id = setTimeout(() => {
                if (state.phase !== 'answer') return;
                const right = Math.random() < state.aiAcc;
                submitAnswer(right ? state.q.answer : pickWrongValue());
            }, think);
            state.timers.push(id);
        }
    }

    function makeChoices(answer) {
        const set = new Set([answer]);
        let guard = 0;
        while (set.size < state.choiceCount && guard++ < 80) {
            const delta = 1 + rand(4);
            const cand = Math.random() < 0.5 ? answer - delta : answer + delta;
            if (cand >= 0 && cand <= 26) set.add(cand);
        }
        // 兜底补齐
        let extra = 0;
        while (set.size < state.choiceCount && extra <= 26) { set.add(extra++); }
        return shuffle([...set]);
    }

    function pickWrongValue() {
        const wrong = state.choiceValue.filter(v => v !== state.q.answer);
        return wrong.length ? pick(wrong) : state.q.answer + 1;
    }

    function renderChoices() {
        const list = makeChoices(state.q.answer);
        state.choiceValue = list;
        const grid = $('choiceGrid');
        grid.innerHTML = '';
        list.forEach((v, i) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'choice-btn';
            b.dataset.v = v;
            b.textContent = v;
            b.style.animationDelay = (i * 45) + 'ms';
            b.addEventListener('click', () => submitAnswer(v));
            grid.appendChild(b);
        });
    }

    /* ---------- 判定 ---------- */
    function nobodyBuzzed() {
        state.phase = 'judge';
        setBuzzOpen(false);
        setTimer(0);
        state.stats.draw++;
        $('questionBar').classList.remove('highlight');
        setQuestion('⏰ 都没抢到，这轮两张牌作废');
        floatText('⏰ 慢了半拍', true);
        sfx('error');
        later(() => {
            $('slotA').innerHTML = emptyCardHtml();
            $('slotB').innerHTML = emptyCardHtml();
            nextRound();
        }, 1300);
    }

    function submitAnswer(value) {
        if (state.phase !== 'answer') return;
        state.phase = 'judge';
        clearTimers();
        setTimer(0);

        const q = state.q;
        const correct = value === q.answer;
        const meBuzzed = state.buzzer === 'me';
        const winner = correct ? state.buzzer : (meBuzzed ? 'rival' : 'me');

        // 记录统计
        if (meBuzzed) {
            if (correct) state.stats.myRight++;
            else state.stats.myWrong++;
        }

        // 按钮着色
        $('choiceGrid').querySelectorAll('.choice-btn').forEach(btn => {
            btn.disabled = true;
            const v = Number(btn.dataset.v);
            if (v === q.answer) btn.classList.add('correct');
            else if (v === value) btn.classList.add('wrong');
        });

        const expr = q.a + ' ' + q.sign + ' ' + q.b + ' = ' + q.answer;

        if (correct) {
            sfx('match');
            if (winner === 'me') { state.myScore += 2; state.stats.myWin++; }
            else { state.rivalScore += 2; state.stats.rivalWin++; }
            const who = winner === 'me' ? '你' : (state.mode === 'solo' ? '电脑' : '对方');
            setQuestion('✅ ' + expr + ' · ' + who + ' 收走两张牌', true);
            floatText('✅ ' + expr, false);
        } else {
            sfx('error');
            if (winner === 'me') { state.myScore += 2; state.stats.myWin++; }
            else { state.rivalScore += 2; state.stats.rivalWin++; }
            const who = winner === 'me' ? '你' : (state.mode === 'solo' ? '电脑' : '对方');
            const why = value < 0 ? '超时没作答' : '答错了';
            setQuestion('❌ ' + why + '，' + expr + ' · 两张牌给' + who, true);
            floatText('❌ 正确答案 ' + q.answer, true);
        }

        updateHud();
        later(nextRound, 1700);
    }

    /* ---------- 结束 ---------- */
    function endGame() {
        state.phase = 'over';
        setBuzzOpen(false);
        setTimer(0);
        $('choiceGrid').innerHTML = '';
        $('slotA').innerHTML = emptyCardHtml();
        $('slotB').innerHTML = emptyCardHtml();
        $('opSign').textContent = '?';

        const mine = state.myScore;
        const rival = state.rivalScore;
        let emoji, title, desc;
        if (mine > rival) {
            emoji = '🏆'; title = '你赢啦！'; desc = '最终牌数 ' + mine + ' : ' + rival;
            sfx('win');
        } else if (mine < rival) {
            emoji = state.mode === 'solo' ? '🤖' : '🎈';
            title = state.mode === 'solo' ? '电脑赢了' : '对方赢了';
            desc = '最终牌数 ' + mine + ' : ' + rival;
            sfx('lose');
        } else {
            emoji = '🤝'; title = '打成平手！'; desc = '最终牌数 ' + mine + ' : ' + rival;
            sfx('clear');
        }

        $('overEmoji').textContent = emoji;
        $('overTitle').textContent = title;
        $('overDesc').textContent = desc;

        const total = state.stats.myRight + state.stats.myWrong;
        const acc = total ? Math.round(state.stats.myRight / total * 100) : 0;
        $('overStats').innerHTML =
            '<div class="over-stat"><span>🙋 我赢下的轮次</span><b>' + state.stats.myWin + ' 轮</b></div>' +
            '<div class="over-stat"><span>' + (state.mode === 'solo' ? '🤖' : '👨') + ' 对手赢下的轮次</span><b>' + state.stats.rivalWin + ' 轮</b></div>' +
            '<div class="over-stat"><span>⏰ 都没抢到</span><b>' + state.stats.draw + ' 轮</b></div>' +
            '<div class="over-stat"><span>🎯 我抢答正确率</span><b>' + (total ? acc + '%' : '未抢答') + '</b></div>';

        setQuestion('对局结束 · 牌多者胜');
        $('overModal').classList.remove('hidden');
    }

    /* ---------- 交互绑定 ---------- */
    $('btnBuzzLeft').addEventListener('click', () => buzz('me'));
    $('btnBuzzRight').addEventListener('click', () => {
        if (state.mode === 'solo') return;
        buzz('rival');
    });

    $('btnStart').addEventListener('click', () => {
        if (window.GameAudio) GameAudio.unlock();
        $('setupModal').classList.remove('hidden');
    });

    $('btnRestart').addEventListener('click', () => {
        startGame();
    });

    $('btnSetup').addEventListener('click', () => {
        $('setupModal').classList.remove('hidden');
    });

    $('btnMute').addEventListener('click', () => {
        if (!window.GameAudio) return;
        const muted = GameAudio.toggleMute();
        $('btnMute').textContent = muted ? '🔇' : '🔊';
    });

    // 设置分区
    function bindSeg(rowId, attr, apply) {
        $(rowId).addEventListener('click', ev => {
            const btn = ev.target.closest('.seg');
            if (!btn) return;
            $(rowId).querySelectorAll('.seg').forEach(s => s.classList.remove('active'));
            btn.classList.add('active');
            apply(btn.dataset[attr]);
            sfx('tap');
        });
    }
    bindSeg('segMode', 'mode', v => { state.mode = v; });
    bindSeg('segOp', 'op', v => { state.op = v; });
    bindSeg('segDiff', 'diff', v => {
        applyDiff(v);
        $('diffNote').textContent = v === 'hard'
            ? '🔥 困难：牌面 1~13 · 抢答 4.5 秒 · 6 选 1 答案 · 电脑又快又准'
            : '😊 简单：牌面 1~9 · 抢答 8 秒 · 4 选 1 答案 · 电脑反应慢';
    });

    $('btnBegin').addEventListener('click', () => {
        $('setupModal').classList.add('hidden');
        $('overModal').classList.add('hidden');
        if (window.GameAudio) GameAudio.unlock();
        startGame();
    });

    $('btnAgain').addEventListener('click', () => {
        $('overModal').classList.add('hidden');
        startGame();
    });

    $('btnChange').addEventListener('click', () => {
        $('overModal').classList.add('hidden');
        $('setupModal').classList.remove('hidden');
    });

    // 键盘
    document.addEventListener('keydown', ev => {
        if (ev.repeat) return;
        const k = ev.key.toLowerCase();

        if (state.phase === 'buzz') {
            if (k === 'a') { ev.preventDefault(); buzz('me'); return; }
            if (k === 'l') { ev.preventDefault(); if (state.mode !== 'solo') buzz('rival'); return; }
        }
        if (state.phase === 'answer' && (state.buzzer === 'me' || state.mode === 'duo')) {
            const n = Number(k);
            if (n >= 1 && n <= state.choiceCount) {
                ev.preventDefault();
                const btn = $('choiceGrid').querySelectorAll('.choice-btn')[n - 1];
                if (btn) submitAnswer(Number(btn.dataset.v));
            }
        }
    });

    // 初始
    updateHud();
    setQuestion('点下方「开始游戏」抽牌');
    $('slotA').innerHTML = emptyCardHtml();
    $('slotB').innerHTML = emptyCardHtml();
})();
