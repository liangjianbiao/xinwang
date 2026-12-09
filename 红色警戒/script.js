/* ===== 红色警戒（即时战略小游戏）===== */

(() => {
    'use strict';

    const $ = id => document.getElementById(id);
    const canvas = $('raCanvas');
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;

    /* ---------- 定义 ---------- */
    const BUILD_DEF = {
        hq: { name: '基地', cost: 0, maxHp: 1700, w: 78, h: 74, power: 0, icon: 'hq' },
        power: { name: '电厂', cost: 300, maxHp: 480, w: 62, h: 58, power: 50, icon: 'power' },
        refinery: { name: '矿场', cost: 500, maxHp: 560, w: 70, h: 60, power: -10, income: 9, icon: 'refinery' },
        barracks: { name: '兵营', cost: 400, maxHp: 600, w: 66, h: 58, power: -10, icon: 'barracks' }
    };

    const UNIT_DEF = {
        infantry: { name: '步兵', cost: 100, maxHp: 110, dmg: 11, range: 132, speed: 80, cd: 0.72, r: 9, prod: 1.8 },
        tank: { name: '坦克', cost: 260, maxHp: 340, dmg: 30, range: 190, speed: 56, cd: 1.35, r: 13, prod: 3.6 }
    };

    const OIL_INCOME = 5;
    const OIL_CAP_TIME = 2.5;
    const OIL_MAX = 7;
    const OIL_SPAWN = 13;

    const PLAYER = '#2f6fe4';
    const ENEMY = '#d93b3f';

    /* ---------- 状态 ---------- */
    const G = {
        running: false,
        over: false,
        money: 1500,
        enemyMoney: 1200,
        time: 0,
        buildings: [],
        units: [],
        bullets: [],
        particles: [],
        oils: [],
        selected: [],
        buildMode: null,
        ghost: null,
        oilTimer: 0,
        aiTimer: 0,
        aiRebuild: 0,
        hudTimer: 0,
        down: null,
        dragging: false,
        dragEnd: null,
        lastT: 0
    };

    const hudMoney = $('hudMoney');
    const hudPower = $('hudPower');
    const hudOil = $('hudOil');
    const hudUnits = $('hudUnits');
    const hudTime = $('hudTime');
    const tipEl = $('raTip');
    const overlay = $('raOverlay');
    const overlayIcon = $('raIcon');
    const overlayTitle = $('raTitle');
    const overlayText = $('raText');
    const startBtn = $('raStart');

    let tipTimer = null;

    /* ---------- 工具 ---------- */
    function sfx(name) {
        if (window.GameAudio) window.GameAudio.sfx(name);
    }

    function clamp(v, a, b) {
        return v < a ? a : (v > b ? b : v);
    }

    function dist(a, b) {
        return Math.hypot(a.x - b.x, a.y - b.y);
    }

    function radiusOf(t) {
        return t.w ? Math.max(t.w, t.h) / 2 : (t.r || 10);
    }

    function roundRect(x, y, w, h, r) {
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(x, y, w, h, r);
            return;
        }
        const rr = Math.min(r, w / 2, h / 2);
        ctx.moveTo(x + rr, y);
        ctx.arcTo(x + w, y, x + w, y + h, rr);
        ctx.arcTo(x + w, y + h, x, y + h, rr);
        ctx.arcTo(x, y + h, x, y, rr);
        ctx.arcTo(x, y, x + w, y, rr);
        ctx.closePath();
    }

    function msg(text) {
        tipEl.textContent = text;
        tipEl.classList.add('show');
        if (tipTimer) clearTimeout(tipTimer);
        tipTimer = setTimeout(() => tipEl.classList.remove('show'), 1800);
    }

    function fmtTime(t) {
        const m = Math.floor(t / 60);
        const s = Math.floor(t % 60);
        return m + ':' + String(s).padStart(2, '0');
    }

    /* ---------- 创建对象 ---------- */
    function createBuilding(type, x, y, owner) {
        const def = BUILD_DEF[type];
        const b = {
            type,
            owner,
            x,
            y,
            w: def.w,
            h: def.h,
            hp: def.maxHp,
            maxHp: def.maxHp,
            queue: []
        };
        G.buildings.push(b);
        return b;
    }

    function createUnit(type, x, y, owner) {
        const def = UNIT_DEF[type];
        const u = {
            type,
            owner,
            x: clamp(x, 24, W - 24),
            y: clamp(y, 24, H - 24),
            hp: def.maxHp,
            maxHp: def.maxHp,
            r: def.r,
            cd: Math.random() * 0.4,
            target: null,
            forced: null,
            moveTo: null,
            retarget: Math.random() * 0.5,
            face: 1,
            home: { x: clamp(x, 24, W - 24), y: clamp(y, 24, H - 24) }
        };
        G.units.push(u);
        return u;
    }

    function addOil(x, y) {
        G.oils.push({
            x,
            y,
            r: 30,
            owner: null,
            progress: 0,
            cap: null,
            pulse: Math.random() * Math.PI * 2
        });
    }

    /* ---------- 初始化 ---------- */
    function reset() {
        G.over = false;
        G.money = 1500;
        G.enemyMoney = 1200;
        G.time = 0;
        G.buildings = [];
        G.units = [];
        G.bullets = [];
        G.particles = [];
        G.oils = [];
        G.selected = [];
        G.buildMode = null;
        G.ghost = null;
        G.oilTimer = 0;
        G.aiTimer = 0;
        G.aiRebuild = 0;
        G.hudTimer = 0;
        G.down = null;
        G.dragging = false;
        G.dragEnd = null;
        G.lastT = 0;

        createBuilding('hq', 130, 468, 'player');
        createUnit('infantry', 208, 424, 'player');
        createUnit('infantry', 218, 470, 'player');

        createBuilding('hq', 832, 122, 'enemy');
        createBuilding('power', 712, 156, 'enemy');
        createBuilding('barracks', 786, 236, 'enemy');
        createBuilding('refinery', 882, 224, 'enemy');

        createUnit('infantry', 760, 300, 'enemy');

        addOil(470, 300);
        addOil(318, 192);
        addOil(648, 402);

        updateHud();
        document.querySelectorAll('.ra-build').forEach(b => b.classList.remove('active'));
    }

    /* ---------- 电力与收入 ---------- */
    function powerInfo(owner) {
        let supply = 0;
        let need = 0;
        for (const b of G.buildings) {
            if (b.owner !== owner || b.hp <= 0) continue;
            const p = BUILD_DEF[b.type].power || 0;
            if (p > 0) supply += p;
            else need += -p;
        }
        return { supply, need, ok: supply >= need };
    }

    function incomeOf(owner, dt) {
        let refineries = 0;
        for (const b of G.buildings) {
            if (b.owner === owner && b.type === 'refinery' && b.hp > 0) refineries++;
        }
        const ok = powerInfo(owner).ok;
        const refInc = refineries * BUILD_DEF.refinery.income * (ok ? 1 : 0.5);
        let oilInc = 0;
        for (const o of G.oils) if (o.owner === owner) oilInc += OIL_INCOME;
        return (refInc + oilInc) * dt;
    }

    /* ---------- 主更新 ---------- */
    function update(dt) {
        G.time += dt;

        G.money += incomeOf('player', dt);
        G.enemyMoney += incomeOf('enemy', dt);

        updateOils(dt);
        updateProduction(dt);
        updateAI(dt);
        updateUnits(dt);
        updateBullets(dt);
        updateParticles(dt);

        G.buildings = G.buildings.filter(b => b.hp > 0);
        G.units = G.units.filter(u => u.hp > 0);
        G.selected = G.selected.filter(u => u.hp > 0);

        G.oilTimer += dt;
        if (G.oilTimer >= OIL_SPAWN) {
            G.oilTimer = 0;
            spawnOil();
        }

        for (const o of G.oils) o.pulse += dt * 2;

        G.hudTimer += dt;
        if (G.hudTimer >= 0.15) {
            G.hudTimer = 0;
            updateHud();
        }
    }

    /* ---------- 油田 ---------- */
    function spawnOil() {
        if (G.oils.length >= OIL_MAX) return;
        const hqs = G.buildings.filter(b => b.type === 'hq');
        for (let i = 0; i < 30; i++) {
            const x = 90 + Math.random() * (W - 180);
            const y = 80 + Math.random() * (H - 170);
            let ok = true;
            for (const o of G.oils) if (Math.hypot(o.x - x, o.y - y) < 110) ok = false;
            for (const b of G.buildings) if (Math.hypot(b.x - x, b.y - y) < 95) ok = false;
            for (const h of hqs) if (Math.hypot(h.x - x, h.y - y) < 170) ok = false;
            if (!ok) continue;
            addOil(x, y);
            msg('情报：地图上出现新的油田，派兵去占领！');
            return;
        }
    }

    function updateOils(dt) {
        for (const o of G.oils) {
            let pc = 0;
            let ec = 0;
            for (const u of G.units) {
                if (u.hp <= 0) continue;
                if (Math.hypot(u.x - o.x, u.y - o.y) < o.r + 28) {
                    if (u.owner === 'player') pc++;
                    else ec++;
                }
            }
            const challenger = pc > ec ? 'player' : (ec > pc ? 'enemy' : null);
            if (!challenger) {
                o.progress = Math.max(0, o.progress - dt * 0.7);
                o.cap = null;
                continue;
            }
            if (o.owner === challenger) {
                o.progress = 0;
                o.cap = null;
                continue;
            }
            if (o.cap !== challenger) {
                o.cap = challenger;
                o.progress = 0;
            }
            o.progress += dt;
            if (o.progress >= OIL_CAP_TIME) {
                const wasMine = o.owner === 'player';
                o.owner = challenger;
                o.progress = 0;
                o.cap = null;
                if (challenger === 'player') {
                    msg('占领油田成功！资金 +5/秒');
                    sfx('coin');
                } else if (wasMine) {
                    msg('警告：一座油田被敌方夺走！');
                    sfx('error');
                }
            }
        }
    }

    /* ---------- 生产 ---------- */
    function updateProduction(dt) {
        for (const b of G.buildings) {
            if (b.type !== 'barracks' || b.hp <= 0 || !b.queue.length) continue;
            const rate = powerInfo(b.owner).ok ? 1 : 0.45;
            const job = b.queue[0];
            job.t += dt * rate;
            if (job.t >= job.total) {
                b.queue.shift();
                const ang = Math.random() * Math.PI * 2;
                createUnit(job.type,
                    b.x + Math.cos(ang) * (b.w / 2 + 24),
                    b.y + Math.sin(ang) * (b.h / 2 + 24),
                    b.owner);
                if (b.owner === 'player') {
                    sfx('place');
                }
            }
        }
    }

    function produce(type) {
        if (!G.running || G.over) return;
        const def = UNIT_DEF[type];
        if (G.money < def.cost) {
            msg('资金不足，需要 $' + def.cost);
            sfx('error');
            return;
        }
        const barracks = G.buildings.filter(b => b.owner === 'player' && b.type === 'barracks' && b.hp > 0);
        if (!barracks.length) {
            msg('需要先建造兵营才能生产部队');
            sfx('error');
            return;
        }
        const b = barracks.reduce((a, c) => (a.queue.length <= c.queue.length ? a : c));
        if (b.queue.length >= 4) {
            msg('生产队列已满，等一会儿再生产');
            return;
        }
        G.money -= def.cost;
        b.queue.push({ type, t: 0, total: def.prod });
        msg('已加入生产队列：' + def.name);
        sfx('select');
    }

    /* ---------- 敌方 AI ---------- */
    function updateAI(dt) {
        G.aiTimer += dt;
        if (G.aiTimer >= 6) {
            G.aiTimer = 0;
            const barracks = G.buildings.filter(b => b.owner === 'enemy' && b.type === 'barracks' && b.hp > 0);
            if (barracks.length) {
                const b = barracks[0];
                if (b.queue.length < 3) {
                    const type = (G.enemyMoney >= 500 && Math.random() < 0.4) ? 'tank' : 'infantry';
                    const cost = UNIT_DEF[type].cost;
                    if (G.enemyMoney >= cost) {
                        G.enemyMoney -= cost;
                        b.queue.push({ type, t: 0, total: UNIT_DEF[type].prod });
                    }
                }
            }
        }

        G.aiRebuild += dt;
        if (G.aiRebuild >= 12) {
            G.aiRebuild = 0;
            const barracks = G.buildings.filter(b => b.owner === 'enemy' && b.type === 'barracks' && b.hp > 0);
            const power = G.buildings.filter(b => b.owner === 'enemy' && b.type === 'power' && b.hp > 0);
            if (barracks.length === 0 && G.enemyMoney >= 400) {
                G.enemyMoney -= 400;
                createBuilding('barracks', 786 + (Math.random() * 40 - 20), 236, 'enemy');
                msg('敌方重建了兵营');
            } else if (power.length === 0 && G.enemyMoney >= 300) {
                G.enemyMoney -= 300;
                createBuilding('power', 712, 156, 'enemy');
            }
        }
    }

    /* ---------- 单位 ---------- */
    function findNearestEnemy(u, unitRange, buildRange) {
        let best = null;
        let bestD = Infinity;
        for (const o of G.units) {
            if (o.owner === u.owner || o.hp <= 0) continue;
            const d = dist(u, o);
            if (d < bestD) {
                bestD = d;
                best = o;
            }
        }
        if (best && bestD < unitRange) return best;
        best = null;
        bestD = buildRange;
        for (const b of G.buildings) {
            if (b.owner === u.owner || b.hp <= 0) continue;
            const d = dist(u, b);
            if (d < bestD) {
                bestD = d;
                best = b;
            }
        }
        return best;
    }

    function updateUnits(dt) {
        for (const u of G.units) {
            if (u.hp <= 0) continue;
            const def = UNIT_DEF[u.type];
            u.cd = Math.max(0, u.cd - dt);

            if (u.target && u.target.hp <= 0) u.target = null;
            if (u.forced && u.forced.hp <= 0) u.forced = null;

            u.retarget -= dt;
            if (u.retarget <= 0) {
                u.retarget = 0.7;
                if (u.forced && u.forced.hp > 0) {
                    u.target = u.forced;
                } else {
                    const moving = !!u.moveTo;
                    u.target = findNearestEnemy(u, moving ? 380 : 190, moving ? 380 : 200);
                }
            }

            const t = u.target;

            // 敌方前期守家：20 秒内只反击逼近的玩家部队
            if (u.owner === 'enemy' && G.time < 20 && !u.forced) {
                const threat = (t && !t.w && dist(u, t) < 200) ? t : null;
                if (!threat) {
                    const hd = Math.hypot(u.home.x - u.x, u.home.y - u.y);
                    if (hd > 22) {
                        const hx = u.home.x - u.x;
                        const hy = u.home.y - u.y;
                        const hdist = hd || 1;
                        const hstep = def.speed * dt * 0.8;
                        u.x += hx / hdist * hstep;
                        u.y += hy / hdist * hstep;
                        u.face = hx >= 0 ? 1 : -1;
                    }
                    continue;
                }
                u.target = threat;
            }

            const inRange = t && dist(u, t) <= def.range + radiusOf(t);

            if (inRange) {
                if (u.cd <= 0) {
                    fire(u, t);
                    u.cd = def.cd;
                }
                continue;
            }

            let tx = null;
            let ty = null;
            if (u.moveTo) {
                tx = u.moveTo.x;
                ty = u.moveTo.y;
                if (Math.hypot(tx - u.x, ty - u.y) < 8) u.moveTo = null;
            } else if (t) {
                tx = t.x;
                ty = t.y;
            }
            if (tx == null) continue;

            const dx = tx - u.x;
            const dy = ty - u.y;
            const d = Math.hypot(dx, dy) || 1;
            const step = def.speed * dt;
            if (d <= step) {
                u.x = tx;
                u.y = ty;
            } else {
                u.x += dx / d * step;
                u.y += dy / d * step;
            }
            u.face = dx >= 0 ? 1 : -1;
            u.x = clamp(u.x, 18, W - 18);
            u.y = clamp(u.y, 18, H - 18);
        }
    }

    function fire(u, t) {
        G.bullets.push({
            x: u.x,
            y: u.y,
            tx: t.x + (Math.random() * 10 - 5),
            ty: t.y + (Math.random() * 10 - 5),
            speed: u.type === 'tank' ? 560 : 640,
            dmg: UNIT_DEF[u.type].dmg,
            owner: u.owner,
            target: t
        });
        sfx('shoot');
    }

    function updateBullets(dt) {
        for (const b of G.bullets) {
            const dx = b.tx - b.x;
            const dy = b.ty - b.y;
            const d = Math.hypot(dx, dy) || 1;
            const step = b.speed * dt;
            if (d <= step + 6) {
                if (b.target && b.target.hp > 0) damage(b.target, b.dmg);
                G.particles.push({
                    type: 'spark',
                    x: b.tx,
                    y: b.ty,
                    life: 0.3,
                    maxLife: 0.3,
                    color: b.owner === 'player' ? '#ffe38a' : '#ff9b8a'
                });
                b.dead = true;
            } else {
                b.x += dx / d * step;
                b.y += dy / d * step;
            }
        }
        G.bullets = G.bullets.filter(b => !b.dead);
    }

    function damage(obj, dmg) {
        obj.hp -= dmg;
        if (obj.hp > 0) return;
        obj.hp = 0;
        G.particles.push({
            type: 'boom',
            x: obj.x,
            y: obj.y,
            life: 0.55,
            maxLife: 0.55,
            r: obj.w ? 30 : 14,
            color: '#ffb347'
        });
        sfx('hit');
        if (obj.type === 'hq') {
            endGame(obj.owner === 'enemy');
        }
    }

    function updateParticles(dt) {
        for (const p of G.particles) p.life -= dt;
        G.particles = G.particles.filter(p => p.life > 0);
    }

    /* ---------- 胜负 ---------- */
    function endGame(win) {
        if (G.over) return;
        G.over = true;
        G.running = false;
        G.selected = [];
        sfx(win ? 'win' : 'lose');
        overlayIcon.textContent = win ? '🏆' : '💥';
        overlayTitle.textContent = win ? '胜利！敌方基地已摧毁' : '基地失守';
        overlayText.textContent = win
            ? '你用时 ' + fmtTime(G.time) + ' 完成清场，占领了 ' +
              G.oils.filter(o => o.owner === 'player').length + ' 座油田。'
            : '再来一次：先建电厂保障电力，再造矿场攒钱，最后用兵营扩张部队。';
        startBtn.textContent = win ? '再来一局' : '重新作战';
        overlay.classList.remove('hidden');
    }

    /* ---------- 渲染 ---------- */
    function render() {
        drawGround();
        for (const o of G.oils) drawOil(o);
        for (const b of G.buildings) drawBuilding(b);
        for (const u of G.units) drawUnit(u);
        for (const b of G.bullets) drawBullet(b);
        for (const p of G.particles) drawParticle(p);
        drawSelectionBox();
        drawGhost();
    }

    function drawGround() {
        const g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, '#2c4632');
        g.addColorStop(0.5, '#33513a');
        g.addColorStop(1, '#27402d');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);

        ctx.strokeStyle = 'rgba(255,255,255,0.045)';
        ctx.lineWidth = 1;
        for (let x = 0; x <= W; x += 48) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, H);
            ctx.stroke();
        }
        for (let y = 0; y <= H; y += 48) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(W, y);
            ctx.stroke();
        }

        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        for (let i = 0; i < 46; i++) {
            const x = (i * 137.5) % W;
            const y = (i * 91.7) % H;
            ctx.beginPath();
            ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function drawBuilding(b) {
        const def = BUILD_DEF[b.type];
        const isP = b.owner === 'player';
        const x = b.x - b.w / 2;
        const y = b.y - b.h / 2;

        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        roundRect(x + 3, y + 5, b.w, b.h, 9);
        ctx.fill();

        const g = ctx.createLinearGradient(x, y, x, y + b.h);
        g.addColorStop(0, isP ? '#5b96ff' : '#ff6b6f');
        g.addColorStop(1, isP ? '#2f6fe4' : '#c8323a');
        ctx.fillStyle = g;
        roundRect(x, y, b.w, b.h, 9);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.save();
        ctx.translate(b.x, b.y);
        drawBuildIcon(def.icon, isP);
        ctx.restore();

        if (b.type === 'barracks' && b.queue.length) {
            const job = b.queue[0];
            const pct = clamp(job.t / job.total, 0, 1);
            ctx.fillStyle = 'rgba(0,0,0,0.45)';
            ctx.fillRect(x + 6, y + b.h - 8, b.w - 12, 4);
            ctx.fillStyle = '#ffd166';
            ctx.fillRect(x + 6, y + b.h - 8, (b.w - 12) * pct, 4);
        }

        const hpPct = b.hp / b.maxHp;
        if (hpPct < 1) {
            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.fillRect(x, y - 8, b.w, 5);
            ctx.fillStyle = hpPct > 0.5 ? '#4cd964' : (hpPct > 0.25 ? '#ffcc00' : '#ff3b30');
            ctx.fillRect(x, y - 8, b.w * hpPct, 5);
        }
    }

    function drawBuildIcon(icon, isP) {
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.strokeStyle = 'rgba(255,255,255,0.92)';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';

        if (icon === 'hq') {
            ctx.beginPath();
            for (let i = 0; i < 5; i++) {
                const a = -Math.PI / 2 + i * Math.PI * 2 / 5;
                const a2 = a + Math.PI / 5;
                const r1 = 15;
                const r2 = 6.5;
                ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1 + 2);
                ctx.lineTo(Math.cos(a2) * r2, Math.sin(a2) * r2 + 2);
            }
            ctx.closePath();
            ctx.fill();
        } else if (icon === 'power') {
            ctx.beginPath();
            ctx.moveTo(2, -16);
            ctx.lineTo(-9, 2);
            ctx.lineTo(0, 2);
            ctx.lineTo(-3, 16);
            ctx.lineTo(9, -3);
            ctx.lineTo(0, -3);
            ctx.closePath();
            ctx.fill();
        } else if (icon === 'refinery') {
            ctx.beginPath();
            ctx.moveTo(-15, 12);
            ctx.lineTo(-15, -2);
            ctx.lineTo(-4, 12);
            ctx.closePath();
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(-4, 12);
            ctx.lineTo(-4, -6);
            ctx.lineTo(8, 12);
            ctx.closePath();
            ctx.fill();
            ctx.fillRect(10, -4, 6, 16);
        } else if (icon === 'barracks') {
            ctx.beginPath();
            ctx.moveTo(0, -16);
            ctx.lineTo(16, 10);
            ctx.lineTo(-16, 10);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = isP ? '#2f6fe4' : '#c8323a';
            ctx.beginPath();
            ctx.moveTo(0, -4);
            ctx.lineTo(7, 10);
            ctx.lineTo(-7, 10);
            ctx.closePath();
            ctx.fill();
        }
    }

    function drawUnit(u) {
        const def = UNIT_DEF[u.type];
        const isP = u.owner === 'player';
        const selected = G.selected.includes(u);

        ctx.fillStyle = 'rgba(0,0,0,0.32)';
        ctx.beginPath();
        ctx.ellipse(u.x + 2, u.y + def.r * 0.7, def.r * 1.05, def.r * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();

        if (selected) {
            ctx.strokeStyle = '#7dff9b';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(u.x, u.y, def.r + 5, 0, Math.PI * 2);
            ctx.stroke();
        }

        const body = isP ? '#3d82ff' : '#e8474b';
        const edge = isP ? '#8ec5ff' : '#ffb0b0';

        if (u.type === 'tank') {
            ctx.fillStyle = body;
            roundRect(u.x - def.r, u.y - def.r * 0.8, def.r * 2, def.r * 1.6, 4);
            ctx.fill();
            ctx.strokeStyle = edge;
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = edge;
            ctx.beginPath();
            ctx.arc(u.x, u.y, def.r * 0.55, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = edge;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(u.x, u.y);
            ctx.lineTo(u.x + u.face * def.r * 1.35, u.y);
            ctx.stroke();
        } else {
            ctx.fillStyle = body;
            ctx.beginPath();
            ctx.arc(u.x, u.y, def.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = edge;
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.strokeStyle = edge;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(u.x + u.face * 2, u.y - 2);
            ctx.lineTo(u.x + u.face * (def.r + 7), u.y - 2);
            ctx.stroke();
        }

        const hpPct = u.hp / u.maxHp;
        if (hpPct < 0.999) {
            const bw = def.r * 2;
            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.fillRect(u.x - def.r, u.y - def.r - 9, bw, 4);
            ctx.fillStyle = hpPct > 0.5 ? '#4cd964' : (hpPct > 0.25 ? '#ffcc00' : '#ff3b30');
            ctx.fillRect(u.x - def.r, u.y - def.r - 9, bw * hpPct, 4);
        }
    }

    function drawBullet(b) {
        ctx.fillStyle = b.owner === 'player' ? '#bfe0ff' : '#ffc0b8';
        ctx.beginPath();
        ctx.arc(b.x, b.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = b.owner === 'player' ? 'rgba(140,197,255,0.28)' : 'rgba(255,140,120,0.28)';
        ctx.beginPath();
        ctx.arc(b.x, b.y, 6, 0, Math.PI * 2);
        ctx.fill();
    }

    function drawOil(o) {
        const pulse = 1 + Math.sin(o.pulse) * 0.06;

        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.ellipse(o.x + 2, o.y + 6, o.r, o.r * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 205, 90, 0.16)';
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r * 1.25 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = o.owner === 'player' ? '#4b9bff'
            : (o.owner === 'enemy' ? '#ff5d5d' : 'rgba(255, 220, 130, 0.75)');
        ctx.lineWidth = o.owner ? 3 : 2;
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(o.x - 13, o.y + 12);
        ctx.lineTo(o.x, o.y - 14);
        ctx.lineTo(o.x + 13, o.y + 12);
        ctx.moveTo(o.x - 7, o.y + 2);
        ctx.lineTo(o.x + 7, o.y + 2);
        ctx.moveTo(o.x, o.y - 14);
        ctx.lineTo(o.x, o.y + 4);
        ctx.stroke();

        if (o.progress > 0 && o.cap) {
            const pct = o.progress / OIL_CAP_TIME;
            ctx.strokeStyle = o.cap === 'player' ? '#4b9bff' : '#ff5d5d';
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.arc(o.x, o.y, o.r + 7, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
            ctx.stroke();
        }
    }

    function drawParticle(p) {
        const k = p.life / p.maxLife;
        if (p.type === 'spark') {
            ctx.fillStyle = p.color;
            ctx.globalAlpha = k;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 7 * (1 - k) + 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
        } else {
            ctx.globalAlpha = k;
            ctx.strokeStyle = p.color;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * (1.3 - k), 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = p.color;
            ctx.globalAlpha = k * 0.35;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * (1.1 - k * 0.7), 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
        }
    }

    function drawSelectionBox() {
        if (!G.dragging || !G.down || !G.dragEnd) return;
        const x = Math.min(G.down.x, G.dragEnd.x);
        const y = Math.min(G.down.y, G.dragEnd.y);
        const w = Math.abs(G.dragEnd.x - G.down.x);
        const h = Math.abs(G.dragEnd.y - G.down.y);
        ctx.fillStyle = 'rgba(125, 255, 155, 0.12)';
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = 'rgba(125, 255, 155, 0.85)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(x, y, w, h);
        ctx.setLineDash([]);
    }

    function drawGhost() {
        if (!G.buildMode || !G.ghost) return;
        const def = BUILD_DEF[G.buildMode];
        const ok = canPlaceAt(G.ghost.x, G.ghost.y, def);
        const x = G.ghost.x - def.w / 2;
        const y = G.ghost.y - def.h / 2;
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = ok ? '#4cd964' : '#ff3b30';
        roundRect(x, y, def.w, def.h, 9);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = ok ? '#4cd964' : '#ff3b30';
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    /* ---------- HUD ---------- */
    function updateHud() {
        hudMoney.textContent = Math.floor(G.money);
        const pw = powerInfo('player');
        hudPower.textContent = pw.supply + '/' + pw.need;
        hudPower.style.color = pw.ok ? '#4b8bff' : '#ff3b30';
        hudOil.textContent = G.oils.filter(o => o.owner === 'player').length + '/' + G.oils.length;
        hudUnits.textContent = G.units.filter(u => u.owner === 'player').length;
        hudTime.textContent = fmtTime(G.time);

        document.querySelectorAll('.ra-build').forEach(btn => {
            const kind = btn.dataset.build;
            const cost = UNIT_DEF[kind] ? UNIT_DEF[kind].cost : BUILD_DEF[kind].cost;
            btn.classList.toggle('disabled', G.money < cost);
            btn.classList.toggle('active', G.buildMode === kind);
        });
    }

    /* ---------- 放置 ---------- */
    function canPlaceAt(x, y, def) {
        if (x - def.w / 2 < 6 || x + def.w / 2 > W - 6) return false;
        if (y - def.h / 2 < 6 || y + def.h / 2 > H - 6) return false;
        for (const b of G.buildings) {
            if (b.hp <= 0) continue;
            if (Math.abs(b.x - x) < (b.w + def.w) / 2 + 6 &&
                Math.abs(b.y - y) < (b.h + def.h) / 2 + 6) return false;
        }
        for (const o of G.oils) {
            if (Math.hypot(o.x - x, o.y - y) < o.r + Math.max(def.w, def.h) / 2 + 4) return false;
        }
        return true;
    }

    function tryPlace(p) {
        const type = G.buildMode;
        if (!type) return;
        const def = BUILD_DEF[type];
        if (G.money < def.cost) {
            msg('资金不足，需要 $' + def.cost);
            sfx('error');
            return;
        }
        if (!canPlaceAt(p.x, p.y, def)) {
            msg('这里不能建造，换个空地试试');
            sfx('error');
            return;
        }
        G.money -= def.cost;
        createBuilding(type, p.x, p.y, 'player');
        G.buildMode = null;
        G.ghost = null;
        msg(def.name + '建造完成');
        sfx('place');
        updateHud();
        document.querySelectorAll('.ra-build').forEach(b => b.classList.remove('active'));
    }

    /* ---------- 交互 ---------- */
    function toWorld(e) {
        const r = canvas.getBoundingClientRect();
        return {
            x: (e.clientX - r.left) * (W / r.width),
            y: (e.clientY - r.top) * (H / r.height)
        };
    }

    function pickUnit(p) {
        let best = null;
        let bestD = Infinity;
        for (const u of G.units) {
            if (u.owner !== 'player' || u.hp <= 0) continue;
            const d = Math.hypot(u.x - p.x, u.y - p.y);
            if (d < u.r + 14 && d < bestD) {
                bestD = d;
                best = u;
            }
        }
        return best;
    }

    function pickEnemy(p) {
        let best = null;
        let bestD = Infinity;
        for (const u of G.units) {
            if (u.owner === 'player' || u.hp <= 0) continue;
            const d = Math.hypot(u.x - p.x, u.y - p.y);
            if (d < u.r + 16 && d < bestD) {
                bestD = d;
                best = u;
            }
        }
        for (const b of G.buildings) {
            if (b.owner === 'player' || b.hp <= 0) continue;
            if (Math.abs(b.x - p.x) < b.w / 2 + 4 && Math.abs(b.y - p.y) < b.h / 2 + 4) {
                return b;
            }
        }
        return best;
    }

    function orderMove(p) {
        if (!G.selected.length) return;
        G.selected.forEach((u, i) => {
            const ang = (i / Math.max(1, G.selected.length)) * Math.PI * 2;
            const rad = G.selected.length > 1 ? 20 + i * 3 : 0;
            u.moveTo = {
                x: clamp(p.x + Math.cos(ang) * rad, 18, W - 18),
                y: clamp(p.y + Math.sin(ang) * rad, 18, H - 18)
            };
            u.forced = null;
            u.target = null;
        });
        sfx('move');
    }

    function orderAttack(target) {
        G.selected.forEach(u => {
            u.forced = target;
            u.target = target;
            u.moveTo = null;
        });
        sfx('select');
        msg('部队正在攻击目标');
    }

    function handleClick(p) {
        const own = pickUnit(p);
        if (own) {
            G.selected = [own];
            sfx('select');
            return;
        }
        const foe = pickEnemy(p);
        if (foe && G.selected.length) {
            orderAttack(foe);
            return;
        }
        if (G.selected.length) {
            orderMove(p);
        } else {
            G.selected = [];
        }
    }

    function boxSelect(a, b) {
        const x1 = Math.min(a.x, b.x);
        const x2 = Math.max(a.x, b.x);
        const y1 = Math.min(a.y, b.y);
        const y2 = Math.max(a.y, b.y);
        const picked = G.units.filter(u => u.owner === 'player' && u.hp > 0 &&
            u.x >= x1 && u.x <= x2 && u.y >= y1 && u.y <= y2);
        if (picked.length) {
            G.selected = picked;
            sfx('select');
        }
    }

    canvas.addEventListener('pointerdown', e => {
        if (!G.running || G.over) return;
        e.preventDefault();
        const p = toWorld(e);
        G.down = p;
        G.dragEnd = p;
        G.dragging = false;
        if (G.buildMode) tryPlace(p);
    });

    canvas.addEventListener('pointermove', e => {
        if (!G.running || G.over) return;
        const p = toWorld(e);
        if (G.buildMode) G.ghost = p;
        if (G.down) {
            G.dragEnd = p;
            if (Math.hypot(p.x - G.down.x, p.y - G.down.y) > 10) G.dragging = true;
        }
    });

    canvas.addEventListener('pointerup', e => {
        if (!G.running || G.over) return;
        e.preventDefault();
        const p = toWorld(e);
        if (G.buildMode) {
            G.down = null;
            G.dragging = false;
            return;
        }
        if (G.dragging) {
            boxSelect(G.down, p);
        } else {
            handleClick(p);
        }
        G.down = null;
        G.dragging = false;
        G.dragEnd = null;
    });

    canvas.addEventListener('pointerleave', () => {
        G.ghost = null;
    });

    document.querySelectorAll('.ra-build').forEach(btn => {
        btn.addEventListener('click', () => {
            if (!G.running || G.over) return;
            const kind = btn.dataset.build;
            if (UNIT_DEF[kind]) {
                produce(kind);
                return;
            }
            if (G.buildMode === kind) {
                G.buildMode = null;
                G.ghost = null;
                btn.classList.remove('active');
                msg('已取消建造');
                return;
            }
            if (G.money < BUILD_DEF[kind].cost) {
                msg('资金不足，需要 $' + BUILD_DEF[kind].cost);
                sfx('error');
                return;
            }
            G.buildMode = kind;
            document.querySelectorAll('.ra-build').forEach(b => b.classList.toggle('active', b === btn));
            msg('点击地图空地放置' + BUILD_DEF[kind].name);
            sfx('select');
        });
    });

    window.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
            G.buildMode = null;
            G.ghost = null;
            document.querySelectorAll('.ra-build').forEach(b => b.classList.remove('active'));
        }
    });

    /* ---------- 主循环 ---------- */
    function loop(now) {
        if (!G.running) return;
        if (!G.lastT) G.lastT = now;
        const dt = Math.min(0.05, (now - G.lastT) / 1000);
        G.lastT = now;

        update(dt);
        render();

        if (G.running) requestAnimationFrame(loop);
    }

    function startGame() {
        overlay.classList.add('hidden');
        reset();
        G.running = true;
        G.lastT = 0;
        if (window.GameAudio) {
            window.GameAudio.unlock();
            window.GameAudio.startBgm();
        }
        render();
        requestAnimationFrame(loop);
        sfx('select');
    }

    startBtn.addEventListener('click', startGame);

    /* ---------- 首屏 ---------- */
    reset();
    overlay.classList.remove('hidden');
})();
