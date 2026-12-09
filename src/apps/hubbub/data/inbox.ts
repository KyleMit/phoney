export interface InboxItem {
  id: string;
  icon: string;
  title: string;
  text: string;
  /** Post it opens; null opens the communities drawer. */
  post: number | null;
  time: string;
}

/** The Inbox tab (prototype `INBOX`). */
export const INBOX: readonly InboxItem[] = [
  {
    id: 'i1',
    icon: '🐶',
    title: 'u/happyhippo replied to your comment',
    text: '"Haha yes he is the goodest boy"',
    post: 1,
    time: '2h',
  },
  {
    id: 'i2',
    icon: '🎉',
    title: 'Your post got 50 upvotes!',
    text: 'Keep it up 🚀',
    post: 4,
    time: '5h',
  },
  {
    id: 'i3',
    icon: '🦖',
    title: 'Trending in h/dinosaurs',
    text: 'T-Rex vs Triceratops. Who wins?',
    post: 5,
    time: '1d',
  },
  {
    id: 'i4',
    icon: '👋',
    title: 'Welcome to Hubbub!',
    text: 'Join communities you love',
    post: null,
    time: '3d',
  },
];

/** The nav badge counts unread items among the first this-many. */
export const INBOX_BADGE_ITEMS = 2;
