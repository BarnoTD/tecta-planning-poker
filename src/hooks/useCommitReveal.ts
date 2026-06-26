import { useCallback } from 'react';
import { Doc, Map as YMap } from 'yjs';
import type { VoteEntry, VoteCommit, VoteReveal } from '@/lib/crdt-schema';

const saltStore = new Map<string, string>();
const valueStore = new Map<string, number | '?' | 'coffee'>();

interface UseCommitRevealReturn {
  commitVote: (playerId: string, value: number | '?' | 'coffee') => Promise<void>;
  revealVote: (playerId: string) => Promise<void>;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function generateSalt(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export default function useCommitReveal(
  doc: Doc | null,
  votesMap: YMap<VoteEntry>,
): UseCommitRevealReturn {
  const commitVote = useCallback(
    async (playerId: string, value: number | '?' | 'coffee'): Promise<void> => {
      if (!doc) return;
      const salt = generateSalt();
      const hashInput = `${value}:${salt}`;
      const encoder = new TextEncoder();
      const data = encoder.encode(hashInput);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const commit = arrayBufferToBase64(hashBuffer);

      saltStore.set(playerId, salt);
      valueStore.set(playerId, value);

      const entry: VoteCommit = { commit };
      doc.transact(() => {
        votesMap.set(playerId, entry as VoteEntry);
      });
      console.log('[Vote] Commit stored for player:', playerId);
    },
    [doc, votesMap],
  );

  const revealVote = useCallback(
    async (playerId: string): Promise<void> => {
      if (!doc) return;
      const existing = votesMap.get(playerId);
      if (!existing || !('commit' in existing)) return;

      const stored = existing as VoteCommit;
      const salt = saltStore.get(playerId);
      const value = valueStore.get(playerId);

      if (!salt || value === undefined) {
        console.warn('[Vote] Cannot reveal - missing salt or value for player:', playerId);
        return;
      }

      const hashInput = `${value}:${salt}`;
      const encoder = new TextEncoder();
      const data = encoder.encode(hashInput);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const computedCommit = arrayBufferToBase64(hashBuffer);

      if (computedCommit !== stored.commit) {
        console.error('[Vote] Commit mismatch during reveal for player:', playerId);
        return;
      }

      const revealEntry: VoteReveal = {
        commit: stored.commit,
        reveal: {
          value,
          salt,
        },
      };

      doc.transact(() => {
        votesMap.set(playerId, revealEntry as VoteEntry);
      });
      console.log('[Vote] Reveal stored for player:', playerId, 'value:', value);
    },
    [doc, votesMap],
  );

  return { commitVote, revealVote };
}
