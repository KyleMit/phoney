import { Component, Fragment, type ReactNode } from 'react';
import { Icon } from '../Icon';
import styles from './AppLayers.module.css';

interface Props {
  appName: string;
  onError?(): void;
  children: ReactNode;
}

interface State {
  error: Error | null;
  attempt: number;
}

/**
 * One per app layer: an app that throws shows a friendly "try again" screen
 * instead of taking the whole phone down. The launcher keeps working.
 */
export class AppErrorBoundary extends Component<Props, State> {
  state: State = { error: null, attempt: 0 };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error(`[phoney] ${this.props.appName} crashed`, error);
    this.props.onError?.();
  }

  private retry = () => this.setState((s) => ({ error: null, attempt: s.attempt + 1 }));

  render() {
    if (this.state.error) {
      return (
        <div className={styles.crash} data-testid="app-crash">
          <div className={styles.crashEmoji}>🙈</div>
          <div className={styles.crashTitle}>Oops! {this.props.appName} got tangled.</div>
          <div className={styles.crashBtn} onClick={this.retry}>
            <Icon name="refresh" size={22} />
            Try again
          </div>
        </div>
      );
    }
    // Re-keying remounts the app with fresh state after a retry.
    return <Fragment key={this.state.attempt}>{this.props.children}</Fragment>;
  }
}
