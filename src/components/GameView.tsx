import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Map as YMap } from 'yjs';
import type { Player, Phase, Ticket, VoteEntry, VoteReveal } from '@/lib/crdt-schema';
import { FULL_DECK, type CardValue } from '@/lib/cards';
import PlayingCard from '@/components/PlayingCard';
import useTimer from '@/hooks/useTimer';
import VoteDistribution from '@/components/VoteDistribution';
import TicketView from '@/components/TicketView';

interface GameViewProps {
  phase: Phase;
  players: Player[];
  tickets: Ticket[];
  votes: YMap<VoteEntry>;
  playerId: string;
  hostId: string;
  currentTicket: Ticket | null;
  currentTicketIndex: number;
  phaseStartTime: number;
  votingDurationMs: number;
  onCommitVote: (value: CardValue) => Promise<void>;
  onReveal: () => Promise<void>;
  onSetPhase: (phase: Phase) => void;
  onNextTicket: () => void;
  myVote: VoteEntry | null;
  allPlayersVoted: boolean;
  onOpenExport?: () => void;
  onOpenTicketList?: () => void;
  onOpenSettings?: () => void;
  onCardSelect?: () => void;
  onTimerTick?: () => void;
}

export default function GameView({
  phase,
  players,
  tickets,
  votes,
  playerId,
  hostId,
  currentTicket,
  currentTicketIndex,
  phaseStartTime,
  votingDurationMs,
  onCommitVote,
  onReveal,
  onSetPhase,
  onNextTicket,
  myVote,
  allPlayersVoted,
  onOpenExport,
  onOpenTicketList,
  onOpenSettings,
  onCardSelect,
  onTimerTick,
}: GameViewProps): JSX.Element {
  const [selectedValue, setSelectedValue] = useState<CardValue | null>(null);
  const [isCommitting, setIsCommitting] = useState(false);
  const [isRevealing, setIsRevealing] = useState(false);

  const myCommitDone = myVote !== null && !('reveal' in myVote);
  const myRevealDone = myVote !== null && 'reveal' in myVote;

  const { remaining, progress, isExpired } = useTimer(
    phase,
    phaseStartTime,
    votingDurationMs,
    useCallback(() => {
      if (phase === 'voting' && hostId === playerId) {
        onSetPhase('reveal');
      }
    }, [phase, hostId, playerId, onSetPhase]),
  );

  const lastTickRef = useRef(0);
  useEffect(() => {
    if (phase === 'voting' && remaining <= 10 && remaining > 0 && remaining !== lastTickRef.current) {
      lastTickRef.current = remaining;
      onTimerTick?.();
    }
    if (phase !== 'voting') lastTickRef.current = 0;
  }, [remaining, phase, onTimerTick]);

  const handleSelectCard = useCallback(
    async (value: CardValue) => {
      if (phase !== 'voting' || myCommitDone) return;
      onCardSelect?.();
      setSelectedValue(value);
      setIsCommitting(true);
      await onCommitVote(value);
      setIsCommitting(false);
    },
    [phase, myCommitDone, onCommitVote, onCardSelect],
  );

  const handleReveal = useCallback(async () => {
    if (phase !== 'voting' || playerId !== hostId) return;
    setIsRevealing(true);
    await onSetPhase('reveal');
    setIsRevealing(false);
  }, [phase, playerId, hostId, onSetPhase]);

  const handleRevealVotes = useCallback(async () => {
    setIsRevealing(true);
    await onReveal();
    setIsRevealing(false);
  }, [onReveal]);

  const isHost = playerId === hostId;
  const phaseLabel = useMemo(() => {
    switch (phase) {
      case 'voting': return 'VOTING';
      case 'reveal': return 'REVEAL';
      case 'discussion': return 'DISCUSSION';
      case 'results': return 'RESULTS';
      default: return phase.toUpperCase();
    }
  }, [phase]);

  const votedCount = useMemo(() => {
    let count = 0;
    players.forEach((p) => {
      const v = p.id === playerId ? myVote : votes.get(p.id);
      if (v) count++;
    });
    return count;
  }, [players, myVote, votes, playerId]);

  const revealedVotes = useMemo(() => {
    if (phase !== 'reveal' && phase !== 'discussion' && phase !== 'results') return [];
    const rv: { playerId: string; playerName: string; value: CardValue }[] = [];
    players.forEach((p) => {
      const voteEntry = p.id === playerId ? myVote : votes.get(p.id);
      if (voteEntry && 'reveal' in voteEntry) {
        rv.push({
          playerId: p.id,
          playerName: p.name,
          value: (voteEntry as VoteReveal).reveal.value as CardValue,
        });
      }
    });
    return rv;
  }, [phase, players, myVote, votes, playerId]);

  const handleNextTicket = useCallback(() => {
    setSelectedValue(null);
    onNextTicket();
  }, [onNextTicket]);

  if (!currentTicket) {
    return (
      <div className="min-h-screen bg-poker-crt flex flex-col items-center justify-center gap-6">
        <div className="text-poker-table-light font-pixel text-sm">
          No tickets loaded. Add tickets to start estimating.
        </div>
        <button
          onClick={() => onSetPhase('lobby')}
          className="px-6 py-2 rounded-xl font-pixel text-xs tracking-wider bg-poker-gold/20 border border-poker-gold/40 text-poker-gold hover:bg-poker-gold/30 transition-all duration-200"
        >
          ← BACK TO LOBBY
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-poker-crt flex flex-col">
      <div className="flex-1 flex flex-col max-w-4xl mx-auto w-full p-4 sm:p-6 gap-4 pt-14">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="font-pixel text-poker-gold text-xs tracking-wider">
              {phaseLabel}
            </span>
            <span className="text-poker-table-light/50 text-xs font-pixel">
              TICKET {currentTicketIndex + 1}/{tickets.length}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {onOpenTicketList && isHost && (
              <button
                onClick={onOpenTicketList}
                className="px-2 py-1 rounded border border-poker-table-light/30 text-poker-table-light text-[10px] font-pixel hover:bg-poker-table-light/10 transition-colors"
              >
                TICKETS
              </button>
            )}
            {onOpenSettings && (
              <button
                onClick={onOpenSettings}
                className="px-2 py-1 rounded border border-poker-table-light/30 text-poker-table-light text-[10px] font-pixel hover:bg-poker-table-light/10 transition-colors"
              >
                ⚙
              </button>
            )}
          </div>
          {(phase === 'voting') && (
            <div className="flex items-center gap-2">
              <div className={`font-pixel text-xs ${remaining <= 10 ? 'text-poker-amber animate-pulse' : 'text-poker-table-light'}`}>
                {remaining}s
              </div>
              <div className="w-20 h-1.5 bg-poker-table/50 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${remaining <= 5 ? 'bg-poker-amber' : remaining <= 10 ? 'bg-poker-gold' : 'bg-poker-gold'}`}
                  style={{ width: `${progress * 100}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <TicketView ticket={currentTicket} />

        <AnimatePresence mode="wait">
          {(phase === 'voting') && (
            <motion.div
              key="voting"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col items-center justify-center gap-6"
            >
              <div className="text-poker-table-light font-pixel text-xs mb-2">
                {myCommitDone
                  ? 'Vote locked in! Waiting for others...'
                  : 'Select your estimate'}
              </div>

              <motion.div
                className="flex flex-wrap justify-center gap-2 sm:gap-3 max-w-lg"
                initial="hidden"
                animate="visible"
                variants={{
                  visible: { transition: { staggerChildren: 0.04 } },
                }}
              >
                {FULL_DECK.map((value, index) => {
                  const isSelected = selectedValue === value && myCommitDone;
                  const center = (FULL_DECK.length - 1) / 2;
                  const rotate = (index - center) * 1.5;
                  return (
                    <div
                      key={String(value)}
                      style={{ transform: `rotate(${rotate}deg)`, transformOrigin: 'bottom center' }}
                    >
                      <motion.div
                        variants={{
                          hidden: { opacity: 0, y: 60, scale: 0.6 },
                          visible: { opacity: 1, y: 0, scale: 1 },
                        }}
                        transition={{ type: 'spring', stiffness: 200, damping: 18 }}
                      >
                        <PlayingCard
                          value={value}
                          faceUp={true}
                          selected={isSelected}
                          disabled={myCommitDone || isCommitting}
                          onSelect={() => handleSelectCard(value)}
                        />
                      </motion.div>
                    </div>
                  );
                })}
              </motion.div>

              <div className="flex items-center gap-4 mt-4">
                <div className="text-poker-table-light/60 font-pixel text-xs">
                  Voted: {votedCount}/{players.length}
                </div>
                {players.filter((p) => {
                  if (p.id === playerId) return myCommitDone;
                  return false;
                }).length > 0 && (
                  <div className="flex -space-x-2">
                    {players.map((p) => {
                      const hasVoted = p.id === playerId ? myCommitDone : false;
                      if (!hasVoted) return null;
                      return (
                        <div
                          key={p.id}
                          className="w-6 h-6 rounded-full bg-poker-gold/20 border border-poker-gold/40 flex items-center justify-center text-[8px] text-poker-gold font-pixel"
                        >
                          {p.name.charAt(0)}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {isHost && (
                <button
                  onClick={handleReveal}
                  disabled={!allPlayersVoted && !isExpired}
                  className={`
                    px-8 py-3 rounded-xl font-pixel text-xs tracking-wider transition-all duration-200
                    ${allPlayersVoted || isExpired
                      ? 'bg-poker-gold/20 border border-poker-gold/40 text-poker-gold hover:bg-poker-gold/30 cursor-pointer'
                      : 'bg-poker-table-light/10 border border-poker-table-light/20 text-poker-table-light/40 cursor-not-allowed'
                    }
                  `}
                >
                  {isExpired ? 'TIME\'S UP — REVEAL' : 'REVEAL VOTES'}
                </button>
              )}
              {!isHost && allPlayersVoted && (
                <div className="text-poker-neon font-pixel text-xs animate-pulse">
                  Waiting for host to reveal...
                </div>
              )}
            </motion.div>
          )}

          {(phase === 'reveal') && (
            <motion.div
              key="reveal"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col items-center justify-center gap-6"
            >
              <div className="text-poker-gold font-pixel text-sm tracking-wider">
                VOTES REVEALED
              </div>

              <motion.div
                className="flex flex-wrap justify-center gap-3"
                initial="hidden"
                animate="visible"
                variants={{
                  visible: { transition: { staggerChildren: 0.15 } },
                }}
              >
                {players.map((p) => {
                  const voteEntry = p.id === playerId ? myVote : votes.get(p.id) ?? null;
                  const isRevealedVote = voteEntry !== null && 'reveal' in voteEntry;
                  const voteValue = isRevealedVote
                    ? (voteEntry as VoteReveal).reveal.value as CardValue
                    : undefined;

                  return (
                    <motion.div
                      key={p.id}
                      variants={{
                        hidden: { opacity: 0, scale: 0.5, y: 20 },
                        visible: { opacity: 1, scale: 1, y: 0 },
                      }}
                      transition={{ type: 'spring', stiffness: 200, damping: 16 }}
                      className="flex flex-col items-center gap-2"
                    >
                      <PlayingCard
                        value={voteValue ?? 0}
                        faceUp={isRevealedVote}
                        small
                        disabled
                      />
                      <span className="text-poker-table-light font-pixel text-[8px]">
                        {p.name}
                      </span>
                    </motion.div>
                  );
                })}
              </motion.div>

              {!myRevealDone && (
                <button
                  onClick={handleRevealVotes}
                  disabled={isRevealing}
                  className="px-8 py-3 rounded-xl font-pixel text-xs tracking-wider bg-poker-gold/20 border border-poker-gold/40 text-poker-gold hover:bg-poker-gold/30 transition-all duration-200"
                >
                  {isRevealing ? 'REVEALING...' : 'SHOW MY VOTE'}
                </button>
              )}

              {myRevealDone && (
                <button
                  onClick={() => onSetPhase('discussion')}
                  className="px-8 py-3 rounded-xl font-pixel text-xs tracking-wider bg-poker-neon/20 border border-poker-neon/40 text-poker-neon hover:bg-poker-neon/30 transition-all duration-200"
                >
                  CONTINUE TO RESULTS
                </button>
              )}
            </motion.div>
          )}

          {(phase === 'discussion' || phase === 'results') && (
            <motion.div
              key="results"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex-1 flex flex-col gap-6"
            >
              <VoteDistribution votes={revealedVotes} />

              <div className="flex justify-center gap-3 mt-4">
                {currentTicketIndex < tickets.length - 1 && (
                  <button
                    onClick={handleNextTicket}
                    className="px-6 py-3 rounded-xl font-pixel text-xs tracking-wider bg-poker-gold/20 border border-poker-gold/40 text-poker-gold hover:bg-poker-gold/30 transition-all duration-200"
                  >
                    NEXT TICKET
                  </button>
                )}
                {currentTicketIndex >= tickets.length - 1 && (
                  <button
                    onClick={() => onSetPhase('lobby')}
                    className="px-6 py-3 rounded-xl font-pixel text-xs tracking-wider bg-poker-neon/20 border border-poker-neon/40 text-poker-neon hover:bg-poker-neon/30 transition-all duration-200"
                  >
                    END SESSION
                  </button>
                )}
                {onOpenExport && (
                  <button
                    onClick={onOpenExport}
                    className="px-6 py-3 rounded-xl font-pixel text-xs tracking-wider bg-poker-table-light/20 border border-poker-table-light/40 text-poker-table-light hover:bg-poker-table-light/30 transition-all duration-200"
                  >
                    EXPORT
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
