/* ===== 多牛百变方块 ===== */

(() => {
    'use strict';

    const GRID = 10;
    const BEST_KEY = 'block_puzzle_best';
    const COLORS = 6;

    const boardEl = document.getElementById('board');
    const trayEl = document.getElementById('tray');
    const hudScore = document.getElementById('hudScore');
    const hudBest = document.getElementById('hudBest');
    const hudLines = document.getElementById('hudLines');
    const overlay = document.getElementById('overlay');
    const overlayIcon = document.getElementById('overlayIcon');
    const overlayTitle = document.getElementById('overlayTitle');
    const overlayText = document.getElementById('overlayText');
    const overlayBtn = document.getElementById('overlayBtn');
    const toastEl = document.getElementById('toast');

    /* 所有方块形状（行列偏移） */
    const SHAPES = [
        [[0, 0]],
        [[0, 0], [1, 0]],
        [[0, 0], [0, 1]],
        [[0, 0], [1, 0], [2, 0]],
        [[0, 0], [0, 1], [0, 2]],
        [[0, 0], [1, 0], [0, 1], [1, 1]],
        [[0, 0], [1, 0], [2, 0], [2, 1]],
        [[0, 1], [1, 1], [2, 1], [2, 0]],
        [[0, 0], [1, 0], [2, 0], [1, 1]],
        [[1, 0], [2, 0], [0, 1], [1, 1]],
        [[0, 0], [1, 0], [1, 1], [2, 1]],
        [[0, 0], [1, 0], [2, 0], [3, 0]],
        [[0, 0], [0, 1], [0, 2], [0, 3]],
        [[0, 0], [1, 0], [0, 1]],
        [[1, 0], [1, 1], [0, 1]],
        [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2]],
        [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2]],
        [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]]
    ];

    const state = {
        board: [],
        tray: [],
        selected: null,
        score: 0,
        lines: 0,
        playing: false,
        busy: false
    };

    let best = parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0;
    let previewCells = [];
    let toastTimer = null;
    const canHover = window.matchMedia && window.matchMedia('(hover: hover)').matches;

    function sfx(name) {
        if (window.GameAudio) window.GameAudio.sfx(name);
    }

    function sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    function emptyBoard() {
        return Array.from({ length: GRID }, () => Array(GRID).fill(0));
    }

    function shapeSize(shape) {
        let h = 0;
        let w = 0;
        shape.forEach(([r, c]) => {
            if (r + 1 > h) h = r + 1;
            if (c + 1 > w) w = c + 1;
        });
        return { h, w };
    }

    function randomPiece() {
        const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
        return {
            shape,
            color: 1 + Math.floor(Math.random() * COLORS),
            used: false
        };
    }

    function newTray() {
        state.tray = [randomPiece(), randomPiece(), randomPiece()];
        state.selected = null;
    }

    function updateHud() {
        hudScore.textContent = state.score;
        hudBest.textContent = Math.max(best, state.score);
        hudLines.textContent = state.lines;
    }

    function toast(text) {
        toastEl.textContent = text;
        toastEl.classList.add('show');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1400);
    }

    /* ---------- 渲染 ---------- */
    function renderBoard() {
        boardEl.innerHTML = '';
        for (let r = 0; r < GRID; r++) {
            for (let c = 0; c < GRID; c++) {
                const v = state.board[r][c];
                const cell = document.createElement('div');
                cell.className = 'cell' + (v ? ' c' + v : '');
                cell.dataset.r = r;
                cell.dataset.c = c;
                cell.addEventListener('click', () => onCellClick(r, c));
                if (canHover) {
                    cell.addEventListener('mouseenter', () => showPreview(r, c));
                    cell.addEventListener('mouseleave', clearPreview);
                }
                boardEl.appendChild(cell);
            }
        }
    }

    function renderTray() {
        trayEl.innerHTML = '';
        state.tray.forEach((piece, i) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'piece' +
                (piece.used ? ' used' : '') +
                (state.selected === i ? ' selected' : '');
            btn.dataset.i = i;

            const { h, w } = shapeSize(piece.shape);
            const grid = document.createElement('div');
            grid.className = 'piece-grid';
            grid.style.gridTemplateColumns = 'repeat(' + w + ', 1fr)';

            const set = new Set(piece.shape.map(([r, c]) => r * 10 + c));
            for (let r = 0; r < h; r++) {
                for (let c = 0; c < w; c++) {
                    const pc = document.createElement('i');
                    pc.className = 'pcell' + (set.has(r * 10 + c) ? ' on c' + piece.color : '');
                    grid.appendChild(pc);
                }
            }

            btn.appendChild(grid);
            btn.addEventListener('click', () => selectPiece(i));
            trayEl.appendChild(btn);
        });
    }

    function clearPreview() {
        previewCells.forEach(el => {
            el.classList.remove('ghost', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6');
        });
        previewCells = [];
    }

    function showPreview(r0, c0) {
        if (!state.playing || state.busy || state.selected === null) return;
        const piece = state.tray[state.selected];
        if (!piece || piece.used) return;
        clearPreview();
        if (!canPlace(piece, r0, c0)) return;

        piece.shape.forEach(([dr, dc]) => {
            const idx = (r0 + dr) * GRID + (c0 + dc);
            const el = boardEl.children[idx];
            if (el) {
                el.classList.add('ghost', 'c' + piece.color);
                previewCells.push(el);
            }
        });
    }

    /* ---------- 规则 ---------- */
    function canPlace(piece, r0, c0) {
        for (let i = 0; i < piece.shape.length; i++) {
            const rr = r0 + piece.shape[i][0];
            const cc = c0 + piece.shape[i][1];
            if (rr < 0 || rr >= GRID || cc < 0 || cc >= GRID) return false;
            if (state.board[rr][cc] !== 0) return false;
        }
        return true;
    }

    function canPlaceAnywhere(piece) {
        const { h, w } = shapeSize(piece.shape);
        for (let r = 0; r <= GRID - h; r++) {
            for (let c = 0; c <= GRID - w; c++) {
                if (canPlace(piece, r, c)) return true;
            }
        }
        return false;
    }

    function selectPiece(i) {
        if (!state.playing || state.busy) return;
        const piece = state.tray[i];
        if (!piece || piece.used) return;
        clearPreview();
        state.selected = state.selected === i ? null : i;
        sfx('select');
        renderTray();
    }

    function onCellClick(r, c) {
        if (!state.playing || state.busy) return;
        if (window.GameAudio) window.GameAudio.unlock();
        if (state.selected === null) {
            toast('先在下方选一个方块');
            return;
        }
        placeAt(r, c);
    }

    async function placeAt(r0, c0) {
        const piece = state.tray[state.selected];
        if (!piece || piece.used) return;

        if (!canPlace(piece, r0, c0)) {
            const btn = trayEl.children[state.selected];
            if (btn) {
                btn.classList.remove('shake');
                void btn.offsetWidth;
                btn.classList.add('shake');
            }
            toast('这里放不下，换个位置～');
            sfx('error');
            return;
        }

        state.busy = true;
        clearPreview();

        piece.shape.forEach(([dr, dc]) => {
            state.board[r0 + dr][c0 + dc] = piece.color;
        });
        piece.used = true;
        state.selected = null;
        state.score += piece.shape.length * 5;
        updateHud();
        renderBoard();
        renderTray();
        sfx('place');

        await sleep(80);
        await clearLines();

        if (state.tray.every(p => p.used)) {
            newTray();
            renderTray();
        }

        updateHud();
        state.busy = false;
        checkGameOver();
    }

    async function clearLines() {
        const rows = [];
        const cols = [];

        for (let r = 0; r < GRID; r++) {
            let full = true;
            for (let c = 0; c < GRID; c++) {
                if (state.board[r][c] === 0) { full = false; break; }
            }
            if (full) rows.push(r);
        }
        for (let c = 0; c < GRID; c++) {
            let full = true;
            for (let r = 0; r < GRID; r++) {
                if (state.board[r][c] === 0) { full = false; break; }
            }
            if (full) cols.push(c);
        }

        if (!rows.length && !cols.length) return;

        const set = new Set();
        rows.forEach(r => {
            for (let c = 0; c < GRID; c++) set.add(r * GRID + c);
        });
        cols.forEach(c => {
            for (let r = 0; r < GRID; r++) set.add(r * GRID + c);
        });

        set.forEach(idx => {
            const el = boardEl.children[idx];
            if (el) el.classList.add('clear');
        });

        const lineCount = rows.length + cols.length;
        sfx(lineCount > 1 ? 'clear' : 'match');
        await sleep(270);

        set.forEach(idx => {
            state.board[Math.floor(idx / GRID)][idx % GRID] = 0;
        });

        const bonus = lineCount * 100 + Math.max(0, lineCount - 1) * 50;
        state.lines += lineCount;
        state.score += bonus;
        updateHud();
        toast('消除 ' + lineCount + ' 线  +' + bonus);
        renderBoard();
        sfx('coin');
        await sleep(80);
    }

    function checkGameOver() {
        if (!state.playing) return;
        const remaining = state.tray.filter(p => !p.used);
        if (!remaining.length) return;

        const any = remaining.some(p => canPlaceAnywhere(p));
        if (any) return;

        state.playing = false;
        if (state.score > best) {
            best = state.score;
            try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) { /* ignore */ }
        }
        updateHud();
        sfx('lose');

        overlay.dataset.mode = 'over';
        overlayIcon.textContent = '😵';
        overlayTitle.textContent = '方块放不下啦';
        overlayText.textContent = '本局得分 ' + state.score + ' 分，最高 ' + best + ' 分，再来挑战一次吧！';
        overlayBtn.textContent = '再来一局';
        overlay.classList.remove('hidden');
    }

    /* ---------- 流程 ---------- */
    function startGame() {
        state.board = emptyBoard();
        state.score = 0;
        state.lines = 0;
        state.selected = null;
        state.busy = false;
        state.playing = true;

        newTray();
        renderBoard();
        renderTray();
        updateHud();
        overlay.classList.add('hidden');

        if (window.GameAudio) {
            window.GameAudio.unlock();
            window.GameAudio.startBgm();
        }
    }

    overlayBtn.addEventListener('click', () => {
        sfx('click');
        startGame();
    });

    // 初始画面
    state.board = emptyBoard();
    newTray();
    renderBoard();
    renderTray();
    updateHud();
})();
