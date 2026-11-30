/* ===== 见缝插针音效与背景音乐（Web Audio 合成） ===== */

window.GameAudio = (function () {
    'use strict';

    let ctx = null;
    let master = null;
    let bgmGain = null;
    let sfxGain = null;
    let muted = false;
    let bgmTimer = null;
    let bgmPlaying = false;

    function ensure() {
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            ctx = new AC();
            master = ctx.createGain();
            master.gain.value = muted ? 0 : 1;
            master.connect(ctx.destination);

            bgmGain = ctx.createGain();
            bgmGain.gain.value = 0.16;
            bgmGain.connect(master);

            sfxGain = ctx.createGain();
            sfxGain.gain.value = 0.5;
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
        gain.gain.exponentialRampToValueAtTime(vol, startTime + 0.01);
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
            case 'shoot':
                playNote(720, t, 0.1, 'square', sfxGain, 0.28, 1300);
                break;
            case 'stick':
                playNote(1200, t, 0.06, 'square', sfxGain, 0.22, 900);
                break;
            case 'fail':
                playNote(300, t, 0.28, 'sawtooth', sfxGain, 0.35, 80);
                playNote(180, t + 0.1, 0.24, 'square', sfxGain, 0.25, 60);
                break;
            case 'clear':
                [659, 784, 988, 1319].forEach((f, i) => {
                    playNote(f, t + i * 0.1, 0.16, 'square', sfxGain, 0.3);
                });
                break;
            default:
                break;
        }
    }

    const BEAT = 0.17;
    const MELODY = [
        659, 784, 988, 784, 880, 988, 1175, 988,
        784, 880, 988, 880, 659, 784, 880, 784,
        698, 880, 1046, 880, 988, 1175, 1319, 1175,
        880, 988, 1175, 988, 784, 880, 988, 880
    ];
    const BASS = [
        165, 165, 220, 220,
        175, 175, 220, 220,
        196, 196, 262, 262,
        147, 147, 196, 196
    ];

    function scheduleLoop() {
        if (!bgmPlaying || !ensure()) return;
        const start = ctx.currentTime + 0.06;

        MELODY.forEach((freq, i) => {
            if (!freq) return;
            playNote(freq, start + i * BEAT, BEAT * 0.8, 'square', bgmGain, 0.20);
        });
        BASS.forEach((freq, i) => {
            playNote(freq, start + i * BEAT * 2, BEAT * 1.55, 'triangle', bgmGain, 0.26);
        });

        const loopDur = MELODY.length * BEAT;
        bgmTimer = setTimeout(scheduleLoop, (loopDur - 0.1) * 1000);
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
