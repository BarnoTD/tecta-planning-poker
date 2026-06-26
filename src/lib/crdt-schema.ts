export interface Player {
  id: string;
  name: string;
  ready: boolean;
  connected: boolean;
}

export interface Ticket {
  id: string;
  title: string;
  description: string;
  labels: string[];
  storyPoints?: number;
}

export interface VoteCommit {
  commit: string;
}

export interface VoteReveal {
  commit: string;
  reveal: {
    value: number | '?' | 'coffee';
    salt: string;
  };
}

export type VoteEntry = VoteCommit | VoteReveal;

export type JokerType = 'time_warp' | 'peek' | 'wild';

export type Phase = 'lobby' | 'voting' | 'commit' | 'reveal' | 'discussion' | 'results';

export interface JokerCard {
  id: string;
  type: JokerType;
  name: string;
  description: string;
  icon: string;
}

export interface GameState {
  phase: Phase;
  currentTicketIndex: number;
  phaseStartTime: number;
  votingDurationMs: number;
  sessionId: string;
  hostId: string;
}

export const FIBONACCI_DECK = [1, 2, 3, 5, 8, 13, 20, 40] as const;

export type StoryPointValue = (typeof FIBONACCI_DECK)[number] | '?' | 'coffee';

export const STORY_POINT_LABELS: Record<string, string> = {
  '1': '1',
  '2': '2',
  '3': '3',
  '5': '5',
  '8': '8',
  '13': '13',
  '20': '20',
  '40': '40',
  '?': '?',
  'coffee': '☕',
};
