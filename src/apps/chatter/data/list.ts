import type { IconName } from '@/shell/iconNames';
import type { ChatId } from './people';
import type { StoryOwner } from './stories';

/** Content of the list screen's tabs: bottom nav, Alerts and Menu. */

export type Tab = 'chats' | 'people' | 'alerts' | 'menu';

export const TABS: readonly { tab: Tab; icon: IconName }[] = [
  { tab: 'chats', icon: 'chat_bubble' },
  { tab: 'people', icon: 'group' },
  { tab: 'alerts', icon: 'notifications' },
  { tab: 'menu', icon: 'menu' },
];

export type Alert =
  | { id: StoryOwner; text: string; time: string; story: true }
  | { id: ChatId; text: string; time: string; story?: false };

export const ALERTS: readonly Alert[] = [
  { id: 'grandma', text: 'Grandma added to her story 🌻', time: '1h ago', story: true },
  { id: 'dad', text: 'Daddy reacted ❤️ to your message', time: '3h ago' },
  { id: 'playgroup', text: 'Bunny mentioned you in Playgroup', time: 'Tuesday' },
  { id: 'auntie', text: 'Auntie sent you a photo 🐚', time: 'Sunday' },
];

/** The first this-many alerts are highlighted until the Alerts tab is opened. */
export const NEW_ALERTS = 2;

export interface MenuToggles {
  active: boolean;
  notif: boolean;
  vanish: boolean;
}

export const DEFAULT_MENU: MenuToggles = { active: true, notif: true, vanish: false };

export type MenuRow =
  | { kind: 'toggle'; key: keyof MenuToggles; icon: IconName; label: string }
  | { kind: 'link'; icon: IconName; label: string; toast: string };

export const MENU_ROWS: readonly MenuRow[] = [
  { kind: 'toggle', key: 'active', icon: 'circle', label: 'Active status' },
  { kind: 'toggle', key: 'notif', icon: 'notifications', label: 'Notification sounds' },
  { kind: 'link', icon: 'chat', label: 'Message requests', toast: 'No new requests' },
  { kind: 'link', icon: 'inventory_2', label: 'Archived chats', toast: 'No archived chats' },
  {
    kind: 'link',
    icon: 'palette',
    label: 'Chat themes',
    toast: 'Open a chat and tap ⓘ to pick a theme',
  },
];

export const PROFILE_TOAST = 'Only one profile on this phone 😊';
