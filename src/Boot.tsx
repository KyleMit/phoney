import { Icon } from './shell/Icon';

/** Temporary entry screen until the shell lands. */
export function Boot() {
  return (
    <div
      style={{
        color: '#fff',
        fontFamily: 'var(--font-ui)',
        padding: 24,
        display: 'flex',
        gap: 8,
        alignItems: 'center',
      }}
    >
      <Icon name="call" fill size={28} /> Phoney
    </div>
  );
}
