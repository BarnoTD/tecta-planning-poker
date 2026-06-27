import { lazy, Suspense, useEffect, useState, useCallback } from 'react';
import { Map as YMap } from 'yjs';
import useYjsDoc from '@/hooks/useYjsDoc';
import useGameState from '@/hooks/useGameState';
import useCurrentUser from '@/hooks/useCurrentUser';
import useCommitReveal from '@/hooks/useCommitReveal';
import confetti from 'canvas-confetti';
import useSynthAudio from '@/hooks/useSynthAudio';
import useAmbientMusic from '@/hooks/useAmbientMusic';
import useScreenShake from '@/hooks/useScreenShake';
import { generateRoomId, getRoomIdFromUrl, setRoomIdInUrl } from '@/lib/room';
import type { CardValue } from '@/lib/cards';
import CRTEffect from '@/components/CRTEffect';
import AnimatedBackground from '@/components/AnimatedBackground';
import ErrorBoundary from '@/components/ErrorBoundary';
import Lobby from '@/components/Lobby';
const GameView = lazy(() => import('@/components/GameView'));
const TicketList = lazy(() => import('@/components/TicketList'));
const SettingsPanel = lazy(() => import('@/components/SettingsPanel'));
const ExportView = lazy(() => import('@/components/ExportView'));
import type { Phase, VoteEntry, VoteReveal, Ticket } from '@/lib/crdt-schema';

type DeckPreset = 'fibonacci' | 'tshirt' | 'custom';

