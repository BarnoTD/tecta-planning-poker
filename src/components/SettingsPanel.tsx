import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';

type DeckPreset = 'fibonacci' | 'tshirt' | 'custom';

interface SettingsPanelProps {
  votingDurationMs: number;
  deckPreset: DeckPreset;
  isMuted: boolean;
  masterVolume: number;
  onChangeDuration: (ms: number) => void;
  onChangeDeck: (preset: DeckPreset) => void;
  onToggleMute: () => void;
  onChangeVolume: (v: number) => void;
  onResetSession: () => void;
  isOpen: boolean;
  onClose: () => void;
}

const DURATION_OPTIONS = [
  { label: '30s', value: 30000 },
  { label: '60s', value: 60000 },
  { label: '120s', value: 120000 },
  { label: 'No limit', value: 0 },
];

const DECK_OPTIONS: { label: string; value: DeckPreset; desc: string }[] = [
  { label: 'Fibonacci', value: 'fibonacci', desc: '1, 2, 3, 5, 8, 13, 20, 40' },
  { label: 'T-Shirt', value: 'tshirt', desc: 'XS, S, M, L, XL, XXL' },
  { label: 'Custom', value: 'custom', desc: 'Manual selection' },
];

export default function SettingsPanel({
  votingDurationMs,
  deckPreset,
  isMuted,
  masterVolume,
  onChangeDuration,
  onChangeDeck,
  onToggleMute,
  onChangeVolume,
  onResetSession,
  isOpen,
  onClose,
}: SettingsPanelProps): JSX.Element {
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const handleVolumeChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onChangeVolume(parseFloat(e.target.value));
    },
    [onChangeVolume],
  );

  return (
    <>
      <motion.div
        animate={{ x: isOpen ? 0 : '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="fixed right-0 top-0 bottom-0 z-40 w-[280px]"
      >
        <div className="h-full bg-poker-crt border-l border-poker-table-light/20 flex flex-col">
          <div className="flex items-center justify-between p-3 border-b border-poker-table-light/20">
            <div className="font-pixel text-poker-gold text-xs tracking-wider">SETTINGS</div>
            <button onClick={onClose} className="text-poker-table-light/60 hover:text-poker-table-light font-pixel text-xs">✕</button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-6">
            <div>
              <div className="font-pixel text-poker-table-light text-[10px] mb-2">VOTING TIMER</div>
              <div className="flex gap-2">
                {DURATION_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => onChangeDuration(opt.value)}
                    className={`flex-1 py-2 rounded-lg border text-[10px] font-pixel transition-colors ${
                      votingDurationMs === opt.value
                        ? 'bg-poker-gold/20 border-poker-gold/40 text-poker-gold'
                        : 'border-poker-table-light/30 text-poker-table-light hover:bg-poker-table-light/10'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="font-pixel text-poker-table-light text-[10px] mb-2">DECK PRESET</div>
              <div className="space-y-2">
                {DECK_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => onChangeDeck(opt.value)}
                    className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                      deckPreset === opt.value
                        ? 'bg-poker-gold/20 border-poker-gold/40 text-poker-gold'
                        : 'border-poker-table-light/30 text-poker-table-light hover:bg-poker-table-light/10'
                    }`}
                  >
                    <div className="font-pixel text-[10px]">{opt.label}</div>
                    <div className="text-poker-table-light/50 text-[10px] mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="font-pixel text-poker-table-light text-[10px] mb-2">SOUND</div>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-white">Mute all</span>
                  <button
                    onClick={onToggleMute}
                    className={`w-10 h-5 rounded-full transition-colors relative ${
                      isMuted ? 'bg-poker-table-light/30' : 'bg-poker-neon/40'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-white absolute top-0.5 transition-transform ${
                        isMuted ? 'left-0.5' : 'left-[18px]'
                      }`}
                    />
                  </button>
                </div>
                {!isMuted && (
                  <div className="flex items-center gap-2">
                    <span className="text-poker-table-light text-[10px] font-pixel">Vol</span>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={masterVolume}
                      onChange={handleVolumeChange}
                      className="flex-1 accent-poker-gold"
                    />
                    <span className="text-poker-table-light text-[10px] font-pixel w-6 text-right">
                      {Math.round(masterVolume * 100)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-poker-table-light/20">
              <button
                onClick={() => setShowResetConfirm(true)}
                className="w-full py-2 rounded-lg border border-poker-red/30 text-poker-red/60 text-[10px] font-pixel hover:bg-poker-red/10 transition-colors"
              >
                RESET SESSION
              </button>
            </div>
          </div>
        </div>
      </motion.div>

      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-poker-crt border border-poker-table-light/30 rounded-xl p-6 max-w-sm w-full">
            <div className="font-pixel text-poker-gold text-xs tracking-wider mb-3">RESET SESSION?</div>
            <div className="text-poker-table-light text-xs mb-4">
              This will clear all tickets, votes, and player state for everyone in the room. This cannot be undone.
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 py-2 rounded-lg border border-poker-table-light/30 text-poker-table-light font-pixel text-xs hover:bg-poker-table-light/10"
              >
                CANCEL
              </button>
              <button
                onClick={() => { onResetSession(); setShowResetConfirm(false); onClose(); }}
                className="flex-1 py-2 rounded-lg bg-poker-red/20 border border-poker-red/40 text-poker-red font-pixel text-xs hover:bg-poker-red/30"
              >
                RESET
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
