import { useEffect, useState, useCallback } from 'react';
import { Map as YMap } from 'yjs';
import useYjsDoc from '@/hooks/useYjsDoc';
import useGameState from '@/hooks/useGameState';
import useCurrentUser from '@/hooks/useCurrentUser';
import useCommitReveal from '@/hooks/useCommitReveal';
import { generateRoomId, getRoomIdFromUrl, setRoomIdInUrl } from '@/lib/room';
import type { CardValue } from '@/lib/cards';
import CRTEffect from '@/components/CRTEffect';
import Lobby from '@/components/Lobby';
import GameView from '@/components/GameView';
import type { Phase, VoteEntry } from '@/lib/crdt-schema';

export default function App(): JSX.Element {
  const [needsRedirect, setNeedsRedirect] = useState(false);
  const { playerId, playerName, setPlayerName, hasJoined, join } = useCurrentUser();
  const { doc, roomId, isConnected } = useYjsDoc();
  const {
    playersMap, state, tickets, votes,
    addPlayer, toggleReady, setPhase,
    getCurrentTicket, currentState, hostId, renderTick,
  } = useGameState(doc);
  const { commitVote, revealVote } = useCommitReveal(doc, votes as YMap<VoteEntry>);

  useEffect(() => {
    const existing = getRoomIdFromUrl();
    if (!existing) {
      const newId = generateRoomId();
      setRoomIdInUrl(newId);
      window.location.reload();
      return;
    }
    setNeedsRedirect(false);
  }, []);

  useEffect(() => {
    if (hasJoined && playerName.trim()) {
      addPlayer(playerId, playerName.trim());
    }
  }, [hasJoined, playerName, playerId, addPlayer]);

  const handleJoin = useCallback(() => {
    join();
  }, [join]);

  const handleToggleReady = useCallback(() => {
    toggleReady(playerId);
  }, [toggleReady, playerId]);

  const handleStartGame = useCallback(() => {
    setPhase('voting');
  }, [setPhase]);

  const handleCommitVote = useCallback(
    async (value: CardValue) => {
      await commitVote(playerId, value);
    },
    [commitVote, playerId],
  );

  const handleReveal = useCallback(async () => {
    await revealVote(playerId);
  }, [revealVote, playerId]);

  const handleSetPhase = useCallback(
    (phase: Phase) => {
      setPhase(phase);
    },
    [setPhase],
  );

  const handleNextTicket = useCallback(() => {
    if (!doc) return;
    doc.transact(() => {
      const current = currentState;
      if (!current) return;
      const nextIndex = current.currentTicketIndex + 1;
      state.set('currentTicketIndex', nextIndex);
      state.set('phase', 'voting');
      state.set('phaseStartTime', Date.now());
    });
  }, [doc, currentState, state]);

  const playerList = Array.from(playersMap.values());
  const currentTicket = getCurrentTicket();
  const myVote = (votes as YMap<VoteEntry>).get(playerId) ?? null;

  const allPlayersVoted = playerList.length > 0 && playerList.every((p) => {
    const v = votes.get(p.id);
    return v !== null && v !== undefined && !('reveal' in v);
  });

  if (needsRedirect) {
    return (
      <div className="min-h-screen bg-poker-crt flex items-center justify-center">
        <CRTEffect />
        <div className="text-center">
          <div className="font-pixel text-poker-gold text-lg mb-4">TECTA</div>
          <div className="text-poker-table-light text-sm font-pixel">Setting up your room...</div>
        </div>
      </div>
    );
  }

  if (!hasJoined) {
    return (
      <div className="min-h-screen bg-poker-crt flex items-center justify-center p-4">
        <CRTEffect />
        <div className="w-full max-w-sm">
          <div className="text-center mb-8">
            <h1 className="font-pixel text-poker-gold text-xl sm:text-2xl mb-2 tracking-wider">
              TECTA
            </h1>
            <p className="text-poker-table-light text-xs font-pixel">
              Planning Poker, But Fun
            </p>
          </div>

          <div className="bg-poker-table/30 border border-poker-table-light/30 rounded-xl p-6">
            <div className="mb-4">
              <label
                htmlFor="playerName"
                className="block text-poker-table-light font-pixel text-xs mb-2"
              >
                ENTER YOUR NAME
              </label>
              <input
                id="playerName"
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && playerName.trim()) {
                    handleJoin();
                  }
                }}
                placeholder="Your name..."
                maxLength={20}
                className="w-full bg-poker-crt border border-poker-table-light/50 rounded-lg px-4 py-3 text-white font-sans placeholder:text-poker-table-light/40 focus:outline-none focus:border-poker-gold transition-colors"
                autoFocus
              />
            </div>

            <div className="text-xs text-poker-table-light/60 font-pixel mb-4 text-center">
              Room: <span className="text-poker-gold tracking-widest">{roomId}</span>
            </div>

            {!isConnected && (
              <div className="text-poker-amber font-pixel text-xs mb-4 text-center">
                Connecting to room...
              </div>
            )}

            <button
              onClick={handleJoin}
              disabled={!playerName.trim() || !isConnected}
              className={`
                w-full py-3 rounded-xl font-pixel text-xs tracking-wider transition-all duration-200
                ${playerName.trim() && isConnected
                  ? 'bg-poker-gold/20 border border-poker-gold/40 text-poker-gold hover:bg-poker-gold/30'
                  : 'bg-poker-table-light/10 border border-poker-table-light/20 text-poker-table-light/40 cursor-not-allowed'
                }
              `}
            >
              JOIN ROOM
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentPhase = currentState?.phase ?? 'lobby';

  if (currentPhase === 'lobby') {
    return (
      <div className="min-h-screen bg-poker-crt">
        <CRTEffect />
        {!isConnected && (
          <div className="fixed top-0 left-0 right-0 bg-poker-amber/90 text-poker-crt text-center py-2 font-pixel text-xs z-[10000]">
            Reconnecting to room...
          </div>
        )}
        <Lobby
          players={playerList}
          playerId={playerId}
          hostId={hostId}
          onToggleReady={handleToggleReady}
          onStartGame={handleStartGame}
          roomId={roomId}
        />
        <span className="hidden">{renderTick}</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-poker-crt">
      <CRTEffect />
      {!isConnected && (
        <div className="fixed top-0 left-0 right-0 bg-poker-amber/90 text-poker-crt text-center py-2 font-pixel text-xs z-[10000]">
          Reconnecting to room...
        </div>
      )}
      <GameView
        phase={currentPhase}
        players={playerList}
        tickets={tickets.toArray()}
        votes={votes as YMap<VoteEntry>}
        playerId={playerId}
        hostId={hostId}
        currentTicket={currentTicket}
        currentTicketIndex={currentState?.currentTicketIndex ?? 0}
        phaseStartTime={currentState?.phaseStartTime ?? Date.now()}
        votingDurationMs={currentState?.votingDurationMs ?? 60000}
        onCommitVote={handleCommitVote}
        onReveal={handleReveal}
        onSetPhase={handleSetPhase}
        onNextTicket={handleNextTicket}
        myVote={myVote}
        allPlayersVoted={allPlayersVoted}
      />
      <span className="hidden">{renderTick}</span>
    </div>
  );
}
