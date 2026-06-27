import { useEffect, useRef } from 'react';
import type { Phase } from '@/lib/crdt-schema';

const DEFAULT_AUDIO_PATHS = ['/music/theme.mp3', '/music/theme.ogg', '/music/theme.wav'];

function getPaths(src?: string): string[] {
  return src ? [src] : DEFAULT_AUDIO_PATHS;
}

let ctx: AudioContext | null = null;

function getCtx(): AudioContext {
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

let cachedBuffer: AudioBuffer | null = null;
let fileCheckDone = false;

async function findAudioFile(src?: string): Promise<AudioBuffer | null> {
  if (cachedBuffer && !src) return cachedBuffer;
  if (fileCheckDone && !src) return null;
  const c = getCtx();
  for (const path of getPaths(src)) {
    try {
      const res = await fetch(path);
      if (!res.ok) {
        console.log(`[Ambient] No file at ${path} (${res.status})`);
        continue;
      }
      const arrayBuf = await res.arrayBuffer();
      const buf = await c.decodeAudioData(arrayBuf);
      if (!src) {
        cachedBuffer = buf;
        fileCheckDone = true;
      }
      console.log(`[Ambient] Loaded custom audio from ${path}`);
      return buf;
    } catch (e) {
      console.warn(`[Ambient] Failed to load ${path}:`, e);
      continue;
    }
  }
  if (!src) {
    fileCheckDone = true;
  }
  console.log('[Ambient] No custom audio file found, using synth fallback');
  return null;
}

function stopAll(nodes: Record<string, any>) {
  Object.values(nodes).forEach((n) => {
    if (n && typeof n === 'object') {
      if ('stop' in n) try { (n as OscillatorNode | AudioBufferSourceNode).stop(); } catch { }
      if ('disconnect' in n) try { (n as AudioNode).disconnect(); } catch { }
    }
  });
}

interface UseAmbientMusicOptions {
  phase: Phase;
  isMuted: boolean;
  volume: number;
  src?: string;
}

export default function useAmbientMusic({ phase, isMuted, volume, src }: UseAmbientMusicOptions) {
  // Example: pass src="/music/custom-track.mp3" to override the default theme lookup
  console.log('[Ambient] Hook called with phase:', phase, 'muted:', isMuted, 'vol:', volume);
  const nodesRef = useRef<Record<string, any>>({});
  const currentPhaseRef = useRef<Phase>('lobby');
  const cancelledRef = useRef(false);
  const gainRef = useRef<GainNode | null>(null);

  useEffect(() => {
    if (isMuted || volume === 0) {
      stopAll(nodesRef.current);
      nodesRef.current = {};
      return;
    }

    const prevPhase = currentPhaseRef.current;
    currentPhaseRef.current = phase;

    if (phase === prevPhase) return;
    if (phase === 'lobby' || phase === 'results') {
      stopAll(nodesRef.current);
      nodesRef.current = {};
      return;
    }

    cancelledRef.current = false;
    const c = getCtx();
    const now = c.currentTime;

    findAudioFile(src).then((buffer) => {
      if (cancelledRef.current) return;

      if (buffer) {
        stopAll(nodesRef.current);

        const gain = c.createGain();
        gain.gain.setValueAtTime(volume * 0.5, now);
        gain.connect(c.destination);
        gainRef.current = gain;

        const src = c.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        src.connect(gain);
        src.start(now);

        nodesRef.current = { src, gain };
      } else {
        stopAll(nodesRef.current);
        const vol = volume;

        const o1 = c.createOscillator();
        const g1 = c.createGain();
        const f1 = c.createBiquadFilter();
        o1.type = 'triangle';

        const o2 = c.createOscillator();
        const g2 = c.createGain();
        const f2 = c.createBiquadFilter();
        o2.type = 'sine';

        if (phase === 'reveal' || phase === 'discussion') {
          o1.frequency.setValueAtTime(220, now);
          o2.frequency.setValueAtTime(330, now);
          g1.gain.setValueAtTime(0, now);
          g1.gain.linearRampToValueAtTime(vol * 0.06, now + 0.5);
          g2.gain.setValueAtTime(0, now);
          g2.gain.linearRampToValueAtTime(vol * 0.04, now + 0.5);
        } else {
          o1.frequency.setValueAtTime(130, now);
          o1.frequency.linearRampToValueAtTime(135, now + 4);
          o2.frequency.setValueAtTime(195, now);
          o2.frequency.linearRampToValueAtTime(198, now + 4);
          g1.gain.setValueAtTime(0, now);
          g1.gain.linearRampToValueAtTime(vol * 0.04, now + 1);
          g2.gain.setValueAtTime(0, now);
          g2.gain.linearRampToValueAtTime(vol * 0.02, now + 1);
        }

        f1.type = 'lowpass';
        f1.frequency.setValueAtTime(400, now);
        f2.type = 'lowpass';
        f2.frequency.setValueAtTime(400, now);

        o1.connect(f1);
        f1.connect(g1);
        g1.connect(c.destination);
        o2.connect(f2);
        f2.connect(g2);
        g2.connect(c.destination);

        o1.start(now);
        o2.start(now);

        nodesRef.current = { osc1: o1, osc2: o2, gain1: g1, gain2: g2, filter1: f1 };
      }
    });

    return () => {
      cancelledRef.current = true;
      setTimeout(() => {
        stopAll(nodesRef.current);
        nodesRef.current = {};
      }, 200);
    };
  }, [phase, isMuted, volume, src]);

  useEffect(() => {
    if (gainRef.current) {
      gainRef.current.gain.setValueAtTime(volume * 0.5, getCtx().currentTime);
    }
  }, [volume]);
}
