import type { CardValue } from '@/lib/cards';
import { CARD_LABELS } from '@/lib/cards';

interface RevealedVote {
  playerId: string;
  playerName: string;
  value: CardValue;
}

interface VoteDistributionProps {
  votes: RevealedVote[];
}

export default function VoteDistribution({ votes }: VoteDistributionProps): JSX.Element {
  const distribution = new Map<string, { value: CardValue; count: number; voters: string[] }>();

  for (const v of votes) {
    const key = String(v.value);
    const existing = distribution.get(key);
    if (existing) {
      existing.count++;
      existing.voters.push(v.playerName);
    } else {
      distribution.set(key, { value: v.value, count: 1, voters: [v.playerName] });
    }
  }

  const sorted = Array.from(distribution.entries()).sort((a, b) => {
    const va = typeof a[1].value === 'number' ? (a[1].value as number) : a[1].value === '?' ? 999 : 1000;
    const vb = typeof b[1].value === 'number' ? (b[1].value as number) : b[1].value === '?' ? 999 : 1000;
    return va - vb;
  });

  const maxCount = Math.max(...sorted.map(([, d]) => d.count), 1);

  return (
    <div className="bg-poker-table/20 border border-poker-table-light/20 rounded-xl p-4 sm:p-6">
      <div className="font-pixel text-poker-gold text-xs tracking-wider mb-4">
        VOTE DISTRIBUTION
      </div>

      {sorted.length === 0 && (
        <div className="text-poker-table-light/50 font-pixel text-xs text-center py-8">
          No votes revealed yet
        </div>
      )}

      <div className="space-y-3">
        {sorted.map(([key, data]) => (
          <div key={key} className="space-y-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-pixel text-white text-sm w-8 text-right">
                  {CARD_LABELS[key] ?? key}
                </span>
                <span className="text-poker-table-light text-xs font-pixel">
                  {data.count} vote{data.count !== 1 ? 's' : ''}
                </span>
              </div>
              <span className="text-poker-table-light/60 text-[10px] font-pixel">
                {data.voters.join(', ')}
              </span>
            </div>
            <div className="w-full h-4 bg-poker-crt rounded-full overflow-hidden border border-poker-table-light/20">
              <div
                className="h-full bg-gradient-to-r from-poker-gold/60 to-poker-gold rounded-full transition-all duration-500"
                style={{ width: `${(data.count / maxCount) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {votes.length > 0 && (
        <div className="mt-4 pt-4 border-t border-poker-table-light/20">
          <div className="font-pixel text-poker-table-light text-[10px] mb-1">
            CONSENSUS: {sorted.length === 1
              ? `${CARD_LABELS[sorted[0][0]]} (unanimous)`
              : 'Discuss to reach consensus'}
          </div>
        </div>
      )}
    </div>
  );
}
