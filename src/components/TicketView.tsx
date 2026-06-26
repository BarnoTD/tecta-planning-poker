import type { Ticket } from '@/lib/crdt-schema';

interface TicketViewProps {
  ticket: Ticket | null;
}

export default function TicketView({ ticket }: TicketViewProps): JSX.Element {
  if (!ticket) {
    return (
      <div className="bg-poker-table/20 border border-poker-table-light/20 rounded-xl p-4">
        <div className="text-poker-table-light/50 font-pixel text-xs text-center">
          No ticket selected
        </div>
      </div>
    );
  }

  return (
    <div className="bg-poker-table/20 border border-poker-table-light/20 rounded-xl p-4">
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-poker-table-light/50 font-pixel text-[10px]">
              #{ticket.id}
            </span>
            {ticket.labels.length > 0 && (
              <div className="flex gap-1">
                {ticket.labels.map((label) => (
                  <span
                    key={label}
                    className="px-1.5 py-0.5 rounded bg-poker-gold/10 border border-poker-gold/20 text-poker-gold text-[8px] font-pixel"
                  >
                    {label}
                  </span>
                ))}
              </div>
            )}
          </div>
          <h3 className="font-semibold text-white text-sm sm:text-base leading-tight">
            {ticket.title}
          </h3>
          {ticket.description && (
            <p className="text-poker-table-light text-xs mt-1 line-clamp-2">
              {ticket.description}
            </p>
          )}
        </div>
        {ticket.storyPoints !== undefined && (
          <div className="flex-shrink-0 bg-poker-gold/10 border border-poker-gold/20 rounded-lg px-3 py-1.5 text-center">
            <div className="text-poker-gold font-pixel text-xs">{ticket.storyPoints}</div>
            <div className="text-poker-gold/50 text-[8px] font-pixel">PTS</div>
          </div>
        )}
      </div>
    </div>
  );
}
