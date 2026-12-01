/* ===== 数字联盟爱消除（含特殊方块与道具）===== */

(() => {
    'use strict';

    const GRID = 8;
    const TYPES = 5;
    const MOVES = 25;

    const SP_ICONS = {
        row: '⇔',
        col: '⇕',
        bomb: '✸',
        rainbow: '✦'
    };

    const boardEl = document.getElementById('board');
    const hudLevel = document.getElementById('hudLevel');
    const hudScore = document.getElementById('hudScore');
    const hudMoves = document.getElementById('hudMoves');
    const hudTarget = document.getElementById('hudTarget');
    const overlay = document.getElementById('overlay');
    const overlayIcon = document.getElementById('overlayIcon');
    const overlayTitle = document.getElementById('overlayTitle');
    const overlayText = document.getElementById('overlayText');
    const overlayBtn = document.getElementById('overlayBtn');
    const comboTip = document.getElementById('comboTip');
    const toastEl = document.getElementById('toast');

    const state = {
        board: [],
        specials: [],
        level: 1,
        score: 0,
        movesLeft: MOVES,
        target: 500,
        sel: null,
        busy: false,
        playing: false,
        armed: null,
        props: { hammer: 2, bomb: 1, shuffle: 1 }
    };

    let toastTimer = null;

    function sfx(name) {
        if (window.GameAudio) window.GameAudio.sfx(name);
    }

    function sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    function randType() {
        return 1 + Math.floor(Math.random() * TYPES);
    }

    function emptySpecials() {
        return Array.from({ length: GRID }, () => Array(GRID).fill(null));
    }

    function createsMatchAt(b, r, c, v) {
        if (c >= 2 && b[r][c - 1] === v && b[r][c - 2] === v) return true;
        if (r >= 2 && b[r - 1][c] === v && b[r - 2][c] === v) return true;
        return false;
    }

    function swapCells(a, b) {
        const tmp = state.board[a.r][a.c];
        state.board[a.r][a.c] = state.board[b.r][b.c];
        state.board[b.r][b.c] = tmp;

        const sp = state.specials[a.r][a.c];
        state.specials[a.r][a.c] = state.specials[b.r][b.c];
        state.specials[b.r][b.c] = sp;
    }

    /* ---------- 匹配 ---------- */
    function findRuns() {
        const runs = [];
        const b = state.board;

        for (let r = 0; r < GRID; r++) {
            let start = 0;
            for (let c = 1; c <= GRID; c++) {
                const same = c < GRID && b[r][c] > 0 && b[r][c] === b[r][start];
                if (!same) {
                    const len = c - start;
                    if (len >= 3 && b[r][start] > 0) {
                        const cells = [];
                        for (let k = start; k < c; k++) cells.push(r * GRID + k);
                        runs.push({ cells, len, dir: 'h', value: b[r][start] });
                    }
                    start = c;
                }
            }
        }

        for (let c = 0; c < GRID; c++) {
            let start = 0;
            for (let r = 1; r <= GRID; r++) {
                const same = r < GRID && b[r][c] > 0 && b[r][c] === b[start][c];
                if (!same) {
                    const len = r - start;
                    if (len >= 3 && b[start][c] > 0) {
                        const cells = [];
                        for (let k = start; k < r; k++) cells.push(k * GRID + c);
                        runs.push({ cells, len, dir: 'v', value: b[start][c] });
                    }
                    start = r;
                }
            }
        }

        return runs;
    }

    function findMatches() {
        const set = new Set();
        findRuns().forEach(run => run.cells.forEach(i => set.add(i)));
        return set;
    }

    function hasPossibleMove() {
        const b = state.board;
        for (let r = 0; r < GRID; r++) {
            for (let c = 0; c < GRID; c++) {
                if (b[r][c] <= 0) continue;
                if (c < GRID - 1 && b[r][c + 1] > 0) {
                    swapCells({ r, c }, { r, c: c + 1 });
                    const ok = findMatches().size > 0;
                    swapCells({ r, c }, { r, c: c + 1 });
                    if (ok) return true;
                }
                if (r < GRID - 1 && b[r + 1][c] > 0) {
                    swapCells({ r, c }, { r: r + 1, c });
                    const ok = findMatches().size > 0;
                    swapCells({ r, c }, { r: r + 1, c });
                    if (ok) return true;
                }
            }
        }
        return false;
    }

    function makeBoard() {
        for (let attempt = 0; attempt < 60; attempt++) {
            const b = Array.from({ length: GRID }, () => Array(GRID).fill(0));
            for (let r = 0; r < GRID; r++) {
                for (let c = 0; c < GRID; c++) {
                    let v;
                    let guard = 0;
                    do {
                        v = randType();
                        guard++;
                    } while (guard < 40 && createsMatchAt(b, r, c, v));
                    b[r][c] = v;
                }
            }
            state.board = b;
            state.specials = emptySpecials();
            if (findMatches().size === 0 && hasPossibleMove()) return b;
        }
        return state.board;
    }

    /* ---------- 特殊方块 ---------- */
    function pickCreations(runs) {
        const creation = new Map();
        const hCells = new Set();
        const vCells = new Set();

        runs.forEach(run => {
            if (run.dir === 'h') run.cells.forEach(i => hCells.add(i));
            else run.cells.forEach(i => vCells.add(i));
        });

        runs.forEach(run => {
            let type = null;
            if (run.len >= 5) type = 'rainbow';
            else if (run.len === 4) type = run.dir === 'h' ? 'row' : 'col';
            if (!type) return;

            const mid = run.cells[Math.floor(run.len / 2)];
            const candidates = [mid].concat(run.cells);
            for (let i = 0; i < candidates.length; i++) {
                const idx = candidates[i];
                const r = Math.floor(idx / GRID);
                const c = idx % GRID;
                if (state.specials[r][c]) continue;
                if (creation.has(idx)) continue;
                creation.set(idx, type);
                break;
            }
        });

        // 横竖交叉形成炸弹
        hCells.forEach(idx => {
            if (vCells.has(idx)) creation.set(idx, 'bomb');
        });

        return Array.from(creation, ([idx, type]) => ({ idx, type }));
    }

    function expandSpecials(matched) {
        const queue = Array.from(matched);
        const done = new Set();

        while (queue.length) {
            const idx = queue.pop();
            if (done.has(idx)) continue;
            done.add(idx);

            const r = Math.floor(idx / GRID);
            const c = idx % GRID;
            const sp = state.specials[r][c];
            if (!sp) continue;

            const add = [];
            if (sp === 'row') {
                for (let cc = 0; cc < GRID; cc++) add.push(r * GRID + cc);
            } else if (sp === 'col') {
                for (let rr = 0; rr < GRID; rr++) add.push(rr * GRID + c);
            } else if (sp === 'bomb') {
                for (let dr = -1; dr <= 1; dr++) {
                    for (let dc = -1; dc <= 1; dc++) {
                        const rr = r + dr;
                        const cc = c + dc;
                        if (rr >= 0 && rr < GRID && cc >= 0 && cc < GRID) add.push(rr * GRID + cc);
                    }
                }
            } else if (sp === 'rainbow') {
                const v = state.board[r][c];
                if (v > 0) {
                    for (let rr = 0; rr < GRID; rr++) {
                        for (let cc = 0; cc < GRID; cc++) {
                            if (state.board[rr][cc] === v) add.push(rr * GRID + cc);
                        }
                    }
                }
            }

            add.forEach(i => {
                matched.add(i);
                queue.push(i);
            });
        }
    }

    /* ---------- 渲染 ---------- */
    function updateHud() {
        hudLevel.textContent = state.level;
        hudScore.textContent = state.score;
        hudMoves.textContent = Math.max(0, state.movesLeft);
        hudTarget.textContent = state.target;
    }

    function updateProps() {
        document.querySelectorAll('.prop').forEach(btn => {
            const name = btn.dataset.prop;
            const countEl = btn.querySelector('.count');
            if (countEl) countEl.textContent = state.props[name];
            btn.classList.toggle('empty', state.props[name] <= 0);
            btn.classList.toggle('armed', state.armed === name);
        });
        boardEl.classList.toggle('aiming', !!state.armed);
    }

    function render() {
        boardEl.innerHTML = '';
        for (let r = 0; r < GRID; r++) {
            for (let c = 0; c < GRID; c++) {
                const v = state.board[r][c];
                const sp = state.specials[r][c];
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.dataset.r = r;
                btn.dataset.c = c;

                if (v > 0) {
                    btn.className = 'tile t' + v + (sp ? ' sp-' + sp : '');
                    btn.innerHTML = '<span class="num">' + v + '</span><i class="shine"></i>' +
                        (sp ? '<span class="sp-icon">' + SP_ICONS[sp] + '</span>' : '');
                    if (state.sel && state.sel.r === r && state.sel.c === c) {
                        btn.classList.add('sel');
                    }
                    btn.addEventListener('click', () => handleTile(r, c));
                } else {
                    btn.className = 'tile empty';
                    btn.disabled = true;
                }
                boardEl.appendChild(btn);
            }
        }
    }

    function markPop(matches) {
        matches.forEach(idx => {
            const el = boardEl.children[idx];
            if (el) el.classList.add('pop');
        });
    }

    function applyGravity() {
        for (let c = 0; c < GRID; c++) {
            let write = GRID - 1;
            for (let r = GRID - 1; r >= 0; r--) {
                const v = state.board[r][c];
                if (v > 0) {
                    const sp = state.specials[r][c];
                    state.board[write][c] = v;
                    state.specials[write][c] = sp;
                    if (write !== r) {
                        state.board[r][c] = 0;
                        state.specials[r][c] = null;
                    }
                    write--;
                }
            }
            for (let r = write; r >= 0; r--) {
                state.board[r][c] = randType();
                state.specials[r][c] = null;
            }
        }
    }

    function showCombo(combo, gain) {
        comboTip.textContent = combo > 1 ? ('连击 x' + combo + '  +' + gain) : ('+' + gain);
        comboTip.classList.remove('show');
        void comboTip.offsetWidth;
        comboTip.classList.add('show');
    }

    function toast(text) {
        toastEl.textContent = text;
        toastEl.classList.add('show');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1400);
    }

    /* ---------- 交互 ---------- */
    function handleTile(r, c) {
        if (!state.playing || state.busy || state.board[r][c] <= 0) return;
        if (window.GameAudio) window.GameAudio.unlock();

        if (state.armed) {
            usePropAt(r, c);
            return;
        }

        if (!state.sel) {
            state.sel = { r, c };
            sfx('select');
            render();
            return;
        }

        const sel = state.sel;
        if (sel.r === r && sel.c === c) {
            state.sel = null;
            render();
            return;
        }

        if (Math.abs(sel.r - r) + Math.abs(sel.c - c) === 1) {
            state.sel = null;
            trySwap(sel, { r, c });
        } else {
            state.sel = { r, c };
            sfx('select');
            render();
        }
    }

    async function trySwap(a, b) {
        state.busy = true;
        swapCells(a, b);
        render();
        sfx('place');
        await sleep(130);

        const matches = findMatches();
        let seeds = null;

        if (matches.size === 0) {
            const seed = [];
            if (state.specials[a.r][a.c]) seed.push(a.r * GRID + a.c);
            if (state.specials[b.r][b.c]) seed.push(b.r * GRID + b.c);

            if (!seed.length) {
                swapCells(a, b);
                render();
                boardEl.classList.remove('shake');
                void boardEl.offsetWidth;
                boardEl.classList.add('shake');
                sfx('error');
                state.busy = false;
                return;
            }
            seeds = seed;
        }

        state.movesLeft--;
        updateHud();
        await resolveBoard(seeds);
    }

    async function resolveBoard(seed) {
        let pending = seed ? Array.from(seed) : null;
        let combo = 0;

        while (true) {
            const runs = findRuns();
            const matched = new Set();
            runs.forEach(run => run.cells.forEach(i => matched.add(i)));

            if (pending) {
                pending.forEach(i => matched.add(i));
                pending = null;
            }
            if (!matched.size) break;

            expandSpecials(matched);

            const creations = pickCreations(runs);
            creations.forEach(cr => matched.delete(cr.idx));

            if (!matched.size && !creations.length) break;

            combo++;
            const gain = matched.size * 10 * combo + creations.length * 20;
            state.score += gain;
            updateHud();
            showCombo(combo, gain);
            if (matched.size) markPop(matched);
            sfx(combo > 1 ? 'clear' : 'match');

            await sleep(230);

            matched.forEach(idx => {
                const r = Math.floor(idx / GRID);
                const c = idx % GRID;
                state.board[r][c] = 0;
                state.specials[r][c] = null;
            });

            creations.forEach(cr => {
                const r = Math.floor(cr.idx / GRID);
                const c = cr.idx % GRID;
                if (state.board[r][c] > 0) state.specials[r][c] = cr.type;
            });

            render();

            creations.forEach(cr => {
                const el = boardEl.children[cr.idx];
                if (el) el.classList.add('spawn');
            });

            await sleep(60);
            applyGravity();
            render();
            await sleep(170);
        }

        if (!hasPossibleMove()) {
            toast('没有可消除的组合，重新排列～');
            makeBoard();
            render();
            await sleep(220);
        }

        state.busy = false;
        updateProps();
        checkLevelState();
    }

    /* ---------- 道具 ---------- */
    function onPropClick(name) {
        if (!state.playing || state.busy) return;
        if (state.props[name] <= 0) {
            toast('这个道具用完啦');
            return;
        }

        if (state.sel) {
            state.sel = null;
            render();
        }

        if (name === 'shuffle') {
            useShuffle();
            return;
        }

        state.armed = state.armed === name ? null : name;
        sfx('select');
        updateProps();
        if (state.armed) {
            toast(name === 'hammer' ? '点击一个数字敲碎它' : '点击一个数字炸开周围 3×3');
        }
    }

    async function useShuffle() {
        state.busy = true;
        state.props.shuffle--;
        state.armed = null;
        updateProps();

        makeBoard();
        render();
        sfx('clear');
        toast('棋盘重新排列～');

        await sleep(220);
        state.busy = false;
        updateProps();
    }

    async function usePropAt(r, c) {
        const name = state.armed;
        if (!name || state.board[r][c] <= 0) return;

        const seed = new Set();
        if (name === 'hammer') {
            seed.add(r * GRID + c);
        } else if (name === 'bomb') {
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    const rr = r + dr;
                    const cc = c + dc;
                    if (rr >= 0 && rr < GRID && cc >= 0 && cc < GRID && state.board[rr][cc] > 0) {
                        seed.add(rr * GRID + cc);
                    }
                }
            }
        } else {
            return;
        }

        state.props[name]--;
        state.armed = null;
        state.busy = true;
        updateProps();
        sfx('place');

        await resolveBoard(seed);
    }

    /* ---------- 流程 ---------- */
    function checkLevelState() {
        if (state.score >= state.target) {
            state.playing = false;
            state.armed = null;
            updateProps();
            sfx('win');
            showOverlay('win');
        } else if (state.movesLeft <= 0) {
            state.playing = false;
            state.armed = null;
            updateProps();
            sfx('lose');
            showOverlay('lose');
        }
    }

    function showOverlay(mode) {
        overlay.dataset.mode = mode;
        if (mode === 'win') {
            overlayIcon.textContent = '🎉';
            overlayTitle.textContent = '过关啦！';
            overlayText.textContent = '第 ' + state.level + ' 关完成，得分 ' + state.score + ' 分！';
            overlayBtn.textContent = '进入第 ' + (state.level + 1) + ' 关';
        } else if (mode === 'lose') {
            overlayIcon.textContent = '😵';
            overlayTitle.textContent = '步数用完啦';
            overlayText.textContent = '本关得分 ' + state.score + ' / 目标 ' + state.target + '，再试一次吧！';
            overlayBtn.textContent = '重试本关';
        } else {
            overlayIcon.textContent = '🔢';
            overlayTitle.textContent = '数字联盟爱消除';
            overlayText.textContent = '交换相邻数字，三个连线消除；四连生成火箭、五连生成彩虹、拐角生成炸弹，善用道具拿高分！';
            overlayBtn.textContent = '开始游戏';
        }
        overlay.classList.remove('hidden');
    }

    function startLevel(level) {
        state.level = level;
        state.score = 0;
        state.movesLeft = MOVES;
        state.target = 500 + (level - 1) * 300;
        state.sel = null;
        state.busy = false;
        state.playing = true;
        state.armed = null;
        state.props = { hammer: 2, bomb: 1, shuffle: 1 };

        makeBoard();
        updateHud();
        updateProps();
        render();
        overlay.classList.add('hidden');

        if (window.GameAudio) {
            window.GameAudio.unlock();
            window.GameAudio.startBgm();
        }
    }

    overlayBtn.addEventListener('click', () => {
        sfx('click');
        const mode = overlay.dataset.mode || 'start';
        if (mode === 'win') {
            startLevel(state.level + 1);
        } else if (mode === 'lose') {
            startLevel(state.level);
        } else {
            startLevel(1);
        }
    });

    document.querySelectorAll('.prop').forEach(btn => {
        btn.addEventListener('click', () => onPropClick(btn.dataset.prop));
    });

    // 初始展示
    makeBoard();
    updateHud();
    updateProps();
    render();
})();
