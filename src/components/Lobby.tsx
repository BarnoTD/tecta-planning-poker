import { useState, useCallback } from 'react';
import type { Player, Ticket } from '@/lib/crdt-schema';
import { getRoomUrl } from '@/lib/room';
import ImportView from '@/components/ImportView';

interface LobbyProps {
  players: Player[];
  playerId: string;
  hostId: string;
  onToggleReady: () => void;
  onStartGame: () => void;
  roomId: string;
  ticketCount?: number;
  onImportTickets?: (tickets: Ticket[]) => void;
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
          <span className="text-poker-neon text-xs font-semibold px-2 py-0.5 rounded-full bg-poker-neon/10 border border-poker-neon/30 glow-pulse">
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
  ticketCount = 0,
  onImportTickets,
}: LobbyProps): JSX.Element {
  const [copied, setCopied] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const roomUrl = getRoomUrl(roomId);

  const handleCopyLink = useCallback(() => {
    navigator.clipboard.writeText(roomUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [roomUrl]);

  const canStart = players.length >= 2 && players.every((p) => p.ready) && ticketCount > 0;
  const noTickets = ticketCount === 0;
  const currentPlayer = players.find((p) => p.id === playerId);

  return (
    <>
    <div className="min-h-screen bg-poker-crt flex flex-col items-center p-4 sm:p-8">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <h1 className="font-pixel text-poker-gold text-lg sm:text-xl md:text-2xl tracking-wider mb-2">
            TECTA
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

        <div className="bg-poker-table/20 border border-poker-table-light/20 rounded-xl p-3 mb-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="font-pixel text-poker-table-light text-[10px]">TICKETS</span>
              <span className="ml-2 font-pixel text-white text-sm">{ticketCount}</span>
            </div>
            {playerId === hostId && onImportTickets && (
              <button
                onClick={() => setShowImport(true)}
                className="px-3 py-1.5 rounded-lg border border-poker-table-light/30 text-poker-table-light text-[10px] font-pixel hover:bg-poker-table-light/10 transition-colors"
              >
                + IMPORT
              </button>
            )}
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
              disabled={!canStart}
              className={`
                w-full py-3 px-6 rounded-xl font-pixel text-xs tracking-wider transition-all duration-200
                ${canStart
                  ? 'bg-poker-gold/20 border border-poker-gold/40 text-poker-gold hover:bg-poker-gold/30 cursor-pointer'
                  : 'bg-poker-table-light/10 border border-poker-table-light/20 text-poker-table-light/40 cursor-not-allowed'
                }
              `}
            >
              START GAME{!canStart && (
                noTickets ? ' (import tickets first)' : players.length < 2 ? ' (need 2+ players)' : ' (waiting for all ready)'
              )}
            </button>
          )}
        </div>
      </div>
    </div>
      {showImport && onImportTickets && (
        <ImportView
          onImport={onImportTickets}
          onClose={() => setShowImport(false)}
        />
      )}
    </>
  );
}
