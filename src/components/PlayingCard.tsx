import { motion } from 'framer-motion';
import { CARD_LABELS, CARD_COLORS, GLOW_ACCENTS, getColorKey, type CardValue } from '@/lib/cards';

interface PlayingCardProps {
  value: CardValue;
  faceUp: boolean;
  selected?: boolean;
  disabled?: boolean;
  small?: boolean;
  style?: React.CSSProperties;
  onSelect?: () => void;
}

export default function PlayingCard({
  value,
  faceUp,
  selected = false,
  disabled = false,
  small = false,
  style,
  onSelect,
}: PlayingCardProps): JSX.Element {
  const colorKey = getColorKey(value);

  return (
    <motion.button
      onClick={disabled ? undefined : onSelect}
      disabled={disabled}
      whileHover={!disabled ? { scale: 1.08, y: -6 } : undefined}
      whileTap={!disabled ? { scale: 0.95 } : undefined}
      animate={{
        ...(selected
          ? { y: [-12, -18, -12], scale: 1.1 }
          : { y: 0, scale: 1 }),
      }}
      transition={{
        y: selected
          ? { duration: 2, repeat: Infinity, ease: 'easeInOut' }
          : { type: 'spring', stiffness: 300, damping: 20 },
        scale: { type: 'spring', stiffness: 300, damping: 20 },
      }}
      style={style}
      className={`
        relative perspective-[1200px] cursor-pointer
        ${small ? 'w-16 h-24' : 'w-20 h-28 sm:w-24 sm:h-34'}
        ${disabled ? 'opacity-40 cursor-not-allowed' : ''}
        ${selected ? 'z-10' : 'z-0'}
      `}
    >
      <motion.div
        className="relative w-full h-full"
        animate={{ rotateY: faceUp ? 180 : 0 }}
        transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
        style={{ transformStyle: 'preserve-3d' }}
      >
        <div
          className={`
            absolute inset-0 rounded-xl border-2
            bg-gradient-to-br ${CARD_COLORS[colorKey]}
            ${selected
              ? 'border-poker-gold shadow-lg shadow-poker-gold/40'
              : 'border-poker-table-light/50 shadow-lg shadow-black/30'
            }
            ${GLOW_ACCENTS[colorKey]}
            flex items-center justify-center
            backface-hidden
          `}
          style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
        >
          <div className="text-center">
            <div className={`font-pixel ${small ? 'text-lg' : 'text-2xl sm:text-3xl'} text-white drop-shadow-lg`}>
              {CARD_LABELS[colorKey]}
            </div>
            <div className={`${small ? 'text-[8px]' : 'text-[10px]'} text-poker-gold/60 font-pixel mt-1`}>
              {value === 'coffee' ? 'BREAK' : 'PTS'}
            </div>
          </div>
        </div>

        <div
          className={`
            absolute inset-0 rounded-xl border-2 border-poker-card-back/50
            bg-gradient-to-br from-poker-card-back to-blue-950
            flex items-center justify-center
            backface-hidden
          `}
          style={{ backfaceVisibility: 'hidden' }}
        >
          <div className="text-3xl sm:text-4xl opacity-30 select-none">♠</div>
          <div className="absolute inset-2 rounded-lg border border-poker-gold/10" />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-8 h-8 rounded-full border-2 border-poker-gold/20 flex items-center justify-center">
              <div className="w-3 h-3 rounded-full bg-poker-gold/20" />
            </div>
          </div>
        </div>
      </motion.div>
    </motion.button>
  );
}
