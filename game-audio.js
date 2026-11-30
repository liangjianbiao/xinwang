/* ===== 心灵驿站 · 小游戏通用音频引擎 =====
   用法：<script src="../game-audio.js" data-theme="puzzle"></script>
   主题：puzzle（益智）/ logic（逻辑）/ action（动作）/ calm（休闲治愈）
   API：GameAudio.unlock() / sfx(name) / startBgm() / stopBgm()
        toggleMute() / setMuted(bool) / isMuted()
   说明：全部使用 Web Audio 程序化合成，无需任何音频文件；
        首次点击/触摸/按键时自动解锁并播放背景音乐。 */
window.GameAudio = (function () {
    'use strict';

    const scriptEl = document.currentScript;
    const themeName = (scriptEl && scriptEl.dataset.theme) || 'puzzle';
    const showButton = !(scriptEl && scriptEl.dataset.button === 'off');

    const THEMES = {
        puzzle: {
            beat: 0.20, wave: 'triangle', bgmVol: 0.14,
            melody: [
                523, 659, 784, 659, 587, 698, 880, 698,
                659, 784, 988, 784, 523, 659, 784, 523,
                523, 659, 784, 659, 587, 698, 880, 698,
                659, 880, 988, 880, 784, 659, 587, 523
            ],
            bass: [131, 131, 147, 147, 165, 165, 131, 131]
        },
        logic: {
            beat: 0.26, wave: 'sine', bgmVol: 0.15,
            melody: [
                392, 440, 523, 440, 349, 392, 523, 392,
                440, 523, 587, 523, 392, 349, 330, 392,
                392, 440, 523, 440, 349, 392, 523, 392,
                523, 587, 659, 587, 523, 440, 392, 330
            ],
            bass: [98, 98, 87, 87, 110, 110, 98, 98]
        },
        action: {
            beat: 0.145, wave: 'square', bgmVol: 0.10,
            melody: [
                880, 988, 1046, 988, 784, 880, 988, 880,
                880, 1046, 1175, 1046, 988, 880, 784, 880,
                880, 988, 1046, 988, 784, 880, 988, 1046,
                1175, 1046, 988, 880, 784, 880, 988, 880
            ],
            bass: [110, 110, 131, 131, 98, 98, 110, 110]
        },
        calm: {
            beat: 0.38, wave: 'sine', bgmVol: 0.16,
            melody: [
                261, 329, 392, 329, 293, 349, 440, 349,
                329, 392, 440, 392, 261, 293, 329, 261,
                261, 329, 392, 329, 293, 349, 440, 349,
                392, 440, 523, 440, 392, 349, 329, 261
            ],
            bass: [65, 65, 73, 73, 82, 82, 65, 65]
        }
    };

    const theme = THEMES[themeName] || THEMES.puzzle;

    let ctx = null;
    let master = null;
    let bgmGain = null;
    let sfxGain = null;
    let bgmTimer = null;
    let bgmPlaying = false;
    let muted = false;
    let unlocked = false;

    try {
        muted = localStorage.getItem('game_audio_muted') === '1';
    } catch (e) { /* 隐私模式下忽略 */ }

    function ensure() {
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            try {
                ctx = new AC();
            } catch (e) {
                return null;
            }
            master = ctx.createGain();
            master.gain.value = muted ? 0 : 1;
            master.connect(ctx.destination);

            bgmGain = ctx.createGain();
            bgmGain.gain.value = theme.bgmVol;
            bgmGain.connect(master);

            sfxGain = ctx.createGain();
            sfxGain.gain.value = 0.5;
            sfxGain.connect(master);
        }
        if (ctx.state === 'suspended') {
            try { ctx.resume(); } catch (e) { /* ignore */ }
        }
        return ctx;
    }

    function playNote(freq, startTime, dur, type, target, vol, slideTo) {
        if (!ctx) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, startTime);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, startTime + dur);

        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.exponentialRampToValueAtTime(vol, startTime + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

        osc.connect(gain);
        gain.connect(target || sfxGain);
        osc.start(startTime);
        osc.stop(startTime + dur + 0.04);
    }

    /* 通用音效：不同游戏按语义调用 */
    function sfx(name) {
        const c = ensure();
        if (!c || muted) return;
        const t = c.currentTime + 0.01;

        function n(freq, dur, type, vol, slideTo, delay) {
            playNote(freq, t + (delay || 0), dur, type || 'triangle', sfxGain, vol == null ? 0.25 : vol, slideTo);
        }

        switch (name) {
            case 'click':
                n(880, 0.05, 'square', 0.18);
                break;
            case 'move':
                n(392, 0.055, 'sine', 0.16);
                break;
            case 'select':
            case 'tap':
                n(660, 0.06, 'triangle', 0.2);
                break;
            case 'flip':
                n(620, 0.07, 'sine', 0.22, 900);
                break;
            case 'place':
                n(440, 0.07, 'triangle', 0.2);
                n(660, 0.08, 'triangle', 0.16, null, 0.06);
                break;
            case 'push':
                n(150, 0.12, 'triangle', 0.24, 110);
                break;
            case 'match':
                [523, 659, 784].forEach(function (f, i) {
                    n(f, 0.13, 'triangle', 0.22, null, i * 0.06);
                });
                break;
            case 'clear':
                [659, 784, 988, 1319].forEach(function (f, i) {
                    n(f, 0.14, 'square', 0.2, null, i * 0.08);
                });
                break;
            case 'coin':
            case 'star':
                n(1319, 0.07, 'square', 0.18);
                n(1760, 0.1, 'square', 0.16, null, 0.06);
                break;
            case 'deal':
                n(900, 0.04, 'square', 0.14);
                n(700, 0.05, 'square', 0.12, null, 0.05);
                break;
            case 'shoot':
                n(760, 0.09, 'square', 0.22, 1400);
                break;
            case 'hit':
                n(240, 0.12, 'square', 0.26, 80);
                break;
            case 'gate':
            case 'heal':
                n(440, 0.12, 'triangle', 0.22, 880);
                break;
            case 'error':
                n(300, 0.2, 'sawtooth', 0.24, 160);
                n(180, 0.16, 'square', 0.18, null, 0.1);
                break;
            case 'win':
                [523, 659, 784, 1047].forEach(function (f, i) {
                    n(f, 0.16, 'triangle', 0.26, null, i * 0.1);
                });
                break;
            case 'lose':
                [440, 349, 294, 220].forEach(function (f, i) {
                    n(f, 0.18, 'sawtooth', 0.22, null, i * 0.12);
                });
                break;
            default:
                n(700, 0.05, 'sine', 0.16);
                break;
        }
    }

    function scheduleLoop() {
        if (!bgmPlaying || !ensure()) return;
        const start = ctx.currentTime + 0.06;

        theme.melody.forEach(function (freq, i) {
            if (!freq) return;
            playNote(freq, start + i * theme.beat, theme.beat * 0.8, theme.wave, bgmGain, 0.22);
        });
        theme.bass.forEach(function (freq, i) {
            playNote(freq, start + i * theme.beat * 2, theme.beat * 1.55, 'triangle', bgmGain, 0.28);
        });

        const loopDur = theme.melody.length * theme.beat;
        bgmTimer = setTimeout(scheduleLoop, Math.max(60, (loopDur - 0.1) * 1000));
    }

    function startBgm() {
        if (!ensure() || bgmPlaying) return;
        bgmPlaying = true;
        scheduleLoop();
    }

    function stopBgm() {
        bgmPlaying = false;
        if (bgmTimer) {
            clearTimeout(bgmTimer);
            bgmTimer = null;
        }
    }

    function setMuted(value) {
        ensure();
        muted = !!value;
        if (master) master.gain.value = muted ? 0 : 1;
        try { localStorage.setItem('game_audio_muted', muted ? '1' : '0'); } catch (e) { /* ignore */ }
        updateButton();
        return muted;
    }

    function toggleMute() {
        return setMuted(!muted);
    }

    function isMuted() {
        return muted;
    }

    /* 首次用户手势：解锁音频并开始背景音乐 */
    function unlockAndPlay() {
        ensure();
        unlocked = true;
        if (!bgmPlaying) startBgm();
        document.removeEventListener('pointerdown', unlockAndPlay, true);
        document.removeEventListener('touchstart', unlockAndPlay, true);
        document.removeEventListener('keydown', unlockAndPlay, true);
    }

    document.addEventListener('pointerdown', unlockAndPlay, true);
    document.addEventListener('touchstart', unlockAndPlay, true);
    document.addEventListener('keydown', unlockAndPlay, true);

    /* 悬浮音乐开关（可用 data-button="off" 关闭，自行接管） */
    let btn = null;
    function updateButton() {
        if (btn) btn.textContent = muted ? '🔇' : '🔊';
    }

    function injectButton() {
        if (!showButton || document.getElementById('game-audio-btn')) return;
        btn = document.createElement('button');
        btn.id = 'game-audio-btn';
        btn.type = 'button';
        btn.setAttribute('aria-label', '音乐开关');
        btn.title = '背景音乐开关';
        btn.textContent = muted ? '🔇' : '🔊';
        btn.style.cssText = 'position:fixed;left:14px;bottom:14px;z-index:99999;' +
            'width:42px;height:42px;border-radius:50%;border:none;padding:0;' +
            'background:rgba(28,32,58,.72);color:#fff;font-size:19px;line-height:1;' +
            'cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.28);' +
            'backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);';
        btn.addEventListener('click', function (e) {
            e.stopPropagation();
            toggleMute();
        });
        document.body.appendChild(btn);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', injectButton);
    } else {
        injectButton();
    }

    return {
        theme: themeName,
        unlock: function () { ensure(); unlocked = true; },
        sfx: sfx,
        startBgm: startBgm,
        stopBgm: stopBgm,
        toggleMute: toggleMute,
        setMuted: setMuted,
        isMuted: isMuted
    };
})();
