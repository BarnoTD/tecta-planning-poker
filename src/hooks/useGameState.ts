import { useEffect, useState, useCallback, useRef } from 'react';
import { Doc, Array as YArray, Map as YMap } from 'yjs';
import type { Player, Phase, GameState, Ticket, VoteEntry, JokerCard } from '@/lib/crdt-schema';

interface UseGameStateReturn {
  playersMap: YMap<Player>;
  state: YMap<unknown>;
  tickets: YArray<Ticket>;
  votes: YMap<VoteEntry>;
  jokers: YArray<JokerCard>;
  addPlayer: (id: string, name: string) => void;
  setPhase: (phase: Phase) => void;
  getCurrentTicket: () => Ticket | null;
  getMyVote: (playerId: string) => VoteEntry | null;
  isHost: (playerId: string) => boolean;
  toggleReady: (playerId: string) => void;
  removePlayer: (playerId: string) => void;
  transferHost: (newHostId: string) => void;
  currentState: GameState | null;
  hostId: string;
  renderTick: number;
}

function readGameState(stateMap: YMap<unknown>): GameState {
  const raw = stateMap.toJSON() as Record<string, unknown>;
  return {
    phase: (raw.phase as Phase) || 'lobby',
    currentTicketIndex: (raw.currentTicketIndex as number) || 0,
    phaseStartTime: (raw.phaseStartTime as number) || Date.now(),
    votingDurationMs: (raw.votingDurationMs as number) || 60000,
    sessionId: (raw.sessionId as string) || crypto.randomUUID(),
    hostId: (raw.hostId as string) || '',
  };
}

export default function useGameState(doc: Doc | null): UseGameStateReturn {
  const [renderTick, setRenderTick] = useState(0);
  const [currentState, setCurrentState] = useState<GameState | null>(null);

  const playersRef = useRef<YMap<Player>>(new YMap<Player>());
  const stateRef = useRef<YMap<unknown>>(new YMap<unknown>());
  const ticketsRef = useRef<YArray<Ticket>>(new YArray<Ticket>());
  const votesRef = useRef<YMap<VoteEntry>>(new YMap<VoteEntry>());
  const jokersRef = useRef<YArray<JokerCard>>(new YArray<JokerCard>());

  useEffect(() => {
    if (!doc) return;

    playersRef.current = doc.getMap<Player>('players');
    stateRef.current = doc.getMap<unknown>('state');
    ticketsRef.current = doc.getArray<Ticket>('tickets');
    votesRef.current = doc.getMap<VoteEntry>('votes');
    jokersRef.current = doc.getArray<JokerCard>('jokers');

    setCurrentState(readGameState(stateRef.current));

    const handleChange = (): void => {
      setRenderTick((t) => t + 1);
      setCurrentState(readGameState(stateRef.current));
    };

    playersRef.current.observe(handleChange);
    stateRef.current.observe(handleChange);
    ticketsRef.current.observe(handleChange);
    votesRef.current.observe(handleChange);
    jokersRef.current.observe(handleChange);

    return () => {
      playersRef.current.unobserve(handleChange);
      stateRef.current.unobserve(handleChange);
      ticketsRef.current.unobserve(handleChange);
      votesRef.current.unobserve(handleChange);
      jokersRef.current.unobserve(handleChange);
    };
  }, [doc]);

  const addPlayer = useCallback(
    (id: string, name: string): void => {
      if (!doc) return;
      doc.transact(() => {
        if (playersRef.current.get(id)) return;
        const player: Player = { id, name, ready: false, connected: true };
        playersRef.current.set(id, player);
        if (!stateRef.current.get('hostId')) {
          stateRef.current.set('hostId', id);
          console.log('[Game] Host claimed:', name);
        }
        console.log('[Game] Player joined:', name);
      });
    },
    [doc],
  );

  const removePlayer = useCallback(
    (playerId: string): void => {
      if (!doc) return;
      doc.transact(() => {
        playersRef.current.delete(playerId);
      });
    },
    [doc],
  );

  const transferHost = useCallback(
    (newHostId: string): void => {
      if (!doc) return;
      doc.transact(() => {
        stateRef.current.set('hostId', newHostId);
      });
    },
    [doc],
  );

  const toggleReady = useCallback(
    (playerId: string): void => {
      if (!doc) return;
      doc.transact(() => {
        const player = playersRef.current.get(playerId);
        if (!player) return;
        const updated: Player = { ...player, ready: !player.ready };
        playersRef.current.set(playerId, updated);
        console.log('[Game] Player', player.name, 'ready:', updated.ready);
      });
    },
    [doc],
  );

  const setPhase = useCallback(
    (phase: Phase): void => {
      if (!doc) return;
      doc.transact(() => {
        const current = readGameState(stateRef.current);
        const updated: GameState = {
          ...current,
          phase,
          phaseStartTime: Date.now(),
        };
        stateRef.current.set('phase', updated.phase);
        stateRef.current.set('currentTicketIndex', updated.currentTicketIndex);
        stateRef.current.set('phaseStartTime', updated.phaseStartTime);
        stateRef.current.set('votingDurationMs', updated.votingDurationMs);
        stateRef.current.set('sessionId', updated.sessionId);
        stateRef.current.set('hostId', updated.hostId);
        console.log('[Game] Phase transition:', phase);
      });
    },
    [doc],
  );

  const getCurrentTicket = useCallback((): Ticket | null => {
    const state = currentState;
    if (!state) return null;
    const tickets = ticketsRef.current.toArray();
    return tickets[state.currentTicketIndex] || null;
  }, [currentState]);

  const getMyVote = useCallback(
    (playerId: string): VoteEntry | null => {
      return votesRef.current.get(playerId) || null;
    },
    [],
  );

  const isHost = useCallback(
    (playerId: string): boolean => {
      return stateRef.current.get('hostId') === playerId;
    },
    [],
  );

  if (!doc) {
    return {
      playersMap: new YMap<Player>(),
      state: new YMap<unknown>(),
      tickets: new YArray<Ticket>(),
      votes: new YMap<VoteEntry>(),
      jokers: new YArray<JokerCard>(),
      addPlayer: () => {},
      setPhase: () => {},
      getCurrentTicket: () => null,
      getMyVote: () => null,
      isHost: () => false,
      toggleReady: () => {},
      removePlayer: () => {},
      transferHost: () => {},
      currentState: null,
      hostId: '',
      renderTick: 0,
    };
  }

  return {
    playersMap: playersRef.current,
    state: stateRef.current,
    tickets: ticketsRef.current,
    votes: votesRef.current,
    jokers: jokersRef.current,
    addPlayer,
    setPhase,
    getCurrentTicket,
    getMyVote,
    isHost,
    toggleReady,
    removePlayer,
    transferHost,
    currentState,
    hostId: currentState?.hostId || '',
    renderTick,
  };
}
