import { useCallback, useRef, useState } from 'react';
import { Howl } from 'howler';

type SoundName = 'cardSelect' | 'cardLock' | 'timerTick' | 'reveal' | 'consensus' | 'chipCount';

interface UseAudioReturn {
  playSound: (name: SoundName) => void;
  masterVolume: number;
  setMasterVolume: (v: number) => void;
  isMuted: boolean;
  toggleMute: () => void;
}

const soundPaths: Record<SoundName, string> = {
  cardSelect: '/audio/cardSelect.mp3',
  cardLock: '/audio/cardLock.mp3',
  timerTick: '/audio/timerTick.mp3',
  reveal: '/audio/reveal.mp3',
  consensus: '/audio/consensus.mp3',
  chipCount: '/audio/chipCount.mp3',
};

export default function useAudio(): UseAudioReturn {
  const [masterVolume, setMasterVolumeState] = useState(0.5);
  const [isMuted, setIsMuted] = useState(false);
  const howlsRef = useRef<Map<string, Howl>>(new Map());

  const setMasterVolume = useCallback((v: number): void => {
    setMasterVolumeState(Math.max(0, Math.min(1, v)));
  }, []);

  const toggleMute = useCallback((): void => {
    setIsMuted((m) => !m);
  }, []);

  const playSound = useCallback(
    (name: SoundName): void => {
      if (isMuted) return;

      let howl = howlsRef.current.get(name);
      if (!howl) {
        howl = new Howl({
          src: [soundPaths[name]],
          volume: masterVolume,
          onloaderror: () => {
            console.warn('[Audio] Failed to load:', soundPaths[name]);
          },
        });
        howlsRef.current.set(name, howl);
      }

      howl.volume(masterVolume);
      howl.play();
    },
    [isMuted, masterVolume],
  );

  return {
    playSound,
    masterVolume,
    setMasterVolume,
    isMuted,
    toggleMute,
  };
}
