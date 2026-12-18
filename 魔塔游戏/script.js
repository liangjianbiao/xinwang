// ========== 设计令牌（马卡龙糖果） ==========
const C = {
    bgDeep:   '#F6ECFE',
    bgMid:    '#FBEFF8',
    bgLite:   '#EAF4FF',
    tileBase: '#E9DFF9',
    wallDark: '#6E55B8',
    wallMid:  '#C0A8F2',
    wallLine: '#A988E8',
    wallLite: '#FDFAFF',
    floorDark:'#E9DFF9',
    floorLite:'#FDFAFF',
    floorBorder:'#D9C8F7',
    hero:     '#FF8FB3',
    heroLite: '#FFC2D8',
    heroDeep: '#F06292',
    berry:    '#FF8FB3',
    berryLite:'#FFC2D8',
    berryDeep:'#F06292',
    brand:    '#5BB8EE',
    brandLite:'#A5E0FA',
    brandDeep:'#3E95D6',
    calm:     '#7FD9B0',
    calmLite: '#BDEED7',
    calmDeep: '#44B887',
    dawn:     '#FFB061',
    gold:     '#FFD76E',
    goldLite: '#FFEBA2',
    goldDeep: '#E8B53D',
    redKey:   '#F06292',
    redKeyLite:'#FFC2D8',
    blueKey:  '#3E95D6',
    blueKeyLite:'#A5E0FA',
    yellowKey:'#E8B53D',
    yellowKeyLite:'#FFEBA2',
    doorRed:  '#F06292',
    doorYellow:'#E8B53D',
    doorBlue: '#3E95D6',
    potFill:  '#FF8FB3',
    sword:    '#FFD76E',
    shield:   '#5BB8EE',
    whiteText:'#FFFDF8',
    grayText: '#8E74D6',
    darkText: '#6E55B8',
    darkFill: '#A9782B'
};

const TILE = {
    FLOOR: 0, WALL: 1, RED_DOOR: 2, YELLOW_DOOR: 3, BLUE_DOOR: 4,
    STAIRS_UP: 5, STAIRS_DOWN: 6,
    RED_KEY: 10, YELLOW_KEY: 11, BLUE_KEY: 12,
    POTION: 13, BIG_POTION: 14,
    SWORD: 15, SHIELD: 16,
    GOLD: 17,
    SHOP_ATK: 30, SHOP_DEF: 31, SHOP_HP: 32,
    MONSTER_SLIME: 20, MONSTER_BAT: 21, MONSTER_SKELETON: 22,
    MONSTER_ZOMBIE: 23, MONSTER_GHOST: 24, MONSTER_ORC: 25,
    MONSTER_DEMON: 26, MONSTER_DRAGON: 27
};

const TILE_SIZE = 40;
const MAP_W = 16;
const MAP_H = 12;

const monsterDefs = {
    [TILE.MONSTER_SLIME]:   { name: '史莱姆', hp: 40,  atk: 8,  def: 1,  gold: 2,  emoji: '🟢' },
    [TILE.MONSTER_BAT]:     { name: '蝙蝠',   hp: 35,  atk: 10, def: 2,  gold: 4,  emoji: '🦇' },
    [TILE.MONSTER_SKELETON]:{ name: '骷髅',   hp: 70,  atk: 14, def: 4,  gold: 6,  emoji: '💀' },
    [TILE.MONSTER_ZOMBIE]:  { name: '僵尸',   hp: 100, atk: 18, def: 8,  gold: 10, emoji: '🧟' },
    [TILE.MONSTER_GHOST]:   { name: '幽灵',   hp: 80,  atk: 22, def: 10, gold: 14, emoji: '👻' },
    [TILE.MONSTER_ORC]:     { name: '兽人',   hp: 100, atk: 22, def: 12, gold: 18, emoji: '👹' },
    [TILE.MONSTER_DEMON]:   { name: '恶魔',   hp: 150, atk: 28, def: 16, gold: 30, emoji: '😈' },
    [TILE.MONSTER_DRAGON]:  { name: '恶龙',   hp: 200, atk: 35, def: 15, gold: 150,emoji: '🐉' }
};

