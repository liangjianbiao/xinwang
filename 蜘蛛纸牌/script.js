/* ===== 蜘蛛纸牌 ===== */

(() => {
    'use strict';

    const SUITS = ['♠', '♥', '♦', '♣'];
    const RED_SUITS = new Set(['♥', '♦']);
    const RANK_LABEL = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

    const CARD_H = 84;
    const GAP_DOWN = 16;
    const GAP_UP = 27;

    const boardEl = document.getElementById('board');
    const stockEl = document.getElementById('stockPile');
    const doneSlotsEl = document.getElementById('doneSlots');
    const toastEl = document.getElementById('toast');

    const state = {
        diff: 1,
        columns: [],
        stock: [],
        dealsLeft: 5,
        score: 500,
        moves: 0,
        done: 0,
        completed: [],
        selection: null,
        history: [],
        seconds: 0,
        timerId: null,
        finished: false
    };

    /* ---------- 发牌 ---------- */
    function shuffle(arr) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
    }

    function buildDeck(diff) {
        let suits;
        if (diff === 1) suits = ['♠'];
        else if (diff === 2) suits = ['♠', '♥'];
        else suits = SUITS.slice();

        const copies = 8 / suits.length;
        const deck = [];
        suits.forEach(suit => {
            for (let k = 0; k < copies; k++) {
                for (let rank = 1; rank <= 13; rank++) {
                    deck.push({ rank, suit, faceUp: false });
                }
            }
        });
        return shuffle(deck);
    }

    function newGame(diff) {
        if (window.GameAudio) { GameAudio.unlock(); GameAudio.startBgm(); }
        state.diff = diff;
        state.columns = Array.from({ length: 10 }, () => []);
        state.stock = buildDeck(diff);
        state.dealsLeft = 5;
        state.score = 500;
        state.moves = 0;
        state.done = 0;
        state.completed = [];
        state.selection = null;
        state.history = [];
        state.seconds = 0;
        state.finished = false;

        // 前 4 列 6 张，其余 6 列 5 张，最后一张明牌
        for (let c = 0; c < 10; c++) {
            const count = c < 4 ? 6 : 5;
            for (let i = 0; i < count; i++) {
                const card = state.stock.pop();
                card.faceUp = (i === count - 1);
                state.columns[c].push(card);
            }
        }

        startTimer();
        hideWin();
        render();
        updateStats();
    }

    /* ---------- 计时 ---------- */
    function startTimer() {
        stopTimer();
        state.timerId = setInterval(() => {
            state.seconds++;
            updateStats();
        }, 1000);
    }

    function stopTimer() {
        if (state.timerId) clearInterval(state.timerId);
        state.timerId = null;
    }

    function formatTime(sec) {
        const m = String(Math.floor(sec / 60)).padStart(2, '0');
        const s = String(sec % 60).padStart(2, '0');
        return m + ':' + s;
    }

    /* ---------- 渲染 ---------- */
    function render() {
        const sel = state.selection;

        boardEl.innerHTML = '';
        state.columns.forEach((cards, c) => {
            const col = document.createElement('div');
            col.className = 'column';
            col.dataset.col = String(c);

            let top = 0;
            cards.forEach((card, i) => {
                const isSel = sel && sel.col === c && i >= sel.idx;
                const el = document.createElement('div');
                el.className = cardClass(card, isSel);
                el.dataset.idx = String(i);
                el.style.top = top + 'px';
                if (sel && sel.col === c && i === sel.idx) {
                    el.dataset.anchor = '1';
                }
                el.innerHTML = cardInner(card);
                col.appendChild(el);
                if (i < cards.length - 1) {
                    top += card.faceUp ? GAP_UP : GAP_DOWN;
                }
            });

            col.style.height = Math.max(120, top + CARD_H + 4) + 'px';
            boardEl.appendChild(col);
        });

        renderDoneSlots();
    }

    function cardClass(card, selected) {
        let cls = 'card';
        if (!card.faceUp) cls += ' back';
        else if (RED_SUITS.has(card.suit)) cls += ' red';
        if (card.rank === 10 && card.faceUp) cls += ' ten';
        if (selected) cls += ' selected';
        return cls;
    }

    function cardInner(card) {
        if (!card.faceUp) return '';
        return '<span class="c-rank">' + RANK_LABEL[card.rank - 1] + '</span>' +
            '<span class="c-suit">' + card.suit + '</span>';
    }

    function renderDoneSlots() {
        let html = '';
        for (let i = 0; i < 8; i++) {
            if (i < state.completed.length) {
                const suit = state.completed[i];
                const red = RED_SUITS.has(suit) ? ' style="color:#d64545"' : '';
                html += '<div class="done-slot filled"' + red + '>K' + suit + '</div>';
            } else {
                html += '<div class="done-slot">·</div>';
            }
        }
        doneSlotsEl.innerHTML = html;
        stockEl.classList.toggle('empty', state.dealsLeft <= 0);
    }

    function updateStats() {
        document.getElementById('statDeals').textContent = state.dealsLeft;
        document.getElementById('statMoves').textContent = state.moves;
        document.getElementById('statScore').textContent = state.score;
        document.getElementById('statDone').textContent = state.done + ' / 8';
        document.getElementById('statTime').textContent = formatTime(state.seconds);
        document.getElementById('stockCount').textContent = state.dealsLeft;
    }

    /* ---------- 交互 ---------- */
    function isMovableRun(col, idx) {
        const cards = state.columns[col];
        if (idx < 0 || idx >= cards.length) return false;
        if (!cards[idx].faceUp) return false;
        for (let i = idx; i < cards.length - 1; i++) {
            if (!cards[i].faceUp || !cards[i + 1].faceUp) return false;
            if (cards[i].suit !== cards[i + 1].suit) return false;
            if (cards[i].rank !== cards[i + 1].rank + 1) return false;
        }
        return true;
    }

    boardEl.addEventListener('click', e => {
        if (state.finished) return;
        const colEl = e.target.closest('.column');
        if (!colEl) return;
        const col = Number(colEl.dataset.col);
        const cardEl = e.target.closest('.card');

        if (state.selection) {
            if (state.selection.col === col) {
                clearSelection();
                return;
            }
            attemptMove(state.selection, col);
            return;
        }

        if (!cardEl) return;
        const idx = Number(cardEl.dataset.idx);

        if (!isMovableRun(col, idx)) {
            if (window.GameAudio) GameAudio.sfx('error');
            toast('只能移动同花色连续顺降的一组牌');
            colEl.classList.add('shake');
            setTimeout(() => colEl.classList.remove('shake'), 300);
            return;
        }

        state.selection = { col, idx, count: state.columns[col].length - idx };
        render();
    });

    function clearSelection() {
        state.selection = null;
        render();
    }

    function attemptMove(sel, destCol) {
        const src = state.columns[sel.col];
        const dest = state.columns[destCol];
        const moving = src.slice(sel.idx);

        if (!moving.length) {
            clearSelection();
            return;
        }

        if (dest.length > 0) {
            const top = dest[dest.length - 1];
            if (!top.faceUp || top.rank !== moving[0].rank + 1) {
                if (window.GameAudio) GameAudio.sfx('error');
                toast('只能放到大 1 点的牌上');
                state.selection = null;
                render();
                return;
            }
        }

        pushHistory();

        src.splice(sel.idx);
        moving.forEach(card => dest.push(card));

        state.moves++;
        if (window.GameAudio) GameAudio.sfx('place');
        state.score = Math.max(0, state.score - 1);
        state.selection = null;

        flipExposed();
        collectSequences();
        render();
        updateStats();
        checkWin();
    }

    function flipExposed() {
        state.columns.forEach(col => {
            if (col.length && !col[col.length - 1].faceUp) {
                col[col.length - 1].faceUp = true;
                if (window.GameAudio) GameAudio.sfx('flip');
            }
        });
    }

    function collectSequences() {
        state.columns.forEach(col => {
            while (col.length >= 13) {
                const tail = col.slice(-13);
                let ok = true;
                for (let i = 0; i < 13; i++) {
                    if (!tail[i].faceUp) { ok = false; break; }
                    if (tail[i].rank !== 13 - i) { ok = false; break; }
                    if (tail[i].suit !== tail[0].suit) { ok = false; break; }
                }
                if (!ok) break;
                col.splice(-13);
                state.done++;
                state.completed.push(tail[0].suit);
                state.score += 100;
                if (window.GameAudio) GameAudio.sfx('clear');
                if (col.length && !col[col.length - 1].faceUp) {
                    col[col.length - 1].faceUp = true;
                }
            }
        });
    }

    /* ---------- 发牌 / 撤销 ---------- */
    stockEl.addEventListener('click', () => {
        if (state.finished) return;

        if (state.dealsLeft <= 0) {
            toast('已经没有牌可以发了');
            return;
        }
        if (state.columns.some(col => col.length === 0)) {
            toast('有空列时不能发牌，先填满空列');
            return;
        }

        pushHistory();

        if (window.GameAudio) GameAudio.sfx('deal');
        for (let c = 0; c < 10; c++) {
            const card = state.stock.pop();
            if (!card) break;
            card.faceUp = true;
            state.columns[c].push(card);
        }

        state.dealsLeft--;
        state.moves++;
        state.selection = null;

        collectSequences();
        render();
        updateStats();
        checkWin();
    });

    document.getElementById('btnUndo').addEventListener('click', () => {
        if (!state.history.length) {
            toast('没有可撤销的步骤');
            return;
        }
        const snap = state.history.pop();
        state.columns = snap.columns;
        state.stock = snap.stock;
        state.dealsLeft = snap.dealsLeft;
        state.score = snap.score;
        state.moves = snap.moves;
        state.done = snap.done;
        state.completed = snap.completed;
        state.selection = null;
        state.finished = false;
        hideWin();
        render();
        updateStats();
    });

    function pushHistory() {
        state.history.push({
            columns: state.columns.map(col => col.map(card => ({ ...card }))),
            stock: state.stock.map(card => ({ ...card })),
            dealsLeft: state.dealsLeft,
            score: state.score,
            moves: state.moves,
            done: state.done,
            completed: state.completed.slice()
        });
        if (state.history.length > 80) state.history.shift();
    }

    /* ---------- 胜负 ---------- */
    function checkWin() {
        if (state.done < 8) return;
        state.finished = true;
        stopTimer();
        if (window.GameAudio) GameAudio.sfx('win');
        document.getElementById('winStats').textContent =
            '分数 ' + state.score + ' · 用时 ' + formatTime(state.seconds) + ' · 移动 ' + state.moves;
        document.getElementById('winOverlay').classList.remove('hidden');
    }

    function hideWin() {
        document.getElementById('winOverlay').classList.add('hidden');
    }

    /* ---------- 工具栏 ---------- */
    document.getElementById('btnNew').addEventListener('click', () => newGame(state.diff));
    document.getElementById('btnAgain').addEventListener('click', () => newGame(state.diff));

    document.getElementById('diffTabs').addEventListener('click', e => {
        const btn = e.target.closest('.diff-tab');
        if (!btn) return;
        document.querySelectorAll('.diff-tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        newGame(Number(btn.dataset.diff));
    });

    /* ---------- 提示条 ---------- */
    let toastTimer = null;
    function toast(msg) {
        toastEl.textContent = msg;
        toastEl.classList.add('show');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1600);
    }

    /* ---------- 启动 ---------- */
    newGame(1);
})();
