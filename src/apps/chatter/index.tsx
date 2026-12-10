import { memo, useEffect, useRef } from 'react';
import type { AppProps } from '@/shell/phone/types';
import { useAppVisible, useBackHandler, useIntent } from '@/shell/phone/context';
import { useChatter } from './useChatter';
import { useMuteClock } from './useMuteClock';
import { isMutedNow } from './store';
import type { ChatterIntent, Route } from './actions';
import { ChatterContext } from './context';
import { ListScreen, type ListHandle } from './components/ListScreen';
import { ComposeScreen } from './components/ComposeScreen';
import { ThreadScreen, type ThreadHandle } from './components/ThreadScreen';
import { THEMES, VANISH_THEME } from './data/themes';
import { EffectOverlay } from './components/EffectOverlay';
import { StoryViewer, type StoryViewerHandle } from './components/StoryViewer';
import { ScreenStack, type ScreenMotion } from './components/ScreenStack';
import styles from './Chatter.module.css';

type AppScreen = Route | { screen: 'search' };

function screenKey(route: AppScreen): string {
  return route.screen === 'thread'
    ? `thread-${route.chat}-${route.intentSeq ?? 'chat'}`
    : route.screen;
}

function screenMotion(from: AppScreen, to: AppScreen): ScreenMotion | null {
  if (from.screen === to.screen || (to.screen === 'thread' && to.intentSeq !== undefined))
    return null;
  return to.screen === 'list' ? 'pop' : 'push';
}

/**
 * Messenger-style chat. Ported from Chatter.dc.html.
 * Opened by other apps / notifications with `{ chat: ChatId, msg?: string }`.
 */
function Chatter({ phone, sb, intent }: AppProps<ChatterIntent>) {
  const c = useChatter(phone);
  const muteNow = useMuteClock(c.muted);
  const { actions: act, route, list, story } = c;
  const thread = useRef<ThreadHandle>(null);
  const listRef = useRef<ListHandle>(null);
  const viewer = useRef<StoryViewerHandle>(null);
  const visible = useAppVisible();
  const appScreen: AppScreen =
    route.screen === 'list' && list.searching ? { screen: 'search' } : route;
  const effectThread =
    route.screen === 'thread' && c.effect?.chat === route.chat ? c.threads[route.chat] : undefined;

  useIntent(intent, act.applyIntent);
  useEffect(() => {
    if (visible) act.readConversation();
    else act.leaveConversation();
  }, [act, visible]);
  useEffect(() => {
    if (route.screen !== 'thread' && !story) phone.setTone('chatter', 'dark');
  }, [phone, route.screen, story]);

  useBackHandler('chatter', () => {
    if (story) viewer.current?.back();
    else if (route.screen === 'thread' && thread.current?.back()) return true;
    else if (route.screen !== 'list') act.toList();
    else if (listRef.current?.back()) return true;
    else if (list.searching && list.q) act.clearSearch();
    else if (list.searching) act.stopSearch();
    else if (list.tab !== 'chats') act.resetTab();
    else return false;
    return true;
  });

  return (
    <ChatterContext.Provider value={act}>
      <div className={styles.root}>
        <ScreenStack screen={appScreen} screenKey={screenKey} motion={screenMotion}>
          {(screen, current) => {
            if (screen.screen === 'list' || screen.screen === 'search') {
              return (
                <ListScreen
                  ref={current ? listRef : undefined}
                  typing={c.typing}
                  sb={sb}
                  list={
                    screen.screen === 'search'
                      ? { ...list, searching: true }
                      : { ...list, searching: false, q: '', qFocus: false }
                  }
                  threads={c.threads}
                  seen={c.seen}
                  storyOrder={story?.order}
                  waved={c.waved}
                  alertsRead={c.alertsRead}
                  menu={c.menu}
                  muted={c.muted}
                  muteNow={muteNow}
                />
              );
            }
            if (screen.screen === 'compose') return <ComposeScreen sb={sb} />;
            return (
              <ThreadScreen
                ref={current ? thread : undefined}
                routeActive={current}
                focusNewest={screen.intentSeq !== undefined}
                alertFocusId={screen.focusId}
                editTheme={screen.editTheme}
                chat={screen.chat}
                thread={c.threads[screen.chat]}
                sb={sb}
                typing={c.typing[screen.chat]}
                freshAfter={c.freshAfter[screen.chat]}
                muted={isMutedNow(c.muted, screen.chat, muteNow) ? c.muted[screen.chat] : undefined}
                vanish={c.menu.vanish}
                active={c.menu.active}
                cam={c.cam}
              />
            );
          }}
        </ScreenStack>
        {effectThread && c.effect && (
          <EffectOverlay
            key={c.effect.key}
            effect={c.effect}
            accent={
              (c.menu.vanish && effectThread.vanish ? VANISH_THEME : THEMES[effectThread.theme])
                .accent
            }
          />
        )}
        {story && (
          <StoryViewer
            key={story.key}
            ref={viewer}
            owner={story.owner}
            order={story.order}
            origin={story.origin}
            sb={sb}
          />
        )}
      </div>
    </ChatterContext.Provider>
  );
}

export default memo(Chatter);