const floors = [
    {
        name: '第 1 层',
        map: [
            [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
            [1,0,0,0,0,0,0,1,0,0,0,0,0,0,0,1],
            [1,0,13,0,10,20,0,1,0,20,0,0,13,0,0,1],
            [1,0,0,0,0,0,0,2,0,0,0,0,0,0,0,1],
            [1,0,20,0,0,17,0,1,0,0,11,0,0,20,0,1],
            [1,0,0,0,0,0,0,1,0,0,0,0,0,0,0,1],
            [1,1,1,1,1,1,1,1,3,1,1,1,1,1,1,1],
            [1,0,0,0,0,20,0,0,0,20,0,0,0,0,0,1],
            [1,0,17,0,0,0,0,0,0,0,0,0,17,0,0,1],
            [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
            [1,0,20,0,6,0,0,0,0,0,0,0,0,20,0,1],
            [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
        ],
        spawn: { x: 1, y: 1 },
        stairsDown: { x: 4, y: 10 }
    },
    {
        name: '第 2 层',
        map: [
            [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
            [1,0,0,0,5,21,0,1,0,0,0,21,0,0,0,1],
            [1,0,11,0,0,0,0,3,0,0,0,0,0,11,0,1],
            [1,0,0,0,14,0,0,1,1,0,0,14,0,0,0,1],
            [1,3,1,1,1,1,1,1,1,1,1,1,1,1,0,1],
            [1,0,0,0,0,21,0,0,0,0,0,0,0,21,0,1],
            [1,0,21,0,0,0,0,0,0,0,0,0,0,0,0,1],
            [1,0,0,0,11,0,0,1,1,0,0,0,21,0,0,1],
            [1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1],
            [1,0,0,0,0,0,0,0,0,0,21,0,0,0,0,1],
            [1,0,21,0,0,6,0,0,0,21,0,0,0,0,0,1],
            [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
        ],
        spawn: { x: 4, y: 10 },
        stairsDown: { x: 5, y: 10 },
        stairsUp: { x: 4, y: 1 }
    },
    {
        name: '第 3 层',
        map: [
            [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
            [1,0,0,0,22,0,0,1,0,0,0,22,0,0,0,1],
            [1,0,15,0,0,0,0,15,0,0,0,0,0,12,0,1],
            [1,0,0,0,22,0,0,5,1,0,0,22,0,0,0,1],
            [1,0,0,0,0,0,11,0,0,11,0,0,0,0,0,1],
            [1,1,1,2,1,1,1,1,1,1,1,2,1,1,1,1],
            [1,0,0,0,0,22,0,0,0,0,0,0,0,22,0,1],
            [1,0,16,0,0,0,0,13,0,0,0,0,0,0,0,1],
            [1,0,0,0,22,0,0,0,0,0,0,22,0,0,0,1],
            [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
            [1,0,22,0,0,6,0,0,0,22,0,0,0,0,0,1],
            [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
        ],
        spawn: { x: 4, y: 10 },
        stairsDown: { x: 5, y: 10 },
        stairsUp: { x: 7, y: 3 }
    },
    {
        name: '第 4 层',
        map: [
            [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
            [1,0,0,0,24,0,0,0,0,0,0,24,0,0,0,1],
            [1,0,14,0,0,0,11,1,1,11,0,0,0,16,0,1],
            [1,0,0,0,24,0,0,5,1,0,0,24,0,0,0,1],
            [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
            [1,0,1,1,1,1,1,1,1,1,1,1,1,1,4,1],
            [1,0,0,0,24,0,0,0,0,0,0,24,0,0,0,1],
            [1,0,13,0,0,0,0,2,2,0,0,0,0,13,0,1],
            [1,0,0,0,24,0,0,0,0,0,0,24,0,0,0,1],
            [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
            [1,0,24,0,0,6,0,0,0,24,0,0,0,0,0,1],
            [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
        ],
        spawn: { x: 4, y: 10 },
        stairsDown: { x: 5, y: 10 },
        stairsUp: { x: 7, y: 3 }
    },
    {
        name: '第 5 层',
        map: [
            [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
            [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
            [1,0,14,0,0,0,25,0,0,25,0,0,14,0,0,1],
            [1,0,0,0,25,0,0,0,0,0,0,25,0,0,0,1],
            [1,0,25,0,0,0,15,15,0,0,25,0,0,0,0,1],
            [1,0,0,0,26,0,0,0,0,26,0,0,0,0,0,1],
            [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
            [1,0,15,0,26,0,0,27,0,0,26,0,15,0,0,1],
            [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
            [1,0,25,0,0,0,25,0,0,25,0,0,25,0,0,1],
            [1,0,0,0,0,5,0,0,0,0,0,0,0,0,0,1],
            [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
        ],
        spawn: { x: 1, y: 10 },
        stairsUp: { x: 5, y: 10 }
    }
];

const player = {
    x: 1, y: 1,
    hp: 1000, maxHp: 1000,
    atk: 10, def: 10,
    gold: 0,
    redKeys: 0, yellowKeys: 0, blueKeys: 0,
    floor: 0
};

let canvas, ctx;
let gameMap = null;
let gameOver = false;
let lastTouchTime = 0;
let keyListenerAdded = false;
let canvasEventsAdded = false;
let mobileEventsAdded = false;
let lastMoveSfx = 0;
let renderLoopStarted = false;
let stairHighlightUntil = 0;
let stairHighlightDir = null;

// 每层地图只生成一次，上下楼往返时保留已开的门、已杀的怪、已捡的道具
const floorMaps = [];

function getFloorMap(idx) {
    if (!floorMaps[idx]) floorMaps[idx] = floors[idx].map.map(row => [...row]);
    return floorMaps[idx];
}

function initGame() {
    canvas = document.getElementById('game-canvas');
    ctx = canvas.getContext('2d');

    floorMaps.length = 0;
    stairHighlightUntil = 0;
    stairHighlightDir = null;

    player.x = floors[0].spawn.x;
    player.y = floors[0].spawn.y;
    player.hp = 1000; player.maxHp = 1000;
    player.atk = 10; player.def = 10;
    player.gold = 0;
    player.redKeys = 0; player.yellowKeys = 0; player.blueKeys = 0;
    player.floor = 0;
    gameOver = false;

    loadFloor(0);
    updateStats();
    hideModal();

    if (!keyListenerAdded) {
        document.addEventListener('keydown', handleKeyDown);
        keyListenerAdded = true;
    }

    setupMobileControls();
    setupCanvasClick();

    draw();
    startRenderLoop();
}

// 楼梯需要呼吸式闪动，用长期渲染循环驱动重绘
function startRenderLoop() {
    if (renderLoopStarted) return;
    renderLoopStarted = true;
    let lastTs = 0;
    const frame = (ts) => {
        // 限制约 30fps，只为驱动楼梯呼吸效果，避免无谓耗电
        if (ts - lastTs > 33) {
            lastTs = ts;
            draw();
        }
        requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
}

function setupMobileControls() {
    if (mobileEventsAdded) return;
    mobileEventsAdded = true;
    const buttons = document.querySelectorAll('.ctrl-btn');
    buttons.forEach(btn => {
        const dir = btn.getAttribute('data-dir');
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            handleDirPress(dir);
        });
        btn.addEventListener('touchstart', function(e) {
            e.preventDefault();
            handleDirPress(dir);
        }, { passive: false });
    });
}

function handleDirPress(dir) {
    if (gameOver) return;
    const now = Date.now();
    if (now - lastTouchTime < 200) return;
    lastTouchTime = now;

    switch(dir) {
        case 'up': movePlayer(0, -1); break;
        case 'down': movePlayer(0, 1); break;
        case 'left': movePlayer(-1, 0); break;
        case 'right': movePlayer(1, 0); break;
        case 'center': waitPlayer(); break;
    }
}

function setupCanvasClick() {
    if (canvasEventsAdded) return;
    canvasEventsAdded = true;
    canvas.addEventListener('click', handleCanvasClick);
    canvas.addEventListener('touchstart', function(e) {
        e.preventDefault();
        const touch = e.touches[0];
        const rect = canvas.getBoundingClientRect();
        const cx = touch.clientX - rect.left;
        const cy = touch.clientY - rect.top;
        handleCanvasInteraction(cx, cy);
    }, { passive: false });
}

function handleCanvasClick(e) {
    const rect = canvas.getBoundingClientRect();
    const cx = (e.clientX || e.pageX) - rect.left;
    const cy = (e.clientY || e.pageY) - rect.top;
    handleCanvasInteraction(cx, cy);
}

function handleCanvasInteraction(cx, cy) {
    if (gameOver) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const tileSize = Math.min(
        Math.floor(canvas.width / MAP_W),
        Math.floor(canvas.height / MAP_H)
    );

    const offsetX = Math.floor((canvas.width - tileSize * MAP_W) / 2);
    const offsetY = Math.floor((canvas.height - tileSize * MAP_H) / 2);

    const canvasX = cx * scaleX;
    const canvasY = cy * scaleY;

    const tx = Math.floor((canvasX - offsetX) / tileSize);
    const ty = Math.floor((canvasY - offsetY) / tileSize);

    if (tx < 0 || tx >= MAP_W || ty < 0 || ty >= MAP_H) return;

    const dx = tx - player.x;
    const dy = ty - player.y;

    if (Math.abs(dx) + Math.abs(dy) === 1) {
        movePlayer(dx, dy);
    } else if (dx === 0 && dy === 0) {
        waitPlayer();
    } else {
        let stepX = 0, stepY = 0;
        if (Math.abs(dx) > Math.abs(dy)) {
            stepX = dx > 0 ? 1 : -1;
        } else {
            stepY = dy > 0 ? 1 : -1;
        }
        movePlayer(stepX, stepY);
    }
}

function loadFloor(floorIdx) {
    player.floor = floorIdx;
    const floor = floors[floorIdx];
    gameMap = getFloorMap(floorIdx);

    player.x = floor.spawn.x;
    player.y = floor.spawn.y;

    stairHighlightDir = null;
    stairHighlightUntil = 0;

    updateFloorButtons();
    showInfo(`你来到了 ${floor.name}`);
}

function updateFloorButtons() {
    const container = document.getElementById('floor-buttons');
    const infoEl = document.getElementById('stairs-info');
    const floor = floors[player.floor];
    if (!container) return;
    container.innerHTML = '';

    const atUp = !!floor.stairsUp && player.x === floor.stairsUp.x && player.y === floor.stairsUp.y;
    const atDown = !!floor.stairsDown && player.x === floor.stairsDown.x && player.y === floor.stairsDown.y;

    if (player.floor > 0 && floor.stairsUp) {
        const btnUp = document.createElement('button');
        btnUp.className = 'floor-btn' + (atUp ? ' active' : '');
        btnUp.innerHTML = '<i class="fas fa-arrow-up"></i> 上楼';
        btnUp.onclick = () => travelStairs('up');
        container.appendChild(btnUp);
    }

    if (player.floor < floors.length - 1 && floor.stairsDown) {
        const btnDown = document.createElement('button');
        btnDown.className = 'floor-btn' + (atDown ? ' active' : '');
        btnDown.innerHTML = '<i class="fas fa-arrow-down"></i> 下楼';
        btnDown.onclick = () => travelStairs('down');
        container.appendChild(btnDown);
    }

    if (infoEl) {
        const lines = [];
        if (floor.stairsUp) {
            lines.push(`<span class="stairs-line up">⬆ 上楼口 第 ${floor.stairsUp.y + 1} 行 · 第 ${floor.stairsUp.x + 1} 列</span>`);
        }
        if (floor.stairsDown) {
            lines.push(`<span class="stairs-line down">⬇ 下楼口 第 ${floor.stairsDown.y + 1} 行 · 第 ${floor.stairsDown.x + 1} 列</span>`);
        }
        if (!lines.length) lines.push('<span class="stairs-line">本层没有楼梯</span>');
        infoEl.innerHTML = lines.join('');
    }
}

// 上下楼统一入口：站在楼梯口才生效，否则指出楼梯坐标并让它闪一下
function travelStairs(dir) {
    if (gameOver) return false;
    const floor = floors[player.floor];
    const pos = dir === 'up' ? floor.stairsUp : floor.stairsDown;
    if (!pos) return false;

    if (player.x !== pos.x || player.y !== pos.y) {
        stairHighlightDir = dir;
        stairHighlightUntil = performance.now() + 2400;
        showInfo(`${dir === 'up' ? '⬆ 上楼口' : '⬇ 下楼口'}在 第 ${pos.y + 1} 行 · 第 ${pos.x + 1} 列，跟着闪光的箭头走过去`);
        if (window.GameAudio) GameAudio.sfx('tap');
        draw();
        return false;
    }

    const nextFloor = dir === 'up' ? player.floor - 1 : player.floor + 1;
    if (nextFloor < 0 || nextFloor >= floors.length) return false;
    enterFloor(nextFloor, dir);
    return true;
}

function enterFloor(idx, dir) {
    loadFloor(idx);
    const nf = floors[idx];
    // 从对面楼梯口进场：下楼后用上一层的上行口，上楼后用上一层的下行口
    const arrive = dir === 'up' ? nf.stairsDown : nf.stairsUp;
    if (arrive) {
        player.x = arrive.x;
        player.y = arrive.y;
    }
    if (window.GameAudio) GameAudio.sfx('gate');
    updateStats();
    draw();
    checkGameState();
    showInfo(`${dir === 'up' ? '⬆ 上到' : '⬇ 下到'} ${nf.name}，你正站在${dir === 'up' ? '下行' : '上行'}楼梯口`);
}

function handleKeyDown(e) {
    if (gameOver) return;

    switch(e.key) {
        case 'ArrowUp': case 'w': case 'W': movePlayer(0, -1); e.preventDefault(); break;
        case 'ArrowDown': case 's': case 'S': movePlayer(0, 1); e.preventDefault(); break;
        case 'ArrowLeft': case 'a': case 'A': movePlayer(-1, 0); e.preventDefault(); break;
        case 'ArrowRight': case 'd': case 'D': movePlayer(1, 0); e.preventDefault(); break;
        case ' ': case '.': waitPlayer(); e.preventDefault(); break;
    }
}

function movePlayer(dx, dy) {
    if (gameOver) return;

    const nx = player.x + dx;
    const ny = player.y + dy;

    if (nx < 0 || nx >= MAP_W || ny < 0 || ny >= MAP_H) return;

    const tile = gameMap[ny][nx];

    if (tile === TILE.WALL) return;

    if (tile >= TILE.MONSTER_SLIME && tile <= TILE.MONSTER_DRAGON) {
        const def = monsterDefs[tile];
        showInfo(`⚔️ ${def.name}(攻${def.atk}/防${def.def}/血${def.hp}) - 即将战斗！`);
        attackMonster(nx, ny, tile);
        return;
    }

    if (tile === TILE.RED_DOOR) {
        if (player.redKeys > 0) {
            player.redKeys--;
            gameMap[ny][nx] = TILE.FLOOR;
            showInfo('打开了红色门！');
            if (window.GameAudio) GameAudio.sfx('gate');
        } else {
            showInfo('需要一把红钥匙！');
            return;
        }
    } else if (tile === TILE.YELLOW_DOOR) {
        if (player.yellowKeys > 0) {
            player.yellowKeys--;
            gameMap[ny][nx] = TILE.FLOOR;
            showInfo('打开了黄门！');
            if (window.GameAudio) GameAudio.sfx('gate');
        } else {
            showInfo('需要一把黄钥匙！');
            return;
        }
    } else if (tile === TILE.BLUE_DOOR) {
        if (player.blueKeys > 0) {
            player.blueKeys--;
            gameMap[ny][nx] = TILE.FLOOR;
            showInfo('打开了蓝门！');
            if (window.GameAudio) GameAudio.sfx('gate');
        } else {
            showInfo('需要一把蓝钥匙！');
            return;
        }
    }

    handleItemPickup(tile, nx, ny);

    player.x = nx;
    player.y = ny;
    if (window.GameAudio && Date.now() - lastMoveSfx > 150) { lastMoveSfx = Date.now(); GameAudio.sfx('move'); }

    if (tile === TILE.STAIRS_UP || tile === TILE.STAIRS_DOWN) {
        // 踩到楼梯格即换层，换层后不再执行后续的本层结算
        if (travelStairs(tile === TILE.STAIRS_UP ? 'up' : 'down')) return;
    }

    checkNearbyMonsters();
    updateStats();
    draw();
    checkGameState();
}

function checkNearbyMonsters() {
    const dirs = [[0,-1],[0,1],[-1,0],[1,0]];
    for (const [dx, dy] of dirs) {
        const nx = player.x + dx;
        const ny = player.y + dy;
        if (nx < 0 || nx >= MAP_W || ny < 0 || ny >= MAP_H) continue;
        const tile = gameMap[ny][nx];
        if (tile >= TILE.MONSTER_SLIME && tile <= TILE.MONSTER_DRAGON) {
            const def = monsterDefs[tile];
            showInfo(`👁️ 附近有${def.name}(攻${def.atk}/防${def.def}/血${def.hp})`);
            return;
        }
    }
}

function handleItemPickup(tile, x, y) {
    switch(tile) {
        case TILE.RED_KEY:
            player.redKeys++;
            showInfo('拾取了红钥匙！');
            break;
        case TILE.YELLOW_KEY:
            player.yellowKeys++;
            showInfo('拾取了黄钥匙！');
            break;
        case TILE.BLUE_KEY:
            player.blueKeys++;
            showInfo('拾取了蓝钥匙！');
            break;
        case TILE.POTION:
            player.hp = Math.min(player.maxHp, player.hp + 200);
            showInfo('喝了小药水，恢复200生命！');
            break;
        case TILE.BIG_POTION:
            player.hp = Math.min(player.maxHp, player.hp + 500);
            showInfo('喝了大药水，恢复500生命！');
            break;
        case TILE.SWORD:
            player.atk += 5;
            showInfo('装备了剑，攻击+5！');
            break;
        case TILE.SHIELD:
            player.def += 5;
            showInfo('装备了盾，防御+5！');
            break;
        case TILE.GOLD:
            player.gold += 10;
            showInfo('拾取了金币+10！');
            break;
        default:
            return;
    }
    if (window.GameAudio) GameAudio.sfx(tile === TILE.POTION || tile === TILE.BIG_POTION ? 'heal' : 'coin');
    gameMap[y][x] = TILE.FLOOR;
}

function attackMonster(mx, my, tileType) {
    const def = monsterDefs[tileType];
    const effectiveAtk = Math.max(1, player.atk - def.def);
    const effectiveDef = Math.max(0, def.atk - player.def);
    const rounds = Math.ceil(def.hp / effectiveAtk);
    const totalDamage = (rounds - 1) * effectiveDef;

    if (player.hp <= totalDamage) {
        player.hp = 0;
        gameOver = true;
        showGameOver(false);
        return;
    }

    player.hp -= totalDamage;
    player.gold += def.gold;
    if (window.GameAudio) GameAudio.sfx('hit');

    gameMap[my][mx] = TILE.FLOOR;
    showInfo(`⚔️ 击败${def.name}(攻${def.atk}/防${def.def}/血${def.hp})！获得${def.gold}金币，受到${totalDamage}伤害`);

    updateStats();
    draw();
    checkGameState();
}

function waitPlayer() {
    if (gameOver) return;
    if (player.hp < player.maxHp) {
        player.hp = Math.min(player.maxHp, player.hp + 10);
        updateStats();
        draw();
        showInfo('原地休息，恢复10生命');
    }
}

function checkGameState() {
    if (player.hp <= 0) {
        gameOver = true;
        showGameOver(false);
        return;
    }

    if (player.floor === floors.length - 1) {
        const dragonAlive = gameMap ? gameMap.some(row => row.includes(TILE.MONSTER_DRAGON)) : false;
        if (!dragonAlive) {
            gameOver = true;
            showGameOver(true);
        }
    }
}

function showGameOver(victory) {
    if (window.GameAudio) GameAudio.sfx(victory ? 'win' : 'lose');
    const overlay = document.getElementById('modal-overlay');
    const icon = document.getElementById('modal-icon');
    const title = document.getElementById('modal-title');
    const msg = document.getElementById('modal-message');

    if (victory) {
        icon.textContent = '🏆';
        title.textContent = '恭喜通关！';
        msg.textContent = `你成功击败了恶龙，拯救了魔塔！最终金币：${player.gold}`;
    } else {
        icon.textContent = '💀';
        title.textContent = '勇者倒下了';
        msg.textContent = `你在第 ${player.floor + 1} 层被击败，获得金币：${player.gold}`;
    }

    overlay.style.display = 'flex';
}

function hideModal() {
    document.getElementById('modal-overlay').style.display = 'none';
}

function showInfo(text) {
    document.getElementById('info-text').textContent = text;
}

function updateStats() {
    document.getElementById('stat-hp').textContent = player.hp;
    document.getElementById('stat-atk').textContent = player.atk;
    document.getElementById('stat-def').textContent = player.def;
    document.getElementById('stat-gold').textContent = player.gold;
    document.getElementById('key-red').textContent = player.redKeys;
    document.getElementById('key-yellow').textContent = player.yellowKeys;
    document.getElementById('key-blue').textContent = player.blueKeys;
    document.getElementById('floor-display').textContent = floors[player.floor].name;
    updateFloorButtons();
}

function draw() {
    if (!ctx) return;

    ctx.fillStyle = C.bgDeep;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (!gameMap) return;

    const tileSize = Math.min(
        Math.floor(canvas.width / MAP_W),
        Math.floor(canvas.height / MAP_H)
    );

    const offsetX = Math.floor((canvas.width - tileSize * MAP_W) / 2);
    const offsetY = Math.floor((canvas.height - tileSize * MAP_H) / 2);

    for (let y = 0; y < MAP_H; y++) {
        for (let x = 0; x < MAP_W; x++) {
            drawTile(x, y, gameMap[y][x], offsetX, offsetY, tileSize);
        }
    }

    drawStairGuides(offsetX, offsetY, tileSize);
    drawPlayer(offsetX + player.x * tileSize, offsetY + player.y * tileSize, tileSize);
}

// 楼梯呼吸式描边 + 被询问时的强提示光圈，解决“楼梯位置不明显”
function drawStairGuides(ox, oy, size) {
    const floor = floors[player.floor];
    if (!floor) return;
    const now = performance.now();
    const pulse = (Math.sin(now / 300) + 1) / 2;

    const marks = [];
    if (floor.stairsDown) marks.push({ pos: floor.stairsDown, dir: 'down', rgb: '56,182,228' });
    if (floor.stairsUp) marks.push({ pos: floor.stairsUp, dir: 'up', rgb: '255,164,61' });

    for (const m of marks) {
        const px = ox + m.pos.x * size;
        const py = oy + m.pos.y * size;
        const isHinted = stairHighlightDir === m.dir && now < stairHighlightUntil;

        ctx.save();
        ctx.lineWidth = isHinted ? 4 : 2.5;
        ctx.strokeStyle = `rgba(${m.rgb},${0.35 + 0.45 * pulse})`;
        ctx.strokeRect(px + 2, py + 2, size - 4, size - 4);

        if (isHinted) {
            const r = 0.5 + 0.5 * Math.sin(now / 130);
            ctx.strokeStyle = `rgba(${m.rgb},${0.45 + 0.55 * r})`;
            ctx.lineWidth = 3;
            ctx.strokeRect(px - 3, py - 3, size + 6, size + 6);
            ctx.fillStyle = `rgba(${m.rgb},${0.75 + 0.25 * r})`;
            ctx.font = `bold ${Math.round(size * 0.42)}px 'PingFang SC', sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            ctx.fillText(m.dir === 'down' ? '⬇' : '⬆', px + size / 2, py - 1 - 4 * r);
        }
        ctx.restore();
    }
}

function drawTile(x, y, tile, ox, oy, size) {
    const px = ox + x * size;
    const py = oy + y * size;

    switch(tile) {
        case TILE.WALL:
            ctx.fillStyle = C.wallMid;
            ctx.fillRect(px, py, size, size);
            ctx.fillStyle = C.wallDark;
            ctx.fillRect(px + 2, py + 2, size - 4, size - 4);
            ctx.strokeStyle = C.wallLine;
            ctx.lineWidth = 1;
            ctx.strokeRect(px + 0.5, py + 0.5, size - 1, size - 1);
            break;

        case TILE.FLOOR:
            ctx.fillStyle = C.wallDark;
            ctx.fillRect(px, py, size, size);
            ctx.fillStyle = C.wallLite;
            ctx.fillRect(px + 1, py + 1, size - 2, size - 2);
            break;

        case TILE.RED_DOOR:
            ctx.fillStyle = C.wallDark;
            ctx.fillRect(px, py, size, size);
            ctx.fillStyle = C.heroDeep;
            ctx.fillRect(px + 4, py + 2, size - 8, size - 4);
            ctx.fillStyle = C.hero;
            ctx.fillRect(px + 6, py + 4, size - 12, size - 8);
            ctx.fillStyle = C.gold;
            ctx.fillRect(px + size/2 - 2, py + size/2 - 2, 4, 4);
            break;

        case TILE.YELLOW_DOOR:
            ctx.fillStyle = C.wallDark;
            ctx.fillRect(px, py, size, size);
            ctx.fillStyle = C.goldDeep;
            ctx.fillRect(px + 4, py + 2, size - 8, size - 4);
            ctx.fillStyle = C.goldLite;
            ctx.fillRect(px + 6, py + 4, size - 12, size - 8);
            ctx.fillStyle = C.darkFill;
            ctx.fillRect(px + size/2 - 2, py + size/2 - 2, 4, 4);
            break;

        case TILE.BLUE_DOOR:
            ctx.fillStyle = C.wallDark;
            ctx.fillRect(px, py, size, size);
            ctx.fillStyle = C.brandDeep;
            ctx.fillRect(px + 4, py + 2, size - 8, size - 4);
            ctx.fillStyle = C.brand;
            ctx.fillRect(px + 6, py + 4, size - 12, size - 8);
            ctx.fillStyle = C.whiteText;
            ctx.fillRect(px + size/2 - 2, py + size/2 - 2, 4, 4);
            break;

        case TILE.STAIRS_UP:
            drawStairsTile(px, py, size, 'up');
            break;

        case TILE.STAIRS_DOWN:
            drawStairsTile(px, py, size, 'down');
            break;

        case TILE.RED_KEY:
        case TILE.YELLOW_KEY:
        case TILE.BLUE_KEY:
            drawKey(px, py, size, tile);
            break;

        case TILE.POTION:
        case TILE.BIG_POTION:
            drawPotion(px, py, size, tile);
            break;

        case TILE.SWORD:
            drawSword(px, py, size);
            break;

        case TILE.SHIELD:
            drawShield(px, py, size);
            break;

        case TILE.GOLD:
            drawGold(px, py, size);
            break;

        default:
            if (tile >= TILE.MONSTER_SLIME && tile <= TILE.MONSTER_DRAGON) {
                drawMonster(px, py, size, tile);
            }
            break;
    }
}

function drawStairsTile(px, py, size, dir) {
    const isDown = dir === 'down';
    const accent     = isDown ? '#38B6E4' : '#FFA43D';
    const accentLite = isDown ? '#C6ECFB' : '#FFE3C2';
    const accentDeep = isDown ? '#1B7EA8' : '#C2661A';
    const cx = px + size / 2;

    ctx.fillStyle = accent;
    ctx.fillRect(px, py, size, size);
    ctx.fillStyle = accentLite;
    ctx.fillRect(px + 3, py + 3, size - 6, size - 6);

    // 台阶条纹
    ctx.save();
    ctx.fillStyle = isDown ? 'rgba(27,126,168,0.16)' : 'rgba(194,102,26,0.16)';
    const stepH = (size - 10) / 3;
    for (let i = 0; i < 3; i++) {
        const w = (size - 10) * (isDown ? (1 - i * 0.2) : (0.6 + i * 0.2));
        ctx.fillRect(px + 5 + ((size - 10) - w) / 2, py + 5 + i * stepH, w, stepH - 2);
    }
    ctx.restore();

    // 中央粗箭头
    ctx.save();
    ctx.fillStyle = accentDeep;
    ctx.beginPath();
    if (isDown) {
        ctx.moveTo(cx - size * 0.19, py + size * 0.30);
        ctx.lineTo(cx + size * 0.19, py + size * 0.30);
        ctx.lineTo(cx, py + size * 0.63);
    } else {
        ctx.moveTo(cx - size * 0.19, py + size * 0.63);
        ctx.lineTo(cx + size * 0.19, py + size * 0.63);
        ctx.lineTo(cx, py + size * 0.30);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 左上角“上/下”字样
    ctx.save();
    ctx.fillStyle = accentDeep;
    ctx.font = `bold ${Math.round(size * 0.24)}px 'PingFang SC', 'Microsoft YaHei', sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(isDown ? '下' : '上', px + 3.5, py + 2.5);
    ctx.restore();
}

function drawKey(px, py, size, type) {
    const cx = px + size/2;
    const cy = py + size/2;
    let color, lightColor;

    if (type === TILE.RED_KEY) { color = C.heroDeep; lightColor = '#fc8181'; }
    else if (type === TILE.YELLOW_KEY) { color = C.goldDeep; lightColor = C.goldLite; }
    else { color = C.brandDeep; lightColor = C.brandLite; }

    ctx.fillStyle = C.tileBase;
    ctx.fillRect(px, py, size, size);

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx - size*0.15, cy - size*0.1, size*0.18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = lightColor;
    ctx.beginPath();
    ctx.arc(cx - size*0.15, cy - size*0.1, size*0.08, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = color;
    ctx.fillRect(cx - size*0.02, cy - size*0.05, size*0.3, size*0.08);
    ctx.fillRect(cx + size*0.15, cy + size*0.03, size*0.06, size*0.1);
    ctx.fillRect(cx + size*0.08, cy + size*0.03, size*0.06, size*0.08);
}

function drawPotion(px, py, size, type) {
    const cx = px + size/2;
    const cy = py + size/2;

    ctx.fillStyle = C.tileBase;
    ctx.fillRect(px, py, size, size);

    if (type === TILE.BIG_POTION) {
        ctx.fillStyle = C.heroLite;
        ctx.beginPath();
        ctx.arc(cx, cy + size*0.1, size*0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = C.heroLite;
        ctx.beginPath();
        ctx.arc(cx, cy + size*0.05, size*0.12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = C.heroDeep;
        ctx.fillRect(cx - size*0.08, cy - size*0.2, size*0.16, size*0.1);
    } else {
        ctx.fillStyle = C.calm;
        ctx.beginPath();
        ctx.arc(cx, cy + size*0.1, size*0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = C.calmLite;
        ctx.beginPath();
        ctx.arc(cx, cy + size*0.05, size*0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = C.calmDeep;
        ctx.fillRect(cx - size*0.06, cy - size*0.15, size*0.12, size*0.08);
    }
}

function drawSword(px, py, size) {
    const cx = px + size/2;
    const cy = py + size/2;

    ctx.fillStyle = C.tileBase;
    ctx.fillRect(px, py, size, size);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-Math.PI / 4);

    ctx.fillStyle = C.grayText;
    ctx.fillRect(-size*0.03, -size*0.3, size*0.06, size*0.5);

    ctx.fillStyle = C.whiteText;
    ctx.fillRect(-size*0.02, -size*0.28, size*0.04, size*0.1);

    ctx.fillStyle = C.goldDeep;
    ctx.fillRect(-size*0.12, size*0.18, size*0.24, size*0.06);

    ctx.restore();
}

function drawShield(px, py, size) {
    const cx = px + size/2;
    const cy = py + size/2;

    ctx.fillStyle = C.tileBase;
    ctx.fillRect(px, py, size, size);

    ctx.fillStyle = C.brand;
    ctx.beginPath();
    ctx.moveTo(cx, cy - size*0.3);
    ctx.lineTo(cx + size*0.25, cy - size*0.15);
    ctx.lineTo(cx + size*0.25, cy + size*0.1);
    ctx.lineTo(cx, cy + size*0.3);
    ctx.lineTo(cx - size*0.25, cy + size*0.1);
    ctx.lineTo(cx - size*0.25, cy - size*0.15);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = C.brandLite;
    ctx.beginPath();
    ctx.moveTo(cx, cy - size*0.2);
    ctx.lineTo(cx + size*0.15, cy - size*0.1);
    ctx.lineTo(cx + size*0.15, cy + size*0.05);
    ctx.lineTo(cx, cy + size*0.2);
    ctx.lineTo(cx - size*0.15, cy + size*0.05);
    ctx.lineTo(cx - size*0.15, cy - size*0.1);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = C.whiteText;
    ctx.font = `${size*0.2}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('+', cx, cy);
}

function drawGold(px, py, size) {
    const cx = px + size/2;
    const cy = py + size/2;

    ctx.fillStyle = C.tileBase;
    ctx.fillRect(px, py, size, size);

    ctx.fillStyle = C.goldDeep;
    ctx.beginPath();
    ctx.arc(cx, cy, size*0.22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = C.goldLite;
    ctx.beginPath();
    ctx.arc(cx, cy - size*0.02, size*0.16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = C.darkFill;
    ctx.font = `bold ${size*0.22}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('$', cx, cy + size*0.02);
}

function drawMonster(px, py, size, type) {
    const def = monsterDefs[type];
    const cx = px + size/2;
    const cy = py + size/2;

    ctx.fillStyle = C.tileBase;
    ctx.fillRect(px, py, size, size);

    let bodyColor, eyeColor;
    switch(type) {
        case TILE.MONSTER_SLIME: bodyColor = C.calm; eyeColor = '#fff'; break;
        case TILE.MONSTER_BAT: bodyColor = C.brand; eyeColor = C.heroLite; break;
        case TILE.MONSTER_SKELETON: bodyColor = C.whiteText; eyeColor = '#1a202c'; break;
        case TILE.MONSTER_ZOMBIE: bodyColor = C.calmLite; eyeColor = C.heroDeep; break;
        case TILE.MONSTER_GHOST: bodyColor = C.grayText; eyeColor = C.wallMid; break;
        case TILE.MONSTER_ORC: bodyColor = C.dawn; eyeColor = '#fefcbf'; break;
        case TILE.MONSTER_DEMON: bodyColor = C.heroDeep; eyeColor = C.goldLite; break;
        case TILE.MONSTER_DRAGON: bodyColor = C.brandDeep; eyeColor = C.heroLite; break;
        default: bodyColor = '#999'; eyeColor = '#fff';
    }

    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.arc(cx, cy + size*0.05, size*0.3, 0, Math.PI * 2);
    ctx.fill();

    if (type === TILE.MONSTER_BAT || type === TILE.MONSTER_DRAGON) {
        ctx.beginPath();
        ctx.moveTo(cx - size*0.3, cy);
        ctx.lineTo(cx - size*0.15, cy - size*0.15);
        ctx.lineTo(cx - size*0.1, cy);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(cx + size*0.3, cy);
        ctx.lineTo(cx + size*0.15, cy - size*0.15);
        ctx.lineTo(cx + size*0.1, cy);
        ctx.closePath();
        ctx.fill();
    }

    if (type === TILE.MONSTER_SKELETON || type === TILE.MONSTER_GHOST) {
        ctx.fillStyle = C.wallDark;
        ctx.fillRect(cx - size*0.15, cy - size*0.05, size*0.08, size*0.12);
        ctx.fillRect(cx + size*0.07, cy - size*0.05, size*0.08, size*0.12);
    } else {
        ctx.fillStyle = eyeColor;
        ctx.beginPath();
        ctx.arc(cx - size*0.1, cy - size*0.05, size*0.06, 0, Math.PI * 2);
        ctx.arc(cx + size*0.1, cy - size*0.05, size*0.06, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = C.wallDark;
        ctx.beginPath();
        ctx.arc(cx - size*0.1, cy - size*0.05, size*0.03, 0, Math.PI * 2);
        ctx.arc(cx + size*0.1, cy - size*0.05, size*0.03, 0, Math.PI * 2);
        ctx.fill();
    }

    if (type === TILE.MONSTER_DEMON || type === TILE.MONSTER_DRAGON) {
        ctx.fillStyle = bodyColor;
        ctx.beginPath();
        ctx.moveTo(cx - size*0.15, cy - size*0.25);
        ctx.lineTo(cx - size*0.05, cy - size*0.35);
        ctx.lineTo(cx, cy - size*0.2);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(cx + size*0.15, cy - size*0.25);
        ctx.lineTo(cx + size*0.05, cy - size*0.35);
        ctx.lineTo(cx, cy - size*0.2);
        ctx.closePath();
        ctx.fill();
    }

    if (type === TILE.MONSTER_ORC || type === TILE.MONSTER_ZOMBIE) {
        ctx.fillStyle = '#fff';
        ctx.fillRect(cx - size*0.08, cy + size*0.1, size*0.16, size*0.03);
    }

    if (type === TILE.MONSTER_DRAGON) {
        ctx.fillStyle = C.hero;
        ctx.fillRect(cx - size*0.12, cy + size*0.12, size*0.06, size*0.04);
        ctx.fillRect(cx + size*0.06, cy + size*0.12, size*0.06, size*0.04);
    }
}

function drawPlayer(px, py, size) {
    const cx = px + size/2;
    const cy = py + size/2;

    ctx.fillStyle = C.tileBase;
    ctx.fillRect(px, py, size, size);

    ctx.fillStyle = C.goldLite;
    ctx.beginPath();
    ctx.arc(cx, cy - size*0.15, size*0.18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = C.goldLite;
    ctx.beginPath();
    ctx.arc(cx, cy - size*0.18, size*0.12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = C.wallDark;
    ctx.beginPath();
    ctx.arc(cx - size*0.06, cy - size*0.15, size*0.025, 0, Math.PI * 2);
    ctx.arc(cx + size*0.06, cy - size*0.15, size*0.025, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = C.dawn;
    ctx.fillRect(cx - size*0.08, cy - size*0.05, size*0.16, size*0.03);

    ctx.fillStyle = C.brand;
    ctx.fillRect(cx - size*0.12, cy, size*0.24, size*0.22);

    ctx.fillStyle = C.brandDeep;
    ctx.fillRect(cx - size*0.12, cy + size*0.18, size*0.24, size*0.04);

    ctx.fillStyle = C.brandLite;
    ctx.fillRect(cx - size*0.08, cy + size*0.02, size*0.16, size*0.08);

    ctx.fillStyle = C.whiteText;
    ctx.beginPath();
    ctx.moveTo(cx, cy - size*0.4);
    ctx.lineTo(cx - size*0.08, cy - size*0.25);
    ctx.lineTo(cx + size*0.08, cy - size*0.25);
    ctx.closePath();
    ctx.fill();
}

function restartGame() {
    if (window.GameAudio) { GameAudio.unlock(); GameAudio.startBgm(); }
    hideModal();
    // 事件监听绑定在常驻节点上，重开时不能再绑一次，否则一次操作会触发两次
    initGame();
}

function goBack() {
    if (window.opener && !window.opener.closed) {
        window.close();
    } else {
        window.location.href = '../games.html';
    }
}

function resizeCanvas() {
    if (!canvas) return;
    const container = canvas.parentElement;
    const isMobile = window.innerWidth < 768;
    const maxW = container.clientWidth;
    // 桌面端限制最大高度避免超出视口；移动端优先撑满宽度
    const maxH = isMobile ? Infinity : Math.max(300, window.innerHeight - 200);
    let size = Math.min(maxW, maxH);
    // 手机上保证每格至少 30px（CSS 像素），容器放不下则允许横向滚动查看
    if (isMobile) size = Math.max(size, MAP_W * 30);
    size = Math.max(200, size);
    // 按 DPR 提升内部分辨率，保证高分屏 / 手机上每格都清晰
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.style.width = size + 'px';
    canvas.style.height = Math.floor(size * MAP_H / MAP_W) + 'px';
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * MAP_H / MAP_W * dpr);
    if (gameMap) draw();
}

window.addEventListener('resize', resizeCanvas);

document.addEventListener('DOMContentLoaded', () => {
    initGame();
    window.dispatchEvent(new Event('resize'));
});