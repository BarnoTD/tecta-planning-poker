import { useCallback, useRef } from 'react';

type SynthSound = 'cardSelect' | 'cardLock' | 'reveal' | 'consensus' | 'timerTick' | 'phaseTransition';

let ctx: AudioContext | null = null;

function getCtx(): AudioContext {
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function playTone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.15) {
  const c = getCtx();
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, c.currentTime);
  gain.gain.setValueAtTime(volume, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start();
  osc.stop(c.currentTime + duration);
}

function playNoise(duration: number, volume = 0.08) {
  const c = getCtx();
  const bufferSize = c.sampleRate * duration;
  const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  const source = c.createBufferSource();
  source.buffer = buffer;
  const gain = c.createGain();
  gain.gain.setValueAtTime(volume, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
  const filter = c.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.setValueAtTime(2000, c.currentTime);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(c.destination);
  source.start();
}

interface UseSynthAudioReturn {
  play: (name: SynthSound) => void;
  setVolume: (v: number) => void;
  setMuted: (m: boolean) => void;
}

export default function useSynthAudio(initialVolume = 0.5): UseSynthAudioReturn {
  const volumeRef = useRef(initialVolume);
  const mutedRef = useRef(false);

  const play = useCallback((name: SynthSound) => {
    if (mutedRef.current) return;
    const vol = volumeRef.current;
    const c = getCtx();
    const now = c.currentTime;

    switch (name) {
      case 'cardSelect':
        playTone(800, 0.08, 'square', vol * 0.1);
        break;

      case 'cardLock':
        playTone(200, 0.15, 'sine', vol * 0.15);
        setTimeout(() => playTone(150, 0.12, 'triangle', vol * 0.1), 60);
        break;

      case 'reveal': {
        [300, 400, 500, 600].forEach((f, i) => {
          setTimeout(() => playTone(f, 0.3, 'sine', vol * 0.12), i * 100);
        });
        break;
      }

      case 'consensus': {
        [523, 659, 784, 1047].forEach((f, i) => {
          setTimeout(() => playTone(f, 0.4, 'sine', vol * 0.15), i * 120);
        });
        break;
      }

      case 'timerTick':
        playTone(1200, 0.04, 'square', vol * 0.05);
        break;

      case 'phaseTransition': {
        const sweep = c.createOscillator();
        const gain = c.createGain();
        sweep.type = 'sine';
        sweep.frequency.setValueAtTime(400, now);
        sweep.frequency.exponentialRampToValueAtTime(800, now + 0.2);
        gain.gain.setValueAtTime(vol * 0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        sweep.connect(gain);
        gain.connect(c.destination);
        sweep.start(now);
        sweep.stop(now + 0.25);
        playNoise(0.2, vol * 0.06);
        break;
      }
    }
  }, []);

  const setVolume = useCallback((v: number) => { volumeRef.current = v; }, []);
  const setMuted = useCallback((m: boolean) => { mutedRef.current = m; }, []);

  return { play, setVolume, setMuted };
}
