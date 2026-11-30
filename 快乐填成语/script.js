/* ===== 快乐填成语 ===== */

(() => {
    'use strict';

    const ROUND_SIZE = 10;
    const BEST_KEY = 'idiom_fill_best';

    /* 成语题库：blank 为空格下标（0 起），options 含正确字与干扰字 */
    const IDIOMS = [
        {
            word: '守株待兔', blank: 1, answer: '株',
            options: ['株', '珠', '朱', '猪'],
            pinyin: 'shǒu zhū dài tù',
            meaning: '比喻不主动努力，死守狭隘经验，妄想得到意外收获。',
            origin: '《韩非子·五蠹》',
            example: '学习不能靠守株待兔，要主动去思考和练习。'
        },
        {
            word: '掩耳盗铃', blank: 2, answer: '盗',
            options: ['盗', '道', '到', '倒'],
            pinyin: 'yǎn ěr dào líng',
            meaning: '捂住耳朵偷铃铛，比喻自己欺骗自己，明明掩盖不住的事情偏要设法掩盖。',
            origin: '《吕氏春秋·自知》',
            example: '考试作弊还假装没人知道，简直是掩耳盗铃。'
        },
        {
            word: '亡羊补牢', blank: 3, answer: '牢',
            options: ['牢', '劳', '老', '恼'],
            pinyin: 'wáng yáng bǔ láo',
            meaning: '羊丢了再去修羊圈，比喻出了问题及时补救，可以防止继续受损失。',
            origin: '《战国策·楚策四》',
            example: '这次没考好没关系，亡羊补牢，赶紧把错题弄懂。'
        },
        {
            word: '刻舟求剑', blank: 0, answer: '刻',
            options: ['刻', '克', '课', '客'],
            pinyin: 'kè zhōu qiú jiàn',
            meaning: '在船上刻记号找掉进水里的剑，比喻拘泥固执、不知道事物已经变化。',
            origin: '《吕氏春秋·察今》',
            example: '情况已经变了，还按老办法办事，无异于刻舟求剑。'
        },
        {
            word: '井底之蛙', blank: 3, answer: '蛙',
            options: ['蛙', '娃', '挖', '哇'],
            pinyin: 'jǐng dǐ zhī wā',
            meaning: '井底的青蛙只能看见井口那么大的一片天，比喻见识狭小的人。',
            origin: '《庄子·秋水》',
            example: '多出去走走看看，别做井底之蛙。'
        },
        {
            word: '自相矛盾', blank: 2, answer: '矛',
            options: ['矛', '茅', '毛', '贸'],
            pinyin: 'zì xiāng máo dùn',
            meaning: '比喻自己说的话或做的事前后抵触，不能自圆其说。',
            origin: '《韩非子·难一》',
            example: '他前后两句话自相矛盾，让人不知该信哪一句。'
        },
        {
            word: '画龙点睛', blank: 3, answer: '睛',
            options: ['睛', '晴', '精', '情'],
            pinyin: 'huà lóng diǎn jīng',
            meaning: '画好龙后再点上眼睛，比喻在关键处点明要旨，使内容更加生动传神。',
            origin: '唐·张彦远《历代名画记》',
            example: '文章结尾这一句画龙点睛，让人印象深刻。'
        },
        {
            word: '对牛弹琴', blank: 2, answer: '弹',
            options: ['弹', '谈', '淡', '蛋'],
            pinyin: 'duì niú tán qín',
            meaning: '对着牛弹琴，比喻对不懂道理的人讲道理，白费口舌。',
            origin: '汉·牟融《理惑论》',
            example: '跟他讲这些专业知识，简直是对牛弹琴。'
        },
        {
            word: '叶公好龙', blank: 2, answer: '好',
            options: ['好', '号', '豪', '浩'],
            pinyin: 'yè gōng hào lóng',
            meaning: '比喻表面爱好某事物，实际上并不真正爱好。',
            origin: '汉·刘向《新序·杂事》',
            example: '他说自己爱读书，却从不翻书，这不是叶公好龙吗？'
        },
        {
            word: '拔苗助长', blank: 0, answer: '拔',
            options: ['拔', '拨', '跋', '把'],
            pinyin: 'bá miáo zhù zhǎng',
            meaning: '把禾苗拔高帮助它生长，比喻违反事物发展规律，急于求成，反而把事情弄坏。',
            origin: '《孟子·公孙丑上》',
            example: '教育孩子不能拔苗助长，要循序渐进。'
        },
        {
            word: '守口如瓶', blank: 3, answer: '瓶',
            options: ['瓶', '平', '评', '凭'],
            pinyin: 'shǒu kǒu rú píng',
            meaning: '嘴巴像瓶口一样封得严实，形容说话谨慎，严守秘密。',
            origin: '宋·周密《癸辛杂识》',
            example: '这件事他守口如瓶，一个人也没告诉。'
        },
        {
            word: '一鸣惊人', blank: 1, answer: '鸣',
            options: ['鸣', '明', '名', '铭'],
            pinyin: 'yī míng jīng rén',
            meaning: '一叫就使人震惊，比喻平时没有突出表现，一下子做出惊人的成绩。',
            origin: '《史记·滑稽列传》',
            example: '他默默训练了一年，这次比赛一鸣惊人。'
        },
        {
            word: '狐假虎威', blank: 1, answer: '假',
            options: ['假', '架', '驾', '价'],
            pinyin: 'hú jiǎ hǔ wēi',
            meaning: '狐狸借老虎的威势吓唬百兽，比喻依仗别人的势力欺压人。',
            origin: '《战国策·楚策一》',
            example: '他仗着哥哥是班长狐假虎威，同学们都不服气。'
        },
        {
            word: '滥竽充数', blank: 1, answer: '竽',
            options: ['竽', '鱼', '渔', '愚'],
            pinyin: 'làn yú chōng shù',
            meaning: '不会吹竽的人混在乐队里充数，比喻没有真才实学的人混在行家里凑数。',
            origin: '《韩非子·内储说上》',
            example: '合唱时他只是张张嘴，完全是在滥竽充数。'
        },
        {
            word: '望梅止渴', blank: 3, answer: '渴',
            options: ['渴', '喝', '褐', '竭'],
            pinyin: 'wàng méi zhǐ kě',
            meaning: '用想象梅子来解渴，比喻用空想安慰自己。',
            origin: '南朝宋·刘义庆《世说新语·假谲》',
            example: '光想着以后会变好而不行动，只是望梅止渴。'
        },
        {
            word: '胸有成竹', blank: 3, answer: '竹',
            options: ['竹', '足', '烛', '逐'],
            pinyin: 'xiōng yǒu chéng zhú',
            meaning: '画竹子前心里已有竹子的形象，比喻做事之前已有通盘考虑和把握。',
            origin: '宋·苏轼《文与可画筼筜谷偃竹记》',
            example: '赛前他准备充分，走上考场时胸有成竹。'
        }
    ];

    /* 每个成语对应的卡通插图提示词 */
    const SCENES = {
        '守株待兔': 'A farmer leaning on a tree stump in a sunny field, a rabbit running away, ancient Chinese countryside, cute children storybook illustration, warm colors, no text',
        '掩耳盗铃': 'A man covering his ears while trying to steal a golden bell from a door, ancient Chinese house, humorous cute children storybook illustration, no text',
        '亡羊补牢': 'A shepherd repairing a wooden sheep pen fence with sheep nearby, ancient Chinese countryside, cute children storybook illustration, warm colors, no text',
        '刻舟求剑': 'A man on a small wooden boat carving a mark on the boat while a sword falls into the river, ancient China, cute children storybook illustration, no text',
        '井底之蛙': 'A little green frog sitting at the bottom of a deep stone well looking up at a small circle of sky, cute children storybook illustration, soft light, no text',
        '自相矛盾': 'An ancient Chinese merchant at a market stall holding a long spear and a shield, confused expression, cute children storybook illustration, warm colors, no text',
        '画龙点睛': 'A Chinese painter adding the eyes to a painted dragon on a scroll, the dragon seems alive, traditional cute children storybook illustration, no text',
        '对牛弹琴': 'A scholar playing a guqin zither in front of a puzzled cow in a meadow, ancient China, humorous cute children storybook illustration, no text',
        '叶公好龙': 'A man in a house full of dragon decorations looking surprised as a friendly real dragon appears outside the window, cute children storybook illustration, no text',
        '拔苗助长': 'A farmer pulling rice seedlings upward in a green paddy field with a worried face, ancient Chinese countryside, cute children storybook illustration, no text',
        '守口如瓶': 'A person hugging a sealed pottery bottle and putting a finger to the lips, ancient Chinese clothes, cute children storybook illustration, no text',
        '一鸣惊人': 'A small bird singing loudly on a branch with golden sound waves, amazed animals watching, cute children storybook illustration, no text',
        '狐假虎威': 'A clever fox walking proudly in front of a big tiger in a forest while other animals hide, cute children storybook illustration, no text',
        '滥竽充数': 'A nervous musician pretending to play a flute among a royal orchestra in an ancient Chinese palace, cute children storybook illustration, no text',
        '望梅止渴': 'Tired ancient Chinese soldiers on a march looking at plum trees on a hill and imagining sour plums, cute children storybook illustration, warm colors, no text',
        '胸有成竹': 'A confident Chinese painter holding a brush in front of bamboo, bamboo picture already clear in his mind, ink wash cute children storybook illustration, no text'
    };

    const el = {
        hudIndex: document.getElementById('hudIndex'),
        hudScore: document.getElementById('hudScore'),
        hudBest: document.getElementById('hudBest'),
        progressBar: document.getElementById('progressBar'),
        progressText: document.getElementById('progressText'),
        idiomCard: document.getElementById('idiomCard'),
        idiomChars: document.getElementById('idiomChars'),
        idiomHint: document.getElementById('idiomHint'),
        optionGrid: document.getElementById('optionGrid'),
        feedback: document.getElementById('feedback'),
        explainModal: document.getElementById('explainModal'),
        illustration: document.getElementById('illustration'),
        modalImage: document.getElementById('modalImage'),
        modalIdiom: document.getElementById('modalIdiom'),
        modalPinyin: document.getElementById('modalPinyin'),
        modalMeaning: document.getElementById('modalMeaning'),
        modalOrigin: document.getElementById('modalOrigin'),
        modalExample: document.getElementById('modalExample'),
        nextBtn: document.getElementById('nextBtn'),
        resultModal: document.getElementById('resultModal'),
        resultScore: document.getElementById('resultScore'),
        resultBest: document.getElementById('resultBest'),
        restartBtn: document.getElementById('restartBtn')
    };

    const state = {
        queue: [],
        index: 0,
        score: 0,
        locked: false
    };

    let best = parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0;

    function sfx(name) {
        if (window.GameAudio) window.GameAudio.sfx(name);
    }

    function shuffle(list) {
        const arr = list.slice();
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
    }

    function illustrationUrl(prompt) {
        return 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=' +
            encodeURIComponent(prompt) + '&image_size=landscape_4_3';
    }

    function preloadIllustration(q) {
        const prompt = SCENES[q.word];
        if (!prompt) return;
        el.illustration.classList.remove('failed', 'loaded');
        el.modalImage.alt = q.word + '的成语插图';
        el.modalImage.src = illustrationUrl(prompt);
    }

    el.modalImage.addEventListener('load', () => {
        el.illustration.classList.remove('failed');
        el.illustration.classList.add('loaded');
    });

    el.modalImage.addEventListener('error', () => {
        el.illustration.classList.remove('loaded');
        el.illustration.classList.add('failed');
    });

    function show(node) {
        node.classList.remove('hidden');
    }

    function hide(node) {
        node.classList.add('hidden');
    }

    function startGame() {
        state.queue = shuffle(IDIOMS).slice(0, ROUND_SIZE);
        state.index = 0;
        state.score = 0;
        state.locked = false;
        hide(el.explainModal);
        hide(el.resultModal);
        el.hudBest.textContent = best;
        renderQuestion();
    }

    function renderQuestion() {
        const q = state.queue[state.index];

        el.hudIndex.textContent = (state.index + 1) + '/' + ROUND_SIZE;
        el.hudScore.textContent = state.score;
        el.progressBar.style.width = (state.index / ROUND_SIZE * 100) + '%';
        el.progressText.textContent = '第 ' + (state.index + 1) + ' 题 / 共 ' + ROUND_SIZE + ' 题';
        el.idiomHint.textContent = '选一个字，把成语补完整';
        el.feedback.textContent = '';
        el.idiomCard.classList.remove('shake');

        el.idiomChars.innerHTML = '';
        q.word.split('').forEach((ch, i) => {
            const span = document.createElement('span');
            if (i === q.blank) {
                span.className = 'idiom-blank';
                span.id = 'blankBox';
                span.textContent = '?';
            } else {
                span.className = 'idiom-char';
                span.textContent = ch;
            }
            el.idiomChars.appendChild(span);
        });

        el.optionGrid.innerHTML = '';
        shuffle(q.options).forEach(ch => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'option-btn';
            btn.textContent = ch;
            btn.addEventListener('click', () => choose(btn, ch, q));
            el.optionGrid.appendChild(btn);
        });

        preloadIllustration(q);
    }

    function choose(btn, ch, q) {
        if (state.locked || btn.disabled) return;
        if (window.GameAudio) window.GameAudio.unlock();

        if (ch === q.answer) {
            state.locked = true;
            btn.classList.add('correct');
            Array.from(el.optionGrid.children).forEach(b => { b.disabled = true; });

            const blank = document.getElementById('blankBox');
            if (blank) {
                blank.textContent = ch;
                blank.classList.add('filled');
            }
            state.score += 10;
            el.hudScore.textContent = state.score;
            el.feedback.textContent = '';
            el.idiomHint.textContent = '答对啦！看看这个成语的故事吧';
            sfx('match');

            setTimeout(() => showExplain(q), 520);
        } else {
            btn.classList.add('wrong');
            el.idiomCard.classList.remove('shake');
            void el.idiomCard.offsetWidth;
            el.idiomCard.classList.add('shake');
            el.feedback.textContent = '这个字不对，再想想～';
            sfx('error');
            setTimeout(() => btn.classList.remove('wrong'), 450);
        }
    }

    function showExplain(q) {
        el.modalIdiom.textContent = q.word;
        el.modalPinyin.textContent = q.pinyin;
        el.modalMeaning.textContent = q.meaning;
        el.modalOrigin.textContent = q.origin;
        el.modalExample.textContent = q.example;
        el.nextBtn.textContent = (state.index + 1 >= ROUND_SIZE) ? '查看成绩' : '下一题';
        show(el.explainModal);
    }

    function nextQuestion() {
        sfx('click');
        hide(el.explainModal);
        if (state.index + 1 >= ROUND_SIZE) {
            finish();
            return;
        }
        state.index++;
        state.locked = false;
        renderQuestion();
    }

    function finish() {
        state.locked = true;
        el.progressBar.style.width = '100%';
        el.progressText.textContent = '全部完成！';
        if (state.score > best) {
            best = state.score;
            try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) { /* ignore */ }
        }
        el.hudBest.textContent = best;
        el.resultScore.textContent = state.score;
        el.resultBest.textContent = best;
        show(el.resultModal);
        sfx('win');
    }

    el.nextBtn.addEventListener('click', nextQuestion);

    el.restartBtn.addEventListener('click', () => {
        if (window.GameAudio) {
            window.GameAudio.unlock();
            window.GameAudio.startBgm();
        }
        sfx('click');
        startGame();
    });

    startGame();
})();
