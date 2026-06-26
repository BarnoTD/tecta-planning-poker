export type CardValue = number | '?' | 'coffee';

export const FULL_DECK: CardValue[] = [0, 0.5, 1, 2, 3, 5, 8, 13, 20, 40, 100, '?', 'coffee'];

export const CARD_LABELS: Record<string, string> = {
  '0': '0',
  '0.5': '½',
  '1': '1',
  '2': '2',
  '3': '3',
  '5': '5',
  '8': '8',
  '13': '13',
  '20': '20',
  '40': '40',
  '100': '100',
  '?': '?',
  'coffee': '☕',
};

export const CARD_COLORS: Record<string, string> = {
  '0': 'from-blue-900 to-blue-800',
  '0.5': 'from-cyan-900 to-cyan-800',
  '1': 'from-emerald-900 to-emerald-800',
  '2': 'from-green-900 to-green-800',
  '3': 'from-teal-900 to-teal-800',
  '5': 'from-amber-900 to-amber-800',
  '8': 'from-orange-900 to-orange-800',
  '13': 'from-red-900 to-red-800',
  '20': 'from-rose-900 to-rose-800',
  '40': 'from-purple-900 to-purple-800',
  '100': 'from-fuchsia-900 to-fuchsia-800',
  '?': 'from-slate-900 to-slate-800',
  'coffee': 'from-stone-900 to-stone-800',
};

export const GLOW_ACCENTS: Record<string, string> = {
  '0': 'shadow-blue-500/30',
  '0.5': 'shadow-cyan-500/30',
  '1': 'shadow-emerald-500/30',
  '2': 'shadow-green-500/30',
  '3': 'shadow-teal-500/30',
  '5': 'shadow-amber-500/30',
  '8': 'shadow-orange-500/30',
  '13': 'shadow-red-500/30',
  '20': 'shadow-rose-500/30',
  '40': 'shadow-purple-500/30',
  '100': 'shadow-fuchsia-500/30',
  '?': 'shadow-slate-500/30',
  'coffee': 'shadow-stone-500/30',
};

export function getColorKey(value: CardValue): string {
  return typeof value === 'number' ? String(value) : value;
}
