/* ============================================================
   AI 心灵咨询师 —— 本地规则引擎
   1. 根据时间 / 来源 / 星期 自动推荐话题（自动跳出）
   2. 根据访问者输入的关键词匹配话题，推送提示词建议
   3. 引导式对话（觉察 → 具体化 → 安慰重构 → 呼吸练习 → 行动建议）
   4. 氛围音（舒缓 BGM 复用 GameAudio；雨声本地合成）+ 主题天空场景
   ============================================================ */
(() => {
    'use strict';

    /* ---------- 话题库 ---------- */
    const TOPICS = [
        {
            id: 'anxiety', emoji: '🫧', title: '焦虑不安', desc: '心里发紧、静不下来',
            theme: 'theme-anxiety', breathing: true,
            opening: '我在这儿呢。焦虑来袭的时候，心里像有一团乱麻——先别急着解决它，我们慢慢把它理开。',
            keywords: ['焦虑', '紧张', '心慌', '不安', '发慌', '压力', '烦躁', 'emo', 'emo', '烦', '慌'],
            steps: [
                { q: '最近这种「心里发紧」的感觉，最常在什么时候冒出来？', chips: ['晚上一个人的时候', '想到工作/学习时', '睡前躺下后', '说不上来，随时'] },
                { q: '如果给此刻的焦虑打个分，0 分平静、10 分满格，它大概几分？', chips: ['3 分左右，还行', '5-6 分，有点顶不住', '8 分以上，很难受'] }
            ],
            comfort: '谢谢你愿意说出来。焦虑不是敌人，它只是提醒你「有些事你真的很在意」。它像海浪，会涨起来，也一定会退下去——你不需要在浪里解决所有事，只需要先回到岸上呼吸。',
            actions: ['把担心的事写在纸上，分成「我能做的」和「我只能等的」两栏', '给身体 10 分钟：拉伸、喝水、洗把脸，让神经先降下来', '今晚睡前只做一件事：把手机放远一点，听 5 分钟慢音乐'],
            quote: '你不需要一次性处理好所有情绪，你只需要先照顾好这一刻的自己。',
            tags: ['焦虑', '紧绷']
        },
        {
            id: 'interview', emoji: '🎯', title: '面试求职', desc: '求职路上的忐忑',
            theme: 'theme-sunrise', breathing: true,
            opening: '求职路上的每一份忐忑，我都懂。这条路上你不是一个人，我们一起把心里的石头搬开。',
            keywords: ['面试', '求职', '简历', 'offer', '笔试', '找工作', '招聘', '裁员', '校招', '投递'],
            steps: [
                { q: '此刻让你最不安的是哪一个环节？', chips: ['简历投出去没回音', '马上要面试了', '面试挂了，有点怀疑自己', '不知道自己适合什么'] },
                { q: '你心里最担心别人怎么评价你？', chips: ['觉得我不够优秀', '觉得我经验不够', '怕我回答不上来', '怕又失败一次'] }
            ],
            comfort: '听好了——被拒绝不是对你这个人的否定，只是这一次、这个岗位、这个频率没对上而已。求职像射箭，脱靶几次才中靶心是常态，而每一次脱靶都在悄悄校准你的准星。',
            actions: ['面试前写下 3 件「我确实做得不错的事」，带进考场', '每次面试后只记两条：1 个做得好的点 + 1 个想改进的点', '把「我必须拿到 offer」改成「我要收集 5 次练习机会」，压力立刻减半'],
            quote: '不是你不够好，只是合适还在路上。',
            tags: ['求职压力', '担忧']
        },
        {
            id: 'lost', emoji: '🧭', title: '职业迷茫', desc: '看不清方向的时候',
            theme: 'theme-dawn', breathing: false,
            opening: '迷茫不是因为你走错了，恰恰是因为你认真对待自己的人生。我们一起把雾里的路看清一点。',
            keywords: ['迷茫', '方向', '选择', '转行', '跳槽', '未来', '规划', '不知道', '纠结', '十字路口'],
            steps: [
                { q: '现在的迷茫，更接近哪一种？', chips: ['不知道喜欢什么', '几个选择不知道选哪个', '走着走着失去了意义感', '别人都有方向，我没有'] },
                { q: '抛开别人的期待，最近哪件事让你做的时候忘记了时间？', chips: ['帮别人解决问题', '做创意类的事', '钻研感兴趣的东西', '组织和协调事情', '好像没有'] }
            ],
            comfort: '方向感不是想出来的，是撞出来的。你不需要现在就看到终点，只需要确认「下一步」往哪迈。所有看似绕远的路，最后都会连成你的路线图。',
            actions: ['用一周时间做「能量日记」：每天记 1 件消耗你的事和 1 件滋养你的事', '找 2 个做你好奇行业的人各聊 15 分钟，问「最喜欢和最受不了什么」', '给自己一个 30 天小实验，用最小成本试一下那个「想去试试」的方向'],
            quote: '迷茫期的每一次尝试都在替你排除错误答案，这不是原地踏步，是在画地图。',
            tags: ['迷茫', '寻找方向']
        },
        {
            id: 'burnout', emoji: '🔋', title: '疲惫倦怠', desc: '被掏空、撑不住',
            theme: 'theme-sunset', breathing: true,
            opening: '撑了很久了吧。你不是不够坚强，你只是充电的速度跟不上耗电的速度。先坐下歇会儿。',
            keywords: ['累', '疲惫', '倦怠', '加班', '内耗', '撑不住', '耗尽', '麻木', '废', '心累'],
            steps: [
                { q: '这种「被掏空」的感觉持续多久了？', chips: ['最近一两周', '一两个月了', '更久，记不清了'] },
                { q: '下班/放学后，你现在最想做什么？', chips: ['什么都不想干，躺着', '刷手机停不下来', '想找人说话', '想大哭一场'] }
            ],
            comfort: '倦怠不是懒，是身体在替你说「我需要休息」。你一直把电池用到 1% 还在坚持运行，这本身就很了不起。恢复不是浪费时间，是为了让你重新亮起来。',
            actions: ['这周留一个「什么都不做」的半天，不带愧疚感地休息', '睡前只写下明天最重要的一件事，不列长清单', '每天做一件「10 分钟小确幸」：散步、热牛奶、听一首歌'],
            quote: '休息不是放弃，是让自己走更远的路。',
            tags: ['疲惫', '耗竭']
        },
        {
            id: 'sleep', emoji: '🌙', title: '失眠助眠', desc: '睡不着的夜晚',
            theme: 'theme-night', breathing: true,
            opening: '夜深了，你还没睡。没关系，我陪着你。睡不着的夜晚也可以是温柔的，我们一起把心放下来。',
            keywords: ['失眠', '睡不着', '入睡', '半夜', '惊醒', '多梦', '浅眠', '熬夜', '凌晨'],
            steps: [
                { q: '睡不着的时候，脑子里通常在想什么？', chips: ['白天的事反复回放', '担心明天的事', '越想睡越清醒', '就是很精神'] },
                { q: '这种情况大概持续多久了？', chips: ['偶尔几天', '两三周了', '一个月以上'] }
            ],
            comfort: '睡眠像小猫，你越用力抓它越跑。躺下后的胡思乱想不是问题，问题是我们太想「立刻睡着」。允许自己「只是躺着休息」，反而更容易睡着。',
            actions: ['试试 4-7-8 呼吸：吸气 4 秒、屏住 7 秒、呼气 8 秒，做 4 轮', '把烦心事写在床边的纸上，告诉大脑「明天再处理」', '固定一个起床时间（比固定入睡时间更有效），白天不补长觉'],
            quote: '愿你被夜晚温柔包裹，所有绷紧的东西都能松开。',
            tags: ['失眠', '想太多']
        },
        {
            id: 'doubt', emoji: '🌱', title: '自我怀疑', desc: '「我是不是不够好」',
            theme: 'theme-mist', breathing: false,
            opening: '有时候我们对自己最苛刻。在这里，你不用证明什么，你本来就已经足够好了。',
            keywords: ['自卑', '怀疑', '不够好', '比较', '否定', '失败', '挫败', '没用', '差劲', '比不上'],
            steps: [
                { q: '最近那个「我不够好」的声音，通常在什么时刻出现？', chips: ['看到别人很优秀时', '搞砸事情之后', '被人指出不足时', '夜深人静时'] },
                { q: '如果你最好的朋友遇到同样的事，你会对 TA 说什么？', chips: ['「已经很棒了」', '「这只是运气不好」', '「下次会更好」', '……我好像对自己更狠'] }
            ],
            comfort: '你发现了那个秘密：我们对朋友温柔，对自己却像严厉的教练。从今天起，试着做自己的朋友——不是放松要求，而是换一种说话的语气。成长需要鼓励浇灌，而不是鞭子。',
            actions: ['每天睡前写 1 件「今天我做得不错的小事」，坚持一周', '把「我做不到」改成「我还在学习怎么做」', '少刷一次「别人晒成绩」，多做一次让自己有成就感的小事'],
            quote: '你不必成为别人，你只需要成为更喜欢的自己。',
            tags: ['自我怀疑', '低自尊']
        },
        {
            id: 'social', emoji: '💬', title: '人际关系', desc: '相处中的委屈与消耗',
            theme: 'theme-blossom', breathing: false,
            opening: '和人打交道有时比做事还累。你的感受都是合理的，我们聊聊那些没说出口的话。',
            keywords: ['同事', '领导', '沟通', '冲突', '误解', '孤独', '社交', '尴尬', '排挤', '相处'],
            steps: [
                { q: '最近让你困扰的是哪段关系？', chips: ['和领导/老师', '和同事/同学', '和家人', '和朋友', '说不清，就是社交累了'] },
                { q: '那一刻你心里真正想表达却没说出口的是什么？', chips: ['「我需要被理解」', '「我不想总是迁就」', '「我害怕冲突」', '「其实我想独处」'] }
            ],
            comfort: '你不需要让所有人满意，也不需要把所有话都说得漂亮。健康的关系不是没有摩擦，而是摩擦之后还能诚实地说出感受。你已经很努力在照顾别人了，也轮到被你自己照顾了。',
            actions: ['下次想说「随便都行」时，试着说出一个真实的偏好', '准备一句温和的拒绝，如「这次我先不参加了，下次约」', '给消耗你的关系降 10% 的期待，给滋养你的关系多 10% 的时间'],
            quote: '被喜欢不是任务，真诚自有它的引力。',
            tags: ['人际困扰', '委屈']
        },
        {
            id: 'delay', emoji: '🍃', title: '拖延开工', desc: '迟迟开始不了',
            theme: 'theme-grass', breathing: false,
            opening: '拖延常常不是懒，而是心里那件事看起来太大了。我们把它切成小块，小到一口就能吃掉。',
            keywords: ['拖延', '拖', '开工', '专注', '分心', '刷手机', 'deadline', '截止', '赶工', '启动'],
            steps: [
                { q: '现在拖着的那件事，是什么类型？', chips: ['很难，不知道怎么下手', '很无聊，提不起劲', '怕做不好所以不想开始', '事情太多，反而僵住了'] },
                { q: '如果只做 5 分钟，你愿意先从最小的一步开始吗？', chips: ['好，就 5 分钟', '我再想想', '先帮我理一下头绪'] }
            ],
            comfort: '开工的秘诀不是「有动力再开始」，而是「开始了才有动力」。5 分钟之后你可以随时停下——但大多数时候，你会发现继续下去并没有想象中那么难。',
            actions: ['用「番茄钟」：25 分钟专注 + 5 分钟休息，先跑一个番茄', '把任务拆成「摸鱼级」小步骤，比如「只打开文档写一行字」', '开工前把手机放到另一个房间，物理隔离最有效'],
            quote: '完成比完美重要，开始比完成更早一步。',
            tags: ['拖延', '低启动']
        }
    ];

    /* ---------- 共情语料（自由输入时按情绪回声） ---------- */
    const EMPATHY = [
        { lex: ['累', '疲惫', '撑', '耗', '困', '倦', '辛苦'], pool: ['听起来你真的撑了很久了，累是身体最诚实的语言。', '辛苦了。能在累成这样的时候还来聊一聊，本身就是一种自我照顾。'] },
        { lex: ['怕', '担心', '焦虑', '慌', '紧张', '忧虑'], pool: ['担心是心里在提前彩排困难，说明你很认真在对待这件事。', '这种悬着的感觉很难受吧，我们一件一件来拆解。'] },
        { lex: ['烦', '气', '委屈', '火', '讨厌', '不公平'], pool: ['这种委屈憋在心里确实很难受，你有权利觉得不公平。', '被这样对待，换谁都会不舒服，你的情绪很正当。'] },
        { lex: ['难过', '丧', '哭', '低落', '失落', '伤心', 'emo'], pool: ['听起来心里涩涩的，说不出来的难过更需要被接住。', '谢谢你愿意告诉我这些，我会在这儿听你说完。'] }
    ];
    const ACKS = ['嗯嗯，我在认真听。', '这个感受很真实，谢谢你告诉我。', '我记下了，它很重要。', '嗯，我明白你想表达的。'];
    const GENERIC = {
        id: 'chat', emoji: '💬', title: '随便聊聊', desc: '说什么都可以，沉默也行',
        theme: 'theme-soft', breathing: true,
        opening: '我在呢。这里没有评判、没有标准答案，你想说什么都可以，说什么都算数。',
        steps: [
            { q: '最近让你最在意的一件事是什么？', chips: ['工作/学习上的事', '感情或人际关系', '对自己的不满', '说不清，就是心里堵'] },
            { q: '如果把现在的感受画成天气，它最像哪种？', chips: ['阴天，闷闷的', '雷阵雨，一阵一阵', '大雾，看不清', '夜里，有点安静得过分'] }
        ],
        comfort: '谢谢你把这些交给这里。情绪没有好坏，它们都是你认真生活过的证据。我们不急着改变什么，先陪自己待一会儿，就很好。',
        actions: ['把今天最想忘记的一件事写下来，然后撕掉它', '给自己泡一杯热的，慢慢喝完，什么都不想', '睡前对自己说一句「今天辛苦了」，坚持一周'],
        quote: '每一朵云都有自己的节奏，你也是。',
        tags: ['倾诉', '被听见']
    };

    /* ---------- DOM ---------- */
    const el = {};
    [
        'autoTip', 'kwInput', 'kwGo', 'kwQuick', 'topicGrid', 'btnMyRx',
        'needPanel', 'chatPanel', 'chatEmoji', 'chatTitle', 'chatBack', 'chatLog', 'chipRow', 'chatInput', 'chatSend',
        'rxPanel', 'rxBody', 'rxSave', 'rxAgain',
        'breatheFab', 'breatheOverlay', 'breatheCircle', 'breatheText', 'breatheCount', 'breatheSkip',
        'counselToast', 'toastEmoji', 'toastText', 'toastGo', 'toastClose',
        'bgmToggle', 'rainToggle'
    ].forEach(id => { el[id] = document.getElementById(id); });

    const state = {
        topic: null,
        stepIndex: 0,
        answers: 0,
        breathingDone: false,
        timers: [],
        ackIdx: 0,
        rxMode: 'fresh',
        currentSnap: null
    };

    /* ---------- 工具 ---------- */
    function later(fn, ms) { state.timers.push(setTimeout(fn, ms)); }
    function clearTimers() { state.timers.forEach(t => clearTimeout(t)); state.timers = []; }
    function esc(s) {
        return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }
    function chime() { if (window.GameAudio) GameAudio.sfx('heal'); }

    /* ---------- 自动推荐（时间 / 星期 / 来源） ---------- */
    function autoOrder() {
        const h = new Date().getHours();
        const day = new Date().getDay();
        const from = document.referrer || '';
        const score = {};
        TOPICS.forEach(t => { score[t.id] = 0; });

        if (h >= 22 || h < 5) { score.sleep += 3; score.anxiety += 2; }
        else if (h < 9) { score.delay += 2; score.anxiety += 2; score.interview += 1; }
        else if (h < 12) { score.interview += 2; score.delay += 1; }
        else if (h < 14) { score.burnout += 2; score.social += 1; }
        else if (h < 18) { score.interview += 1; score.social += 2; score.delay += 1; }
        else { score.social += 1; score.burnout += 2; score.sleep += 1; }

        if (day === 1) { score.delay += 2; score.burnout += 1; }
        if (day === 5) { score.burnout += 2; }

        if (/career/i.test(from)) { score.lost += 3; score.interview += 2; }

        return TOPICS.slice().sort((a, b) => score[b.id] - score[a.id]);
    }

    function timeHint() {
        const h = new Date().getHours();
        if (h >= 22 || h < 5) return '夜深了，先照顾一下睡不着/紧绷的自己';
        if (h < 9) return '新的一天要开始了，从轻的一步出发';
        if (h < 14) return '中午小憩时刻，给情绪透透气';
        if (h < 18) return '下午容易倦，看看自己现在需要什么';
        return '一天快要收尾了，把今天的情绪安顿好';
    }

    /* ---------- 话题卡片渲染 ---------- */
    function renderTopics(order, matchSet) {
        el.autoTip.textContent = '已根据此刻时间为你挑选 · ' + timeHint();
        el.topicGrid.innerHTML = '';
        order.forEach((t, i) => {
            const card = document.createElement('button');
            card.type = 'button';
            card.className = 'topic-card';
            if (i === 0) card.classList.add('top-rec');
            if (matchSet && matchSet.has(t.id)) card.classList.add('matched');
            card.innerHTML =
                '<span class="tc-emoji">' + t.emoji + '</span>' +
                '<span class="tc-title">' + esc(t.title) + '</span>' +
                '<span class="tc-desc">' + esc(t.desc) + '</span>' +
                (i === 0 && !matchSet ? '<em class="tc-rec">🌙 为你推荐</em>' : '') +
                (matchSet && matchSet.has(t.id) ? '<em class="tc-rec">✨ 关键词匹配</em>' : '');
            card.addEventListener('click', () => startTopic(t));
            el.topicGrid.appendChild(card);
        });
    }

    /* ---------- 关键词匹配 ---------- */
    function matchTopics(text) {
        const q = (text || '').toLowerCase().trim();
        if (!q) return null;
        const scored = TOPICS.map(t => {
            let s = 0;
            t.keywords.forEach(k => { if (q.includes(k.toLowerCase())) s += 2; });
            if (q.includes(t.title)) s += 3;
            return { t, s };
        }).filter(x => x.s > 0).sort((a, b) => b.s - a.s);
        return scored;
    }

    function runKeywordSearch() {
        const q = el.kwInput.value.trim();
        if (!q) { el.kwInput.focus(); return; }
        if (window.GameAudio) GameAudio.sfx('tap');
        const hits = matchTopics(q);
        if (hits && hits.length) {
            const order = hits.map(x => x.t);
            TOPICS.forEach(t => { if (!order.includes(t)) order.push(t); });
            renderTopics(order, new Set(hits.slice(0, Math.max(2, hits.length)).map(x => x.t.id)));
            if (window.GameAudio) GameAudio.sfx('match');
        } else {
            // 没有精确命中：把「随便聊聊」排最前并温柔提示
            fallbackRender();
        }
    }

    function fallbackRender() {
        el.autoTip.textContent = '没有精确匹配的话题——不过没关系，「随便聊聊」也能接住你';
        renderTopics([GENERIC].concat(autoOrder()), null);
        const first = el.topicGrid.querySelector('.topic-card');
        if (first) first.classList.add('matched');
    }

    /* ---------- 对话 ---------- */
    function setTheme(cls) {
        document.body.classList.remove(
            'theme-soft', 'theme-anxiety', 'theme-sunrise', 'theme-dawn',
            'theme-sunset', 'theme-night', 'theme-mist', 'theme-blossom', 'theme-grass'
        );
        document.body.classList.add(cls);
    }

    function pushMsg(kind, text, delayDone) {
        const wrap = document.createElement('div');
        wrap.className = 'msg ' + kind;
        wrap.innerHTML = kind === 'ai'
            ? '<span class="avatar">🌙</span><div class="bubble">' + esc(text) + '</div>'
            : '<div class="bubble">' + esc(text) + '</div><span class="avatar user">🙂</span>';
        el.chatLog.appendChild(wrap);
        el.chatLog.scrollTop = el.chatLog.scrollHeight;
        if (kind === 'ai') chime();
        if (delayDone) delayDone();
    }

    function pushTyping() {
        const t = document.createElement('div');
        t.className = 'msg ai typing';
        t.id = 'typingMsg';
        t.innerHTML = '<span class="avatar">🌙</span><div class="bubble"><i></i><i></i><i></i></div>';
        el.chatLog.appendChild(t);
        el.chatLog.scrollTop = el.chatLog.scrollHeight;
    }
    function removeTyping() {
        const t = document.getElementById('typingMsg');
        if (t) t.remove();
    }

    function aiSay(text, then) {
        text = text || '嗯，我在。';
        pushTyping();
        later(() => {
            removeTyping();
            pushMsg('ai', text, then);
        }, 700 + Math.min(900, text.length * 22));
    }

    function showChips(chips) {
        el.chipRow.innerHTML = '';
        chips.forEach(c => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'chip';
            b.textContent = c;
            b.addEventListener('click', () => {
                if (window.GameAudio) GameAudio.sfx('tap');
                el.chipRow.innerHTML = '';
                pushMsg('user', c);
                handleUserReply(c);
            });
            el.chipRow.appendChild(b);
        });
    }

    function handleUserReply(text) {
        state.answers++;
        const t = state.topic;
        const reply = (state.stepIndex >= t.steps.length) ? nextAck() : empathyFor(text);
        aiSay(reply, () => {
            if (state.stepIndex < t.steps.length) nextStep();
            else finishTalk();
        });
    }

    function nextStep() {
        const t = state.topic;
        const step = t.steps[state.stepIndex];
        aiSay(step.q, () => showChips(step.chips));
        state.stepIndex++;
    }

    function nextAck() {
        const ack = ACKS[state.ackIdx % ACKS.length];
        state.ackIdx++;
        return ack;
    }

    function empathyFor(text) {
        for (const grp of EMPATHY) {
            if (grp.lex.some(k => text.includes(k))) {
                return grp.pool[Math.floor(Math.random() * grp.pool.length)];
            }
        }
        return nextAck();
    }

    function finishTalk() {
        const t = state.topic;
        aiSay(t.comfort, () => {
            if (t.breathing && !state.breathingDone) {
                aiSay('接下来花 40 秒，跟我一起做一轮呼吸练习，让身体先松下来。', () => {
                    openBreathing(done => {
                        if (done) state.breathingDone = true;
                        afterBreathing();
                    });
                });
            } else {
                afterBreathing();
            }
        });
    }

    function afterBreathing() {
        const t = state.topic;
        aiSay('最后送你三条小小的行动建议，不必都做，挑一条今天就想试的就好：\n1️⃣ ' + t.actions[0] + '\n2️⃣ ' + t.actions[1] + '\n3️⃣ ' + t.actions[2], () => {
            later(showRx, 600);
        });
    }

    function startTopic(t) {
        if (window.GameAudio) { GameAudio.unlock(); GameAudio.sfx('match'); }
        clearTimers();
        state.topic = t || GENERIC;
        state.stepIndex = 0;
        state.answers = 0;
        state.ackIdx = 0;
        state.breathingDone = false;
        el.rxSave.disabled = false;
        el.rxSave.textContent = '保存处方';

        setTheme(state.topic.theme);
        el.chatEmoji.textContent = state.topic.emoji;
        el.chatTitle.textContent = state.topic.title;
        el.needPanel.classList.add('hidden');
        el.rxPanel.classList.add('hidden');
        el.chatPanel.classList.remove('hidden');
        el.chatLog.innerHTML = '';
        el.chipRow.innerHTML = '';
        el.chatInput.value = '';

        aiSay(state.topic.opening, () => nextStep());
        el.chatPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    /* 自由输入 */
    function sendChat() {
        const text = el.chatInput.value.trim();
        if (!text) { el.chatInput.focus(); return; }
        el.chatInput.value = '';
        if (window.GameAudio) GameAudio.sfx('tap');
        el.chipRow.innerHTML = '';
        pushMsg('user', text);
        handleUserReply(text);
    }

    /* ---------- 呼吸练习 ---------- */
    const PHASES = [
        { name: '吸气', sec: 4, cls: 'inhale' },
        { name: '屏住呼吸', sec: 4, cls: 'hold' },
        { name: '呼气', sec: 6, cls: 'exhale' }
    ];
    const ROUND_SEC = PHASES.reduce((s, p) => s + p.sec, 0);   // 每轮 14 秒
    const ROUNDS = 3;
    let breathStop = null;

    function safeChime() {
        try { chime(); } catch (e) { /* 音频异常不阻断练习 */ }
    }

    /* 按绝对时间推算当前阶段：即使定时器被手机浏览器节流/挂起，
       恢复后也能立刻纠偏并在到点时自动关闭，不再卡在最后一秒 */
    function phaseAt(ms) {
        let remain = ms / 1000;
        const round = Math.floor(remain / ROUND_SEC) + 1;
        if (round > ROUNDS) return { done: true };
        let within = remain % ROUND_SEC;
        for (const ph of PHASES) {
            if (within < ph.sec) {
                return { ph, round, left: Math.ceil(ph.sec - within) };
            }
            within -= ph.sec;
        }
        return { ph: PHASES[PHASES.length - 1], round: ROUNDS, left: 1 };
    }

    function openBreathing(onDone) {
        el.breatheOverlay.classList.remove('hidden');
        const circle = el.breatheCircle;
        const startedAt = Date.now();
        const totalMs = ROUND_SEC * ROUNDS * 1000;
        let alive = true;
        let lastPhase = null;

        function finish(done, silent) {
            if (!alive) return;
            alive = false;
            clearTimeout(breathStop && breathStop.timer);
            clearTimeout(safetyTimer);
            document.removeEventListener('visibilitychange', onVisible);
            el.breatheOverlay.classList.add('hidden');
            if (done) state.breathingDone = true;
            if (onDone && !silent) onDone(done);
        }
        breathStop = { end: finish, timer: null };

        // 切后台/锁屏后回到页面：立即按真实时间结算，到点马上关闭
        function onVisible() {
            if (!document.hidden && alive && phaseAt(Date.now() - startedAt).done) {
                finish(true, false);
            }
        }
        document.addEventListener('visibilitychange', onVisible);

        // 兜底定时器：无论 tick 链是否被打断，到点必关
        const safetyTimer = setTimeout(() => finish(true, false), totalMs + 1500);

        function tick() {
            if (!alive) return;
            const st = phaseAt(Date.now() - startedAt);
            if (st.done) { finish(true, false); return; }
            circle.className = 'breathe-circle ' + st.ph.cls;
            el.breatheText.textContent = st.ph.name;
            el.breatheCount.textContent = st.left + ' 秒 · 第 ' + st.round + ' / ' + ROUNDS + ' 轮';
            if (st.ph.name !== lastPhase) { lastPhase = st.ph.name; safeChime(); }
            breathStop.timer = setTimeout(tick, 300);
        }
        tick();
    }

    el.breatheFab.addEventListener('click', () => {
        if (window.GameAudio) GameAudio.unlock();
        openBreathing(done => {
            if (done) toast('🌬️', '呼吸练习完成，是不是松快了一点？', null);
        });
    });
    el.breatheSkip.addEventListener('click', () => breathStop && breathStop.end(false, false));

    /* ---------- 心灵处方 ---------- */
    const RX_KEY = 'counseling_prescriptions';

    function loadSavedRx() {
        try { return JSON.parse(localStorage.getItem(RX_KEY) || '[]'); }
        catch (e) { return []; }
    }
    function persistSaved(list) {
        localStorage.setItem(RX_KEY, JSON.stringify(list.slice(0, 10)));
    }

    function rxSnapHtml(snap, idx, savedView) {
        const head = savedView
            ? '<div class="rx-date">🗓 ' + esc(snap.savedAt) + ' · ' + esc(snap.title) + '（' + snap.rounds + ' 轮对话）' +
                (snap.breathingDone ? ' <span class="rx-badge">🌬️ 呼吸练习</span>' : '') + '</div>'
            : '<div class="rx-topic">' + snap.emoji + ' 本次话题：' + esc(snap.title) + ' · 共 ' + snap.rounds + ' 轮对话' +
                (snap.breathingDone ? ' <span class="rx-badge">🌬️ 呼吸练习已完成</span>' : '') + '</div>';
        const actions = snap.actions.map((a, i) =>
            '<label class="rx-action' + (a.done ? ' done' : '') + '" data-i="' + i + '"' +
                (savedView ? ' data-snap="' + idx + '"' : '') + '>' +
                '<input type="checkbox" ' + (a.done ? 'checked' : '') + '><span>' + esc(a.text) + '</span></label>').join('');
        const del = savedView ? '<button type="button" class="rx-del" data-idx="' + idx + '">🗑 删除这条</button>' : '';
        return '<div class="rx-saved-item" data-idx="' + idx + '">' + head +
            '<div class="rx-tags">' + snap.tags.map(x => '<span>' + esc(x) + '</span>').join('') + '</div>' +
            '<div class="rx-block"><h4>✅ 行动清单（点卡片打勾）</h4><div class="rx-actions">' + actions + '</div></div>' +
            '<div class="rx-block"><h4>💫 今日提醒</h4><p class="rx-quote">「' + esc(snap.quote) + '」</p></div>' +
            del + '</div>';
    }

    function renderSavedList(list) {
        el.rxBody.innerHTML = list.map((s, i) => rxSnapHtml(s, i, true)).join('');
    }

    function showRx() {
        const t = state.topic;
        const legacy = JSON.parse(localStorage.getItem('counseling_actions_' + t.id) || '[]');
        state.currentSnap = {
            id: 'rx' + Date.now(),
            emoji: t.emoji, title: t.title, quote: t.quote,
            tags: t.tags.slice(),
            actions: t.actions.map((text, i) => ({ text: text, done: !!legacy[i] })),
            breathingDone: state.breathingDone,
            rounds: state.answers,
            savedAt: null
        };
        state.rxMode = 'fresh';

        el.chatPanel.classList.add('hidden');
        el.rxPanel.classList.remove('hidden');
        el.rxSave.style.display = '';
        el.rxSave.disabled = false;
        el.rxSave.textContent = '保存处方';
        el.rxAgain.textContent = '再聊一次';
        el.rxBody.innerHTML = rxSnapHtml(state.currentSnap, 0, false);

        el.rxPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
        chime();
    }

    /* rxBody 上的点击统一走事件委托：fresh 模式改内存快照 + 按话题持久化；
       saved 模式直接改列表并整体回存 */
    el.rxBody.addEventListener('click', ev => {
        const delBtn = ev.target.closest('.rx-del');
        if (delBtn) {
            const list = loadSavedRx();
            list.splice(Number(delBtn.dataset.idx), 1);
            persistSaved(list);
            if (window.GameAudio) GameAudio.sfx('tap');
            if (list.length) renderSavedList(list);
            else { el.rxAgain.click(); }
            return;
        }

        const label = ev.target.closest('.rx-action');
        if (!label) return;
        ev.preventDefault();
        const i = Number(label.dataset.i);
        const cb = label.querySelector('input');
        let nowDone;

        if (state.rxMode === 'saved') {
            const list = loadSavedRx();
            const idx = Number(label.dataset.snap);
            if (!list[idx]) return;
            list[idx].actions[i].done = !list[idx].actions[i].done;
            nowDone = list[idx].actions[i].done;
            persistSaved(list);
        } else {
            const snap = state.currentSnap;
            if (!snap) return;
            snap.actions[i].done = !snap.actions[i].done;
            nowDone = snap.actions[i].done;
            localStorage.setItem('counseling_actions_' + state.topic.id,
                JSON.stringify(snap.actions.map(a => a.done ? 1 : 0)));
        }

        cb.checked = nowDone;
        label.classList.toggle('done', nowDone);
        if (window.GameAudio) GameAudio.sfx(nowDone ? 'star' : 'tap');
    });

    el.rxSave.addEventListener('click', () => {
        const snap = state.currentSnap;
        if (!snap || snap.savedAt) return;
        const d = new Date();
        const pad = n => String(n).padStart(2, '0');
        snap.savedAt = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
            ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
        const list = loadSavedRx();
        list.unshift(snap);
        persistSaved(list);
        el.rxSave.disabled = true;
        el.rxSave.textContent = '已保存 ✓';
        toast('💝', '处方已保存！在话题页点「📜 我的处方」随时回看', null);
        if (window.GameAudio) GameAudio.sfx('win');
    });

    el.btnMyRx.addEventListener('click', () => {
        const list = loadSavedRx();
        if (!list.length) {
            toast('📜', '还没有保存过处方——完成一次咨询后点「保存处方」，就能在这里回看', null);
            return;
        }
        clearTimers();
        removeTyping();
        state.rxMode = 'saved';
        el.needPanel.classList.add('hidden');
        el.chatPanel.classList.add('hidden');
        el.rxPanel.classList.remove('hidden');
        el.rxSave.style.display = 'none';
        el.rxAgain.textContent = '← 返回话题';
        renderSavedList(list);
        el.rxPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
        chime();
    });

    el.rxAgain.addEventListener('click', () => {
        state.rxMode = 'fresh';
        el.rxSave.style.display = '';
        el.rxSave.disabled = false;
        el.rxSave.textContent = '保存处方';
        el.rxAgain.textContent = '再聊一次';
        clearTimers();
        removeTyping();
        el.rxPanel.classList.add('hidden');
        el.chatPanel.classList.add('hidden');
        el.needPanel.classList.remove('hidden');
        setTheme('theme-soft');
        renderTopics(autoOrder(), null);
        el.needPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    /* ---------- 欢迎气泡（自动跳出） ---------- */
    function toast(emoji, text, targetTopic) {
        el.toastEmoji.textContent = emoji;
        el.toastText.textContent = text;
        window.toastTarget = targetTopic || null;
        el.counselToast.classList.remove('hidden');
    }
    el.toastGo.addEventListener('click', () => {
        el.counselToast.classList.add('hidden');
        if (window.toastTarget) startTopic(window.toastTarget);
    });
    el.toastClose.addEventListener('click', () => el.counselToast.classList.add('hidden'));

    /* ---------- 氛围音 ---------- */
    let rainCtx = null, rainNodes = null, rainOn = false;

    function buildRain() {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        rainCtx = rainCtx || new AC();
        const len = rainCtx.sampleRate * 2;
        const buf = rainCtx.createBuffer(1, len, rainCtx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
        const src = rainCtx.createBufferSource();
        src.buffer = buf; src.loop = true;
        const filter = rainCtx.createBiquadFilter();
        filter.type = 'lowpass'; filter.frequency.value = 820; filter.Q.value = 0.6;
        const gain = rainCtx.createGain();
        gain.gain.value = 0;
        gain.gain.linearRampToValueAtTime(0.05, rainCtx.currentTime + 1.5);
        src.connect(filter); filter.connect(gain); gain.connect(rainCtx.destination);
        src.start();
        return { src, gain };
    }

    el.rainToggle.addEventListener('click', () => {
        if (!rainNodes) rainNodes = buildRain();
        if (!rainNodes) return;
        if (rainCtx.state === 'suspended') rainCtx.resume();
        rainOn = !rainOn;
        const g = rainNodes.gain.gain;
        g.cancelScheduledValues(rainCtx.currentTime);
        g.linearRampToValueAtTime(rainOn ? 0.05 : 0, rainCtx.currentTime + 0.8);
        el.rainToggle.classList.toggle('on', rainOn);
        el.rainToggle.textContent = rainOn ? '🌧 雨声开' : '🌧 雨声';
        if (window.GameAudio) GameAudio.unlock();
    });

    function syncBgmBtn() {
        const muted = window.GameAudio ? GameAudio.isMuted() : true;
        el.bgmToggle.classList.toggle('on', !muted);
        el.bgmToggle.textContent = muted ? '🎵 音乐' : '🎵 音乐开';
    }
    el.bgmToggle.addEventListener('click', () => {
        if (!window.GameAudio) return;
        GameAudio.unlock();
        GameAudio.setMuted(!GameAudio.isMuted());
        syncBgmBtn();
    });
    document.addEventListener('pointerdown', () => later(syncBgmBtn, 300), { once: true });
    document.addEventListener('visibilitychange', () => {
        if (!rainCtx) return;
        if (document.hidden) rainCtx.suspend(); else if (rainOn) rainCtx.resume();
    });

    /* ---------- 事件绑定 ---------- */
    el.kwGo.addEventListener('click', runKeywordSearch);
    el.kwInput.addEventListener('keydown', e => { if (e.key === 'Enter') runKeywordSearch(); });
    el.chatSend.addEventListener('click', sendChat);
    el.chatInput.addEventListener('keydown', e => { if (e.key === 'Enter') sendChat(); });
    el.chatBack.addEventListener('click', () => {
        if (breathStop) breathStop.end(false, true);   // 中断流程时静默关闭呼吸遮罩
        clearTimers();
        removeTyping();
        el.chatPanel.classList.add('hidden');
        el.rxPanel.classList.add('hidden');
        el.needPanel.classList.remove('hidden');
        setTheme('theme-soft');
        renderTopics(autoOrder(), null);
    });

    /* 快捷关键词 */
    const QUICK = ['面试', '焦虑', '失眠', '内耗', '迷茫', '拖延'];
    QUICK.forEach(k => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'quick-chip';
        b.textContent = k;
        b.addEventListener('click', () => { el.kwInput.value = k; runKeywordSearch(); });
        el.kwQuick.appendChild(b);
    });

    /* ---------- 启动 ---------- */
    const order = autoOrder();
    renderTopics(order, null);

    // 自动跳出欢迎气泡：900ms 后按时间推荐 Top1
    later(() => {
        const top = order[0];
        toast(top.emoji, timeHint() + '——要不要先聊聊「' + top.title + '」？', top);
    }, 900);

    later(syncBgmBtn, 200);
})();
