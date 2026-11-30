/* ===== 像素闯关音效与背景音乐（Web Audio 合成，无需音频文件） ===== */

window.GameAudio = (function () {
    'use strict';

    let ctx = null;
    let master = null;
    let bgmGain = null;
    let sfxGain = null;
    let muted = false;
    let bgmTimer = null;
    let bgmPlaying = false;

    const BGM_VOL = 0.22;
    const SFX_VOL = 0.5;

    function ensure() {
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            ctx = new AC();
            master = ctx.createGain();
            master.gain.value = muted ? 0 : 1;
            master.connect(ctx.destination);

            bgmGain = ctx.createGain();
            bgmGain.gain.value = BGM_VOL;
            bgmGain.connect(master);

            sfxGain = ctx.createGain();
            sfxGain.gain.value = SFX_VOL;
            sfxGain.connect(master);
        }
        if (ctx.state === 'suspended') ctx.resume();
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
        osc.stop(startTime + dur + 0.03);
    }

    function sfx(name) {
        const c = ensure();
        if (!c || muted) return;
        const t = c.currentTime + 0.01;

        switch (name) {
            case 'jump':
                playNote(320, t, 0.14, 'triangle', sfxGain, 0.5, 620);
                break;
            case 'coin':
                playNote(988, t, 0.08, 'square', sfxGain, 0.35);
                playNote(1319, t + 0.08, 0.12, 'square', sfxGain, 0.35);
                break;
            case 'stomp':
                playNote(200, t, 0.12, 'square', sfxGain, 0.4, 90);
                break;
            case 'shoot':
                playNote(880, t, 0.1, 'sawtooth', sfxGain, 0.3, 320);
                break;
            case 'hit':
                playNote(240, t, 0.3, 'square', sfxGain, 0.45, 70);
                break;
            case 'win':
                [523, 659, 784, 1046].forEach((f, i) => {
                    playNote(f, t + i * 0.12, 0.18, 'square', sfxGain, 0.35);
                });
                break;
            case 'lose':
                [392, 330, 262, 196].forEach((f, i) => {
                    playNote(f, t + i * 0.16, 0.22, 'triangle', sfxGain, 0.35);
                });
                break;
            default:
                break;
        }
    }

    // 轻快的小调子：4 小节，每拍 0.22 秒
    const BEAT = 0.22;
    const MELODY = [
        659, 784, 1046, 988, 880, 784, 659, 0,
        587, 659, 784, 880, 784, 659, 587, 0,
        523, 659, 784, 1046, 988, 784, 880, 0,
        784, 659, 587, 523, 587, 659, 784, 0
    ];
    const BASS = [
        131, 131, 165, 165,
        110, 110, 165, 165,
        131, 131, 175, 175,
        98, 98, 147, 147
    ];

    function scheduleLoop() {
        if (!bgmPlaying || !ensure()) return;

        const start = ctx.currentTime + 0.06;

        MELODY.forEach((freq, i) => {
            if (!freq) return;
            playNote(freq, start + i * BEAT, BEAT * 0.85, 'square', bgmGain, 0.22);
        });

        BASS.forEach((freq, i) => {
            playNote(freq, start + i * BEAT * 2, BEAT * 1.6, 'triangle', bgmGain, 0.30);
        });

        const loopDur = MELODY.length * BEAT;
        bgmTimer = setTimeout(scheduleLoop, (loopDur - 0.12) * 1000);
    }

    function startBgm() {
        if (!ensure()) return;
        if (bgmPlaying) return;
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

    function toggleMute() {
        ensure();
        muted = !muted;
        if (master) master.gain.value = muted ? 0 : 1;
        return muted;
    }

    function isMuted() {
        return muted;
    }

    return {
        unlock: ensure,
        sfx: sfx,
        startBgm: startBgm,
        stopBgm: stopBgm,
        toggleMute: toggleMute,
        isMuted: isMuted
    };
})();