export default function App(): JSX.Element {
  const [needsRedirect, setNeedsRedirect] = useState(false);
  const { playerId, playerName, setPlayerName, hasJoined, join } = useCurrentUser();
  const { doc, roomId, isConnected } = useYjsDoc();
  const {
    playersMap, state, tickets, votes,
    addPlayer, toggleReady, setPhase,
    getCurrentTicket, currentState, hostId, renderTick,
    transferHost,
  } = useGameState(doc);
  const { commitVote, revealVote } = useCommitReveal(doc, votes as YMap<VoteEntry>);
  const { play: playSynth, setVolume: setSynthVolume, setMuted: setSynthMuted } = useSynthAudio();
  const [masterVolume, setMasterVolumeState] = useState(0.5);
  const [isMuted, setIsMuted] = useState(false);
  const setMasterVolume = useCallback((v: number) => {
    setMasterVolumeState(v);
    setSynthVolume(v);
  }, [setSynthVolume]);
  const toggleMute = useCallback(() => {
    setIsMuted((m) => {
      setSynthMuted(!m);
      return !m;
    });
  }, [setSynthMuted]);
  const { shake, register: registerShake } = useScreenShake();

  const [showTicketList, setShowTicketList] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [deckPreset, setDeckPreset] = useState<DeckPreset>('fibonacci');
  const [connectionTimedOut, setConnectionTimedOut] = useState(false);

  useEffect(() => {
    if (!hasJoined) return;
    if (isConnected) { setConnectionTimedOut(false); return; }
    const timer = setTimeout(() => setConnectionTimedOut(true), 10000);
    return () => clearTimeout(timer);
  }, [hasJoined, isConnected]);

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

  // Host transfer: if current host leaves, assign next connected player
  useEffect(() => {
    if (!doc || !currentState?.hostId) return;
    const players = Array.from(playersMap.values());
    const hostExists = players.some((p) => p.id === currentState.hostId);
    if (!hostExists && players.length > 0) {
      const nextHost = players.find((p) => p.connected) || players[0];
      transferHost(nextHost.id);
    }
  }, [doc, playersMap, currentState?.hostId, transferHost, renderTick]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowTicketList(false);
        setShowSettings(false);
        setShowExport(false);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const handleJoin = useCallback(() => { join(); }, [join]);

  const handleToggleReady = useCallback(() => { toggleReady(playerId); }, [toggleReady, playerId]);

  const handleStartGame = useCallback(() => { setPhase('voting'); }, [setPhase]);

  const handleCommitVote = useCallback(
    async (value: CardValue) => {
      await commitVote(playerId, value);
      playSynth('cardLock');
      shake({ intensity: 3, duration: 200 });
    },
    [commitVote, playerId, shake, playSynth],
  );

  const handleReveal = useCallback(async () => {
    await revealVote(playerId);
    playSynth('reveal');
    shake({ intensity: 6, duration: 400 });
  }, [revealVote, playerId, shake, playSynth]);

  const handleSetPhase = useCallback((phase: Phase) => {
    setPhase(phase);
    playSynth('phaseTransition');
  }, [setPhase, playSynth]);

  const handleNextTicket = useCallback(() => {
    if (!doc) return;
    doc.transact(() => {
      const current = currentState;
      if (!current) return;
      state.set('currentTicketIndex', current.currentTicketIndex + 1);
      state.set('phase', 'voting');
      state.set('phaseStartTime', Date.now());
    });
  }, [doc, currentState, state]);

  // --- Ticket management callbacks ---

  const handleImportTickets = useCallback((imported: Ticket[]) => {
    if (!doc) return;
    doc.transact(() => {
      imported.forEach((t) => tickets.push([t]));
    });
  }, [doc, tickets]);

  const handleAddTicket = useCallback((title: string, description: string) => {
    if (!doc) return;
    const ticket: Ticket = {
      id: `TICKET-${Date.now()}`,
      title,
      description,
      labels: [],
    };
    doc.transact(() => { tickets.push([ticket]); });
  }, [doc, tickets]);

  const handleDeleteTicket = useCallback((index: number) => {
    if (!doc) return;
    doc.transact(() => { tickets.delete(index); });
  }, [doc, tickets]);

  const handleReorderTickets = useCallback((fromIndex: number, toIndex: number) => {
    if (!doc) return;
    doc.transact(() => {
      const arr = tickets.toArray();
      const [moved] = arr.splice(fromIndex, 1);
      arr.splice(toIndex, 0, moved);
      tickets.delete(0, tickets.length);
      arr.forEach((t) => tickets.push([t]));
    });
  }, [doc, tickets]);

  const handleClearAll = useCallback(() => {
    if (!doc) return;
    doc.transact(() => {
      tickets.delete(0, tickets.length);
      state.set('currentTicketIndex', 0);
      state.set('phase', 'lobby');
    });
  }, [doc, tickets, state]);

  const handleJumpToTicket = useCallback((index: number) => {
    if (!doc) return;
    doc.transact(() => {
      state.set('currentTicketIndex', index);
      state.set('phase', 'voting');
      state.set('phaseStartTime', Date.now());
    });
  }, [doc, state]);

  // --- Settings callbacks ---

  const handleChangeDuration = useCallback((ms: number) => {
    if (!doc) return;
    doc.transact(() => { state.set('votingDurationMs', ms); });
  }, [doc, state]);

  const handleChangeDeck = useCallback((preset: DeckPreset) => {
    setDeckPreset(preset);
  }, []);

  const handleResetSession = useCallback(() => {
    if (!doc) return;
    doc.transact(() => {
      tickets.delete(0, tickets.length);
      playersMap.forEach((_, key) => { playersMap.delete(key); });
      state.set('phase', 'lobby');
      state.set('currentTicketIndex', 0);
      state.set('phaseStartTime', Date.now());
      state.set('hostId', playerId);
    });
  }, [doc, tickets, playersMap, state, playerId]);

  // --- Derived state ---

  const playerList = Array.from(playersMap.values());
  const currentTicket = getCurrentTicket();
  const myVote = (votes as YMap<VoteEntry>).get(playerId) ?? null;
  const ticketArray: Ticket[] = tickets.toArray();

  const allPlayersVoted = playerList.length > 0 && playerList.every((p) => {
    const v = votes.get(p.id);
    return v !== null && v !== undefined && !('reveal' in v);
  });

  const currentPhase = currentState?.phase ?? 'lobby';
  useAmbientMusic({ phase: currentPhase, isMuted, volume: masterVolume });

  // Consensus detection and confetti
  useEffect(() => {
    if (currentPhase === 'discussion') {
      const allVotes = playerList.map((p) => {
        const v = votes.get(p.id);
        if (v && 'reveal' in v) return (v as VoteReveal).reveal.value;
        return null;
      }).filter((v) => v !== null);
      if (allVotes.length === playerList.length && allVotes.every((v) => v === allVotes[0])) {
        playSynth('consensus');
        confetti({
          particleCount: 150,
          spread: 100,
          origin: { y: 0.6 },
          colors: ['#fbbf24', '#38bdf8', '#a78bfa', '#4ade80'],
        });
      }
    }
  }, [currentPhase, playerList, votes, playSynth]);

  // --- Render ---

  if (needsRedirect) {
    return (
      <div className="min-h-screen bg-poker-crt flex items-center justify-center">
        <CRTEffect />
        <div className="text-center">
          <div className="font-pixel text-poker-gold text-lg mb-4">TECTA</div>
          <div className="text-poker-table-light text-sm font-pixel mb-4">Setting up your room...</div>
          <div className="flex gap-1 justify-center">
            {[0, 1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="w-4 h-6 rounded border border-poker-gold/30 bg-gradient-to-b from-poker-card-back/40 to-blue-950/40"
                style={{
                  animation: `shuffle-card 0.6s ease-in-out ${i * 0.1}s infinite alternate`,
                }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (hasJoined && connectionTimedOut) {
    return (
      <div className="min-h-screen bg-poker-crt flex items-center justify-center p-4">
        <CRTEffect />
        <div className="text-center">
          <div className="font-pixel text-poker-gold text-lg mb-4">TECTA</div>
          <div className="text-poker-table-light font-pixel text-sm mb-6">
            Room not found.
          </div>
          <button
            onClick={() => { setConnectionTimedOut(false); window.location.reload(); }}
            className="px-6 py-3 rounded-xl font-pixel text-xs tracking-wider bg-poker-gold/20 border border-poker-gold/40 text-poker-gold hover:bg-poker-gold/30 transition-all duration-200"
          >
            CREATE NEW ROOM
          </button>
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
              <label htmlFor="playerName" className="block text-poker-table-light font-pixel text-xs mb-2">
                ENTER YOUR NAME
              </label>
              <input
                id="playerName"
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && playerName.trim()) handleJoin(); }}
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

  return (
    <div ref={registerShake} className="min-h-screen bg-poker-crt">
      <AnimatedBackground />
      <CRTEffect />
      {!isConnected && (
        <div className="fixed top-0 left-0 right-0 bg-poker-amber/90 text-poker-crt text-center py-2 font-pixel text-xs z-[10000]">
          Reconnecting to room...
        </div>
      )}

      {/* Overlay backdrop for side panels */}
      {(showTicketList || showSettings) && (
        <div className="fixed inset-0 z-30 bg-black/30" onClick={() => { setShowTicketList(false); setShowSettings(false); }} />
      )}

      {/* Main content */}
      <ErrorBoundary>
        {currentPhase === 'lobby' && (
          <Lobby
            players={playerList}
            playerId={playerId}
            hostId={hostId}
            onToggleReady={handleToggleReady}
            onStartGame={handleStartGame}
            roomId={roomId}
            ticketCount={ticketArray.length}
            onImportTickets={handleImportTickets}
          />
        )}

        {currentPhase !== 'lobby' && (
          <ErrorBoundary>
            <Suspense fallback={<div className="min-h-screen bg-poker-crt flex items-center justify-center"><div className="text-poker-table-light font-pixel text-xs">Loading...</div></div>}>
              <GameView
                phase={currentPhase}
                players={playerList}
                tickets={ticketArray}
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
                onOpenExport={() => setShowExport(true)}
                onOpenTicketList={() => setShowTicketList(true)}
                onOpenSettings={() => setShowSettings(true)}
                onCardSelect={() => playSynth('cardSelect')}
                onTimerTick={() => playSynth('timerTick')}
              />
            </Suspense>
          </ErrorBoundary>
        )}
      </ErrorBoundary>

      {/* Side panels */}
      {showTicketList && (
        <Suspense fallback={null}>
          <TicketList
            tickets={ticketArray}
            currentTicketIndex={currentState?.currentTicketIndex ?? 0}
            onAddTicket={handleAddTicket}
            onDeleteTicket={handleDeleteTicket}
            onReorder={handleReorderTickets}
            onClearAll={handleClearAll}
            onImport={handleImportTickets}
            onJumpToTicket={handleJumpToTicket}
            isOpen={showTicketList}
            onToggle={() => setShowTicketList(!showTicketList)}
          />
        </Suspense>
      )}

      {showSettings && (
        <Suspense fallback={null}>
          <SettingsPanel
            votingDurationMs={currentState?.votingDurationMs ?? 60000}
            deckPreset={deckPreset}
            isMuted={isMuted}
            masterVolume={masterVolume}
            onChangeDuration={handleChangeDuration}
            onChangeDeck={handleChangeDeck}
            onToggleMute={toggleMute}
            onChangeVolume={setMasterVolume}
            onResetSession={handleResetSession}
            isOpen={showSettings}
            onClose={() => setShowSettings(false)}
          />
        </Suspense>
      )}

      {showExport && (
        <Suspense fallback={null}>
          <ExportView
            tickets={ticketArray}
            onClose={() => setShowExport(false)}
          />
        </Suspense>
      )}

      <span className="hidden">{renderTick}</span>
    </div>
  );
}
