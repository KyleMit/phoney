/** The composer's ⊕ effects tray and the full-screen balloon / confetti effects. */

export type TrayKind = 'balloons' | 'confetti' | 'dice' | 'hug';
export type EffectKind = 'balloons' | 'confetti';

export interface TrayItem {
  e: string;
  label: string;
  kind: TrayKind;
}

export const TRAY: readonly TrayItem[] = [
  { e: '🎈', label: 'Balloons', kind: 'balloons' },
  { e: '🎊', label: 'Confetti', kind: 'confetti' },
  { e: '🎲', label: 'Roll dice', kind: 'dice' },
  { e: '🤗', label: 'Send hug', kind: 'hug' },
];

/** The message sent along with each full-screen effect. */
export const EFFECT_TEXT: Record<EffectKind, string> = {
  balloons: '🎈🎈🎈',
  confetti: '🎊🎉🎊',
};
