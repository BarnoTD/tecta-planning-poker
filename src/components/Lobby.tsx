import { useState, useCallback } from 'react';
import type { Player } from '@/lib/crdt-schema';
import { getRoomUrl } from '@/lib/room';

interface LobbyProps {
  players: Player[];
  playerId: string;
  hostId: string;
  onToggleReady: () => void;
  onStartGame: () => void;
  roomId: string;
}

interface LobbyPlayerCardProps {
  player: Player;
  isCurrentPlayer: boolean;
}

function LobbyPlayerCard({ player, isCurrentPlayer, hostId }: LobbyPlayerCardProps & { hostId: string }): JSX.Element {
  const isHostPlayer = player.id === hostId && hostId !== '';
  return (
    <div
      className={`
        flex items-center gap-3 px-4 py-3 rounded-lg border
        ${isCurrentPlayer
          ? 'border-poker-gold bg-poker-gold/10'
          : 'border-poker-table-light/50 bg-poker-table/50'
        }
        transition-colors duration-200
      `}
    >
      <div className="w-10 h-10 rounded-full bg-poker-card-back flex items-center justify-center text-poker-gold font-pixel text-sm">
        {player.name.charAt(0).toUpperCase()}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-sm truncate">
            {player.name}
            {isCurrentPlayer && (
              <span className="text-poker-gold ml-1 text-xs">(you)</span>
            )}
          </span>
          {isHostPlayer && (
            <span className="text-poker-gold text-xs" title="Host">
              👑
            </span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2">
        {player.ready ? (
          <span className="text-poker-neon text-xs font-semibold px-2 py-0.5 rounded-full bg-poker-neon/10 border border-poker-neon/30">
            READY
          </span>
        ) : (
          <span className="text-poker-amber/60 text-xs px-2 py-0.5 rounded-full border border-poker-amber/20">
            waiting...
          </span>
        )}
        {!player.connected && (
          <span className="text-poker-red text-xs">DISCONNECTED</span>
        )}
      </div>
    </div>
  );
}

export default function Lobby({
  players,
  playerId,
  hostId,
  onToggleReady,
  onStartGame,
  roomId,
}: LobbyProps): JSX.Element {
  const [copied, setCopied] = useState(false);
  const roomUrl = getRoomUrl(roomId);

  const handleCopyLink = useCallback(() => {
    navigator.clipboard.writeText(roomUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [roomUrl]);

  const allReady = players.length >= 2 && players.every((p) => p.ready);
  const currentPlayer = players.find((p) => p.id === playerId);

  return (
    <div className="min-h-screen bg-poker-crt flex flex-col items-center p-4 sm:p-8">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <h1 className="font-pixel text-poker-gold text-lg sm:text-xl md:text-2xl tracking-wider mb-2">
            POINT BALATRO
          </h1>
          <p className="text-poker-table-light text-xs font-pixel">
            Planning Poker, But Fun
          </p>
        </div>

        <div className="bg-poker-table/30 border border-poker-table-light/30 rounded-xl p-4 mb-6">
          <div className="text-xs text-poker-table-light font-pixel mb-2">ROOM CODE</div>
          <div className="flex items-center gap-2">
            <code className="flex-1 bg-poker-crt/80 rounded-lg px-3 py-2 text-poker-gold font-pixel text-sm tracking-widest select-all">
              {roomId}
            </code>
            <button
              onClick={handleCopyLink}
              className="px-3 py-2 bg-poker-gold/20 border border-poker-gold/40 rounded-lg text-poker-gold text-xs font-pixel hover:bg-poker-gold/30 transition-colors whitespace-nowrap"
            >
              {copied ? 'COPIED!' : 'COPY LINK'}
            </button>
          </div>
        </div>

        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-pixel text-xs text-poker-table-light">
              PLAYERS ({players.length})
            </h2>
          </div>
          <div className="space-y-2">
            {players.map((player) => (
              <LobbyPlayerCard
                key={player.id}
                player={player}
                isCurrentPlayer={player.id === playerId}
                hostId={hostId}
              />
            ))}
            {players.length === 0 && (
              <div className="text-center py-8 text-poker-table-light/50 font-pixel text-xs">
                Waiting for players...
              </div>
            )}
          </div>
        </div>

        <div className="space-y-3">
          <button
            onClick={onToggleReady}
            className={`
              w-full py-3 px-6 rounded-xl font-pixel text-xs tracking-wider transition-all duration-200
              ${currentPlayer?.ready
                ? 'bg-poker-neon/20 border border-poker-neon/40 text-poker-neon hover:bg-poker-neon/30'
                : 'bg-poker-table-light/20 border border-poker-table-light/40 text-poker-table-light hover:bg-poker-table-light/30'
              }
            `}
          >
            {currentPlayer?.ready ? '✓ READY' : 'CLICK TO READY'}
          </button>

          {playerId === hostId && (
            <button
              onClick={onStartGame}
              disabled={!allReady}
              className={`
                w-full py-3 px-6 rounded-xl font-pixel text-xs tracking-wider transition-all duration-200
                ${allReady
                  ? 'bg-poker-gold/20 border border-poker-gold/40 text-poker-gold hover:bg-poker-gold/30 cursor-pointer'
                  : 'bg-poker-table-light/10 border border-poker-table-light/20 text-poker-table-light/40 cursor-not-allowed'
                }
              `}
            >
              START GAME {!allReady && `(${players.length >= 2 ? 'waiting for all ready' : 'need 2+ players'})`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
