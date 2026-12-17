/* ============================================================
   心理测试模块 · Q 版卡通绘制脚本
   每个测试类型对应一个 128×128 的 Q 版头像，
   统一圆脑袋 + 大眼睛 + 圆润身体，马卡龙糖果配色。
   暴露 drawTestAvatar(canvas, testId) 入口。
   ============================================================ */

(function () {
    'use strict';

    // ---------- 公共色彩 ----------
    const SKIN = '#FFE4CA';
    const SKIN_SHADE = '#F2C9A5';
    const CHEEK = '#FFB3C6';
    const HAIR_DARK = '#3B2F5A';
    const HAIR_LITE = '#5B4B8A';
    const EYE_WHITE = '#FFFFFF';
    const EYE_BLACK = '#1C1C33';
    const MOUTH = '#E85A8A';

    // ---------- 主入口 ----------
    // testId -> 绘制函数映射
    const DRAWERS = {
        mbti: drawerThinker,
        enneagram: drawerNineStar,
        love: drawerAngel,
        career: drawerBriefcase,
        eq: drawerSmiley,
        color: drawerPalette,
        dream: drawerDream,
        stress: drawerStress,
        rizhu: drawerTaiji,
        persona16: drawerIdCard,
        ocean: drawerWave,
        tarot: drawerWizard
    };

    function setupCanvas(canvas) {
        const size = 128;
        const dpr = window.devicePixelRatio || 1;
        canvas.width = size * dpr;
        canvas.height = size * dpr;
        canvas.style.width = size + 'px';
        canvas.style.height = size + 'px';
        const ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        return ctx;
    }

    // 画一个通用的 Q 版头身（大圆脸 + 小身体 + 大眼睛）
    function drawChibiBase(ctx, cx, cy, opts) {
        opts = opts || {};
        const headR = opts.headR || 38;
        const bodyColor = opts.bodyColor || '#FFD0E8';
        const bodyR = opts.bodyR || 22;

        // 身体（头下面的小椭圆）
        ctx.fillStyle = bodyColor;
        ctx.beginPath();
        ctx.ellipse(cx, cy + headR + bodyR * 0.6, bodyR * 1.1, bodyR, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.08)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // 脖子
        ctx.fillStyle = SKIN_SHADE;
        ctx.beginPath();
        ctx.ellipse(cx, cy + headR + 4, 6, 4, 0, 0, Math.PI * 2);
        ctx.fill();

        // 头部
        ctx.fillStyle = SKIN;
        ctx.beginPath();
        ctx.arc(cx, cy, headR, 0, Math.PI * 2);
        ctx.fill();

        // 脸颊阴影
        ctx.fillStyle = SKIN_SHADE;
        ctx.beginPath();
        ctx.arc(cx - headR * 0.55, cy + headR * 0.18, headR * 0.18, 0, Math.PI * 2);
        ctx.arc(cx + headR * 0.55, cy + headR * 0.18, headR * 0.18, 0, Math.PI * 2);
        ctx.fill();
    }

    // 画大眼睛 + 腮红
    function drawBigEyes(ctx, cx, cy, opts) {
        opts = opts || {};
        const headR = opts.headR || 38;
        const happy = opts.happy !== false;

        // 腮红
        ctx.fillStyle = CHEEK;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.ellipse(cx - headR * 0.48, cy + headR * 0.12, headR * 0.18, headR * 0.12, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + headR * 0.48, cy + headR * 0.12, headR * 0.18, headR * 0.12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // 白眼
        ctx.fillStyle = EYE_WHITE;
        ctx.beginPath();
        ctx.ellipse(cx - headR * 0.28, cy - headR * 0.05, headR * 0.17, headR * 0.22, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + headR * 0.28, cy - headR * 0.05, headR * 0.17, headR * 0.22, 0, 0, Math.PI * 2);
        ctx.fill();

        // 瞳孔
        ctx.fillStyle = EYE_BLACK;
        ctx.beginPath();
        ctx.ellipse(cx - headR * 0.25, cy - headR * 0.02, headR * 0.09, headR * 0.14, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + headR * 0.31, cy - headR * 0.02, headR * 0.09, headR * 0.14, 0, 0, Math.PI * 2);
        ctx.fill();

        // 高光
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(cx - headR * 0.22, cy - headR * 0.10, headR * 0.04, 0, Math.PI * 2);
        ctx.arc(cx + headR * 0.34, cy - headR * 0.10, headR * 0.04, 0, Math.PI * 2);
        ctx.fill();

        // 嘴巴
        if (happy) {
            ctx.strokeStyle = MOUTH;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(cx - 7, cy + headR * 0.38);
            ctx.quadraticCurveTo(cx, cy + headR * 0.52, cx + 7, cy + headR * 0.38);
            ctx.stroke();
        }
    }

    // ---------- 具体绘制器 ----------
    function drawerThinker(ctx) {
        // MBTI：思考型 Q 版小人（圆眼镜 + 灯泡）
        const cx = 64, cy = 58;
        drawChibiBase(ctx, cx, cy, { bodyColor: '#C6DEFF' });
        drawBigEyes(ctx, cx, cy, {});

        // 头发（刘海 + 后脑）
        ctx.fillStyle = HAIR_DARK;
        ctx.beginPath();
        ctx.arc(cx, cy - 8, 40, Math.PI, 0);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(cx - 20, cy - 4, 12, 10, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(cx + 20, cy - 4, 12, 10, 0.3, 0, Math.PI * 2);
        ctx.fill();

        // 圆眼镜
        ctx.strokeStyle = '#3B2F5A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx - 17, cy, 11, 0, Math.PI * 2);
        ctx.arc(cx + 17, cy, 11, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - 6, cy);
        ctx.lineTo(cx + 6, cy);
        ctx.stroke();

        // 头顶小灯泡
        ctx.fillStyle = '#FFE066';
        ctx.beginPath();
        ctx.ellipse(cx, cy - 48, 10, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFC107';
        ctx.fillRect(cx - 5, cy - 36, 10, 4);
        // 发光
        ctx.strokeStyle = 'rgba(255,224,102,0.7)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy - 48, 16, 0, Math.PI * 2);
        ctx.stroke();
    }

    function drawerNineStar(ctx) {
        // 九型人格：头顶九角星的圆脑袋
        const cx = 64, cy = 66;
        drawChibiBase(ctx, cx, cy, { bodyColor: '#FFE3C2', headR: 36 });
        drawBigEyes(ctx, cx, cy, { headR: 36 });

        // 九角星
        const starCx = cx, starCy = cy - 44, starR = 22;
        ctx.fillStyle = '#FFB3C6';
        ctx.strokeStyle = '#D8345F';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 18; i++) {
            const a = -Math.PI / 2 + i * Math.PI / 9;
            const r = i % 2 === 0 ? starR : starR * 0.48;
            const x = starCx + Math.cos(a) * r;
            const y = starCy + Math.sin(a) * r;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 星星中心的小眼睛（9）
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(starCx, starCy, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#D8345F';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('9', starCx, starCy + 1);
    }

    function drawerAngel(ctx) {
        // 爱情匹配：带翅膀的小天使
        const cx = 64, cy = 62;
        drawChibiBase(ctx, cx, cy, { bodyColor: '#FFE3EE' });

        // 头发（金色双马尾）
        ctx.fillStyle = '#FFD26E';
        ctx.beginPath();
        ctx.arc(cx, cy - 10, 38, Math.PI, 0);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(cx - 26, cy + 6, 9, 14, -0.2, 0, Math.PI * 2);
        ctx.ellipse(cx + 26, cy + 6, 9, 14, 0.2, 0, Math.PI * 2);
        ctx.fill();

        drawBigEyes(ctx, cx, cy, {});

        // 翅膀
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = '#FFB3C6';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx - 40, cy + 10, 18, 26, -0.5, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(cx + 40, cy + 10, 18, 26, 0.5, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        // 头顶小爱心
        const hx = cx, hy = cy - 42;
        ctx.fillStyle = '#E85A8A';
        drawHeart(ctx, hx, hy, 9);
    }

    function drawHeart(ctx, cx, cy, size) {
        ctx.beginPath();
        ctx.moveTo(cx, cy + size * 0.55);
        ctx.bezierCurveTo(cx - size * 1.4, cy - size * 0.2, cx - size * 0.8, cy - size * 1.0, cx, cy - size * 0.25);
        ctx.bezierCurveTo(cx + size * 0.8, cy - size * 1.0, cx + size * 1.4, cy - size * 0.2, cx, cy + size * 0.55);
        ctx.fill();
    }

    function drawerBriefcase(ctx) {
        // 职业性格：举公文包的小人
        const cx = 64, cy = 60;
        drawChibiBase(ctx, cx, cy, { bodyColor: '#D0F0D8' });

        // 短发
        ctx.fillStyle = '#3B2F5A';
        ctx.beginPath();
        ctx.arc(cx, cy - 12, 38, Math.PI, 0);
        ctx.fill();

        drawBigEyes(ctx, cx, cy, {});

        // 小胡子（职业感）
        ctx.fillStyle = '#3B2F5A';
        ctx.fillRect(cx - 8, cy + 18, 16, 3);
        ctx.fillRect(cx - 9, cy + 17, 3, 5);
        ctx.fillRect(cx + 6, cy + 17, 3, 5);

        // 公文包
        const bx = cx + 14, by = cy + 30;
        ctx.fillStyle = '#4A5068';
        ctx.strokeStyle = '#2B3044';
        ctx.lineWidth = 2;
        ctx.fillRect(bx - 18, by - 12, 36, 24);
        ctx.strokeRect(bx - 18, by - 12, 36, 24);
        ctx.fillRect(bx - 7, by - 16, 14, 6);
        ctx.strokeRect(bx - 7, by - 16, 14, 6);
        ctx.fillStyle = '#FFD26E';
        ctx.fillRect(bx - 3, by - 3, 6, 8);
    }

    function drawerSmiley(ctx) {
        // 情商：大笑脸
        const cx = 64, cy = 64;
        // 头 + 身体合一的大脸
        ctx.fillStyle = '#FFE4A8';
        ctx.beginPath();
        ctx.arc(cx, cy, 48, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#F2C94C';
        ctx.lineWidth = 2;
        ctx.stroke();

        // 腮红
        ctx.fillStyle = CHEEK;
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.ellipse(cx - 28, cy + 8, 10, 6, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 28, cy + 8, 10, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // 笑眼
        ctx.strokeStyle = EYE_BLACK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - 24, cy - 12);
        ctx.quadraticCurveTo(cx - 16, cy - 20, cx - 8, cy - 12);
        ctx.moveTo(cx + 8, cy - 12);
        ctx.quadraticCurveTo(cx + 16, cy - 20, cx + 24, cy - 12);
        ctx.stroke();

        // 大嘴巴
        ctx.fillStyle = MOUTH;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 14, 18, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        // 舌头
        ctx.fillStyle = '#FF8FA3';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 20, 10, 5, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    function drawerPalette(ctx) {
        // 色彩心理：举着调色板的小手
        const cx = 64, cy = 62;
        drawChibiBase(ctx, cx, cy, { bodyColor: '#C6DEFF' });
        drawBigEyes(ctx, cx, cy, {});

        // 绘画帽（贝雷帽）
        ctx.fillStyle = '#E85A8A';
        ctx.beginPath();
        ctx.ellipse(cx, cy - 32, 26, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#D8345F';
        ctx.beginPath();
        ctx.arc(cx + 16, cy - 36, 4, 0, Math.PI * 2);
        ctx.fill();

        // 调色板
        const px = cx - 34, py = cy + 24;
        ctx.fillStyle = '#EEDFC2';
        ctx.strokeStyle = '#B59D68';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(px, py, 28, 22, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // 拇指孔
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.ellipse(px - 8, py + 8, 5, 7, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 5 色点
        const dots = [['#E85A8A', -6, -6], ['#FFD26E', 10, -10], ['#26A97C', -14, 4], ['#4A90E2', 4, 8], ['#8B5CF6', 14, 4]];
        dots.forEach(d => {
            ctx.fillStyle = d[0];
            ctx.beginPath();
            ctx.arc(px + d[1], py + d[2], 4, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    function drawerDream(ctx) {
        // 梦境解析：戴月亮帽子睡觉的小人
        const cx = 64, cy = 64;
        drawChibiBase(ctx, cx, cy, { bodyColor: '#D8C6F2' });

        // 闭眼线条
        ctx.strokeStyle = EYE_BLACK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cx - 22, cy - 2);
        ctx.quadraticCurveTo(cx - 16, cy + 2, cx - 10, cy - 2);
        ctx.moveTo(cx + 10, cy - 2);
        ctx.quadraticCurveTo(cx + 16, cy + 2, cx + 22, cy - 2);
        ctx.stroke();

        // 腮红
        ctx.fillStyle = CHEEK;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.ellipse(cx - 22, cy + 10, 6, 4, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 22, cy + 10, 6, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // Zzz 气泡
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = '#8B7CF0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx + 22, cy - 24, 16, 12, 0.3, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#8B5CF6';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Z', cx + 24, cy - 24);

        // 月亮
        const mx = cx - 10, my = cy - 42;
        ctx.fillStyle = '#FFE066';
        ctx.beginPath();
        ctx.arc(mx, my, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#D8C6F2';
        ctx.beginPath();
        ctx.arc(mx + 5, my - 2, 12, 0, Math.PI * 2);
        ctx.fill();
    }

    function drawerStress(ctx) {
        // 压力测试：头顶灰云 + 雨滴
        const cx = 64, cy = 66;
        drawChibiBase(ctx, cx, cy, { bodyColor: '#C8CAD8' });

        // 眉毛（皱眉头）
        ctx.strokeStyle = EYE_BLACK;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx - 22, cy - 14);
        ctx.lineTo(cx - 12, cy - 10);
        ctx.moveTo(cx + 22, cy - 14);
        ctx.lineTo(cx + 12, cy - 10);
        ctx.stroke();

        // 眼睛
        ctx.fillStyle = EYE_BLACK;
        ctx.beginPath();
        ctx.arc(cx - 16, cy - 2, 2.5, 0, Math.PI * 2);
        ctx.arc(cx + 16, cy - 2, 2.5, 0, Math.PI * 2);
        ctx.fill();

        // 嘴巴（波浪难过）
        ctx.beginPath();
        ctx.strokeStyle = MOUTH;
        ctx.lineWidth = 2.2;
        ctx.moveTo(cx - 8, cy + 18);
        ctx.bezierCurveTo(cx - 4, cy + 22, cx + 4, cy + 14, cx + 8, cy + 18);
        ctx.stroke();

        // 压力云
        const cloudX = cx, cloudY = cy - 46;
        ctx.fillStyle = '#8A90A6';
        ctx.beginPath();
        ctx.arc(cloudX - 16, cloudY, 12, 0, Math.PI * 2);
        ctx.arc(cloudX, cloudY - 6, 16, 0, Math.PI * 2);
        ctx.arc(cloudX + 18, cloudY, 12, 0, Math.PI * 2);
        ctx.arc(cloudX + 4, cloudY + 6, 14, 0, Math.PI * 2);
        ctx.fill();

        // 小雨滴
        ctx.fillStyle = '#2E9BD6';
        const drops = [[cx - 10, cloudY + 14], [cx + 10, cloudY + 18], [cx, cloudY + 22]];
        drops.forEach(d => {
            ctx.beginPath();
            ctx.ellipse(d[0], d[1], 3, 5, 0, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    function drawerTaiji(ctx) {
        // 60日柱：太极阴阳脸
        const cx = 64, cy = 64;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(cx, cy, 46, 0, Math.PI * 2);
        ctx.fill();

        // 右半黑
        ctx.fillStyle = '#2B3044';
        ctx.beginPath();
        ctx.arc(cx, cy, 46, -Math.PI / 2, Math.PI / 2);
        ctx.fill();

        // 太极 S 曲线
        ctx.strokeStyle = '#2B3044';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 46);
        ctx.bezierCurveTo(cx + 26, cy - 30, cx + 26, cy - 2, cx, cy + 14);
        ctx.bezierCurveTo(cx - 26, cy + 30, cx - 26, cy + 58, cx, cy + 74);
        ctx.stroke();

        // 两个小圆
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(cx, cy - 16, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2B3044';
        ctx.beginPath();
        ctx.arc(cx, cy + 16, 8, 0, Math.PI * 2);
        ctx.fill();

        // 两个小圆的点
        ctx.fillStyle = '#2B3044';
        ctx.beginPath();
        ctx.arc(cx, cy - 16, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(cx, cy + 16, 3, 0, Math.PI * 2);
        ctx.fill();
    }

    function drawerIdCard(ctx) {
        // 16型人格：胸牌写16的小人
        const cx = 64, cy = 58;
        drawChibiBase(ctx, cx, cy, { bodyColor: '#FFE3C2' });

        // 头发（短发）
        ctx.fillStyle = '#F08C1F';
        ctx.beginPath();
        ctx.arc(cx, cy - 12, 38, Math.PI, 0);
        ctx.fill();

        drawBigEyes(ctx, cx, cy, {});

        // 胸牌
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = '#2B3044';
        ctx.lineWidth = 2;
        ctx.fillRect(cx - 20, cy + 26, 40, 24);
        ctx.strokeRect(cx - 20, cy + 26, 40, 24);
        ctx.fillStyle = '#5B5BD6';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('16', cx, cy + 38);
        // 挂绳
        ctx.strokeStyle = '#E85A8A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy + 16);
        ctx.lineTo(cx, cy + 26);
        ctx.stroke();
    }

    function drawerWave(ctx) {
        // OCEAN 大五人格：顶着海浪的小圆人
        const cx = 64, cy = 60;
        // 海浪底
        ctx.fillStyle = '#56C4F0';
        ctx.beginPath();
        ctx.moveTo(0, 88);
        for (let x = 0; x <= 128; x += 8) {
            const y = 80 + Math.sin(x * 0.1) * 6 + Math.cos(x * 0.05) * 4;
            ctx.lineTo(x, y);
        }
        ctx.lineTo(128, 128);
        ctx.lineTo(0, 128);
        ctx.closePath();
        ctx.fill();

        // 小人
        ctx.fillStyle = '#FFE4A8';
        ctx.beginPath();
        ctx.arc(cx, cy + 6, 28, 0, Math.PI * 2);
        ctx.fill();

        // 眼睛
        ctx.fillStyle = EYE_BLACK;
        ctx.beginPath();
        ctx.arc(cx - 9, cy + 2, 2.5, 0, Math.PI * 2);
        ctx.arc(cx + 9, cy + 2, 2.5, 0, Math.PI * 2);
        ctx.fill();

        // 腮红
        ctx.fillStyle = CHEEK;
        ctx.globalAlpha = 0.6;
        ctx.beginPath();
        ctx.arc(cx - 14, cy + 10, 3, 0, Math.PI * 2);
        ctx.arc(cx + 14, cy + 10, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // 头顶小浪花
        ctx.fillStyle = '#2E9BD6';
        ctx.beginPath();
        ctx.moveTo(cx - 24, cy - 12);
        ctx.quadraticCurveTo(cx - 18, cy - 26, cx - 6, cy - 16);
        ctx.quadraticCurveTo(cx + 2, cy - 32, cx + 14, cy - 16);
        ctx.quadraticCurveTo(cx + 22, cy - 26, cx + 28, cy - 10);
        ctx.lineTo(cx + 24, cy - 8);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
    }

    function drawerWizard(ctx) {
        // 塔罗：星星魔法帽小巫师
        const cx = 64, cy = 62;
        drawChibiBase(ctx, cx, cy, { bodyColor: '#B78CF7' });

        // 星星魔法帽
        ctx.fillStyle = '#4640B8';
        ctx.strokeStyle = '#2B3044';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - 32, cy - 18);
        ctx.lineTo(cx + 32, cy - 18);
        ctx.lineTo(cx + 6, cy - 52);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // 帽檐
        ctx.fillStyle = '#5B5BD6';
        ctx.beginPath();
        ctx.ellipse(cx, cy - 18, 34, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // 帽顶星星
        ctx.fillStyle = '#FFE066';
        drawStar(ctx, cx + 6, cy - 52, 6, 3);

        drawBigEyes(ctx, cx, cy, {});
    }

    function drawStar(ctx, cx, cy, outer, inner) {
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
            const a = -Math.PI / 2 + i * Math.PI / 5;
            const r = i % 2 === 0 ? outer : inner;
            const x = cx + Math.cos(a) * r;
            const y = cy + Math.sin(a) * r;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
    }

    // ---------- 对外暴露 ----------
    function drawTestAvatar(canvas, testId) {
        const ctx = setupCanvas(canvas);
        const fn = DRAWERS[testId];
        if (fn) fn(ctx);
        else drawerSmiley(ctx);
    }

    window.drawTestAvatar = drawTestAvatar;
})();
