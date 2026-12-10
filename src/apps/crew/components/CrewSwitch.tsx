import styles from './CrewSwitch.module.css';

/** The visual switch inside a labelled toggle button. */
export function CrewSwitch({ checked }: { checked: boolean }) {
  return <span className={checked ? styles.on : styles.off} aria-hidden="true" />;
}
