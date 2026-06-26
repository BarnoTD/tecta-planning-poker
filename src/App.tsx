import { useState, useEffect, useCallback, useRef } from 'react';
import useYjsDoc from '@/hooks/useYjsDoc';
import useGameState from '@/hooks/useGameState';
import CRTEffect from '@/components/CRTEffect';
import Lobby from '@/components/Lobby';
import { generateRoomId, getRoomIdFromUrl, setRoomIdInUrl } from '@/lib/room';

function generatePlayerId(): string {
  const stored = localStorage.getItem('point-balatro-player-id');
  if (stored) return stored;
  const id = crypto.randomUUID();
  localStorage.setItem('point-balatro-player-id', id);
  return id;
}

export default function App(): JSX.Element {
  const [playerName, setPlayerName] = useState(() => localStorage.getItem('point-balatro-player-name') || '');
  const [hasJoined, setHasJoined] = useState(false);
  const playerIdRef = useRef(generatePlayerId());
  const [needsRedirect, setNeedsRedirect] = useState(false);

  useEffect(() => {
    const existing = getRoomIdFromUrl();
    if (!existing) {
      const newId = generateRoomId();
      setRoomIdInUrl(newId);
      setNeedsRedirect(true);
    } else {
      setNeedsRedirect(false);
    }
  }, []);

  const { doc, roomId, isConnected } = useYjsDoc();

  const {
    playersMap,
    addPlayer,
    toggleReady,
    setPhase,
    hostId,
    renderTick,
  } = useGameState(doc);

  useEffect(() => {
    if (hasJoined && playerName.trim()) {
      localStorage.setItem('point-balatro-player-name', playerName.trim());
    }
  }, [hasJoined, playerName]);

  const handleJoin = useCallback(() => {
    if (!playerName.trim()) return;
    setHasJoined(true);
    addPlayer(playerIdRef.current, playerName.trim());
  }, [playerName, addPlayer]);

  const handleToggleReady = useCallback(() => {
    toggleReady(playerIdRef.current);
  }, [toggleReady]);

  const handleStartGame = useCallback(() => {
    setPhase('voting');
  }, [setPhase]);

  const playerList = Array.from(playersMap.values());

  if (needsRedirect) {
    return (
      <div className="min-h-screen bg-poker-crt flex items-center justify-center">
        <CRTEffect />
        <div className="text-center">
          <div className="font-pixel text-poker-gold text-lg mb-4">POINT BALATRO</div>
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
              POINT BALATRO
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
              disabled={!playerName.trim()}
              className={`
                w-full py-3 rounded-xl font-pixel text-xs tracking-wider transition-all duration-200
                ${playerName.trim()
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
    <div className="min-h-screen bg-poker-crt">
      <CRTEffect />
      {!isConnected && (
        <div className="fixed top-0 left-0 right-0 bg-poker-amber/90 text-poker-crt text-center py-2 font-pixel text-xs z-[10000]">
          Reconnecting to room...
        </div>
      )}
      <Lobby
        players={playerList}
        playerId={playerIdRef.current}
        hostId={hostId}
        onToggleReady={handleToggleReady}
        onStartGame={handleStartGame}
        roomId={roomId}
      />
      <span className="hidden">{renderTick}</span>
    </div>
  );
}
