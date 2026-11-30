/* ===== 数字联盟爱消除 ===== */

(() => {
    'use strict';

    const GRID = 8;
    const TYPES = 5;
    const MOVES = 25;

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
        level: 1,
        score: 0,
        movesLeft: MOVES,
        target: 500,
        sel: null,
        busy: false,
        playing: false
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

    function createsMatchAt(b, r, c, v) {
        if (c >= 2 && b[r][c - 1] === v && b[r][c - 2] === v) return true;
        if (r >= 2 && b[r - 1][c] === v && b[r - 2][c] === v) return true;
        return false;
    }

    function swapCells(a, b) {
        const tmp = state.board[a.r][a.c];
        state.board[a.r][a.c] = state.board[b.r][b.c];
        state.board[b.r][b.c] = tmp;
    }

    function findMatches() {
        const set = new Set();
        const b = state.board;

        for (let r = 0; r < GRID; r++) {
            let start = 0;
            for (let c = 1; c <= GRID; c++) {
                const same = c < GRID && b[r][c] > 0 && b[r][c] === b[r][start];
                if (!same) {
                    if (c - start >= 3 && b[r][start] > 0) {
                        for (let k = start; k < c; k++) set.add(r * GRID + k);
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
                    if (r - start >= 3 && b[start][c] > 0) {
                        for (let k = start; k < r; k++) set.add(k * GRID + c);
                    }
                    start = r;
                }
            }
        }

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
            if (findMatches().size === 0 && hasPossibleMove()) return b;
        }
        return state.board;
    }

    function updateHud() {
        hudLevel.textContent = state.level;
        hudScore.textContent = state.score;
        hudMoves.textContent = Math.max(0, state.movesLeft);
        hudTarget.textContent = state.target;
    }

    function render() {
        boardEl.innerHTML = '';
        for (let r = 0; r < GRID; r++) {
            for (let c = 0; c < GRID; c++) {
                const v = state.board[r][c];
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.dataset.r = r;
                btn.dataset.c = c;

                if (v > 0) {
                    btn.className = 'tile t' + v;
                    btn.innerHTML = '<span class="num">' + v + '</span><i class="shine"></i>';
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
            const r = Math.floor(idx / GRID);
            const c = idx % GRID;
            const el = boardEl.children[r * GRID + c];
            if (el) el.classList.add('pop');
        });
    }

    function applyGravity() {
        for (let c = 0; c < GRID; c++) {
            let write = GRID - 1;
            for (let r = GRID - 1; r >= 0; r--) {
                const v = state.board[r][c];
                if (v > 0) {
                    state.board[write][c] = v;
                    write--;
                }
            }
            for (let r = write; r >= 0; r--) {
                state.board[r][c] = randType();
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

    function handleTile(r, c) {
        if (!state.playing || state.busy || state.board[r][c] <= 0) return;
        if (window.GameAudio) window.GameAudio.unlock();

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

        if (findMatches().size === 0) {
            swapCells(a, b);
            render();
            boardEl.classList.remove('shake');
            void boardEl.offsetWidth;
            boardEl.classList.add('shake');
            sfx('error');
            state.busy = false;
            return;
        }

        state.movesLeft--;
        updateHud();
        await resolveBoard();
    }

    async function resolveBoard() {
        let combo = 0;

        while (true) {
            const matches = findMatches();
            if (!matches.size) break;

            combo++;
            const gain = matches.size * 10 * combo;
            state.score += gain;
            updateHud();
            showCombo(combo, gain);
            markPop(matches);
            sfx(combo > 1 ? 'clear' : 'match');

            await sleep(230);
            matches.forEach(idx => {
                state.board[Math.floor(idx / GRID)][idx % GRID] = -1;
            });
            render();
            await sleep(50);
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
        checkLevelState();
    }

    function checkLevelState() {
        if (state.score >= state.target) {
            state.playing = false;
            sfx('win');
            showOverlay('win');
        } else if (state.movesLeft <= 0) {
            state.playing = false;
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
            overlayText.textContent = '交换相邻数字，三个相同数字连成一线就能消除，达到目标分数即可过关！';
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

        makeBoard();
        updateHud();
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

    // 初始展示
    makeBoard();
    updateHud();
    render();
})();
