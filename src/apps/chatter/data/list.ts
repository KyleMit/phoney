import type { IconName } from '@/shell/iconNames';
import type { ChatId } from './people';
import type { StoryOwner } from './stories';

/** Content of the list screen's tabs: bottom nav, Alerts and Menu. */

export type Tab = 'chats' | 'people' | 'alerts' | 'menu';

export const TABS: readonly { tab: Tab; label: string; icon: IconName }[] = [
  { tab: 'chats', label: 'Chats', icon: 'chat_bubble' },
  { tab: 'people', label: 'People', icon: 'group' },
  { tab: 'alerts', label: 'Alerts', icon: 'notifications' },
  { tab: 'menu', label: 'Menu', icon: 'menu' },
];

export type Alert =
  | { id: StoryOwner; kind: 'story'; text: string; time: string }
  | {
      id: ChatId;
      kind: 'reaction' | 'mention' | 'photo';
      msgId: number;
      text: string;
      time: string;
    };

export const ALERTS: readonly Alert[] = [
  { id: 'grandma', kind: 'story', text: 'added to her story 🌻', time: '1h ago' },
  { id: 'dad', kind: 'reaction', msgId: 4, text: 'reacted ❤️ to your message', time: '3h ago' },
  {
    id: 'playgroup',
    kind: 'mention',
    msgId: 2,
    text: 'mentioned you in Playgroup',
    time: 'Tuesday',
  },
  { id: 'auntie', kind: 'photo', msgId: 3, text: 'sent you a photo 🐚', time: 'Sunday' },
];

/** The first two alerts keep their new treatment until the tab is left. */
export const NEW_ALERTS = 2;

export interface MenuToggles {
  active: boolean;
  notif: boolean;
  vanish: boolean;
}

export const DEFAULT_MENU: MenuToggles = { active: true, notif: true, vanish: false };

export type MenuRow =
  | { kind: 'toggle'; key: keyof MenuToggles; icon: IconName; label: string }
  | { kind: 'archive'; icon: IconName; label: string }
  | { kind: 'theme'; icon: IconName; label: string }
  | { kind: 'link'; icon: IconName; label: string; toast: string };

export const MENU_ROWS: readonly MenuRow[] = [
  { kind: 'toggle', key: 'active', icon: 'circle', label: 'Active status' },
  { kind: 'toggle', key: 'notif', icon: 'notifications', label: 'Notification sounds' },
  { kind: 'toggle', key: 'vanish', icon: 'timer', label: 'Vanish mode' },
  { kind: 'link', icon: 'chat', label: 'Message requests', toast: 'No new requests' },
  { kind: 'archive', icon: 'inventory_2', label: 'Archived chats' },
  {
    kind: 'theme',
    icon: 'palette',
    label: 'Chat themes',
  },
];

export const PROFILE_TOAST = 'Only one profile on this phone 😊';
