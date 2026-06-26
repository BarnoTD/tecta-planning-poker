import { useState, useRef, useCallback } from 'react';

interface UseCurrentUserReturn {
  playerId: string;
  playerName: string;
  setPlayerName: (name: string) => void;
  hasJoined: boolean;
  join: () => void;
}

function generatePlayerId(): string {
  const stored = localStorage.getItem('tecta-player-id');
  if (stored) return stored;
  const id = crypto.randomUUID();
  localStorage.setItem('tecta-player-id', id);
  return id;
}

export default function useCurrentUser(): UseCurrentUserReturn {
  const [playerName, setPlayerName] = useState(() => localStorage.getItem('tecta-player-name') || '');
  const [hasJoined, setHasJoined] = useState(false);
  const playerIdRef = useRef(generatePlayerId());

  const join = useCallback(() => {
    if (!playerName.trim()) return;
    setHasJoined(true);
    localStorage.setItem('tecta-player-name', playerName.trim());
  }, [playerName]);

  return {
    playerId: playerIdRef.current,
    playerName,
    setPlayerName,
    hasJoined,
    join,
  };
}
