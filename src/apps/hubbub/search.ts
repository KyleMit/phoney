/** Hubbub search (no React): communities by name, then posts by title or community. */
import { COMMUNITIES, COMMUNITY_IDS, type CommunityId } from './data/communities';
import type { Post } from './types';

export type SearchResult =
  | {
      kind: 'comm';
      key: string;
      comm: CommunityId;
      e: string;
      bg: string;
      title: string;
      sub: string;
    }
  | {
      kind: 'post';
      key: string;
      postId: number;
      e: string;
      bg: string;
      title: string;
      sub: string;
    };

/** Results for `query` among the visible posts; none for a blank query. */
export function search(query: string, posts: readonly Post[]): SearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const comms: SearchResult[] = COMMUNITY_IDS.filter((id) => COMMUNITIES[id].name.includes(q)).map(
    (id) => {
      const c = COMMUNITIES[id];
      return {
        kind: 'comm',
        key: 'c:' + id,
        comm: id,
        e: c.icon,
        bg: c.bg,
        title: 'h/' + c.name,
        sub: c.members + ' members',
      };
    },
  );
  const found: SearchResult[] = posts
    .filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        (p.c !== undefined && COMMUNITIES[p.c].name.includes(q)),
    )
    .map((p) => ({
      kind: 'post',
      key: 'p:' + p.id,
      postId: p.id,
      e: p.e,
      bg: p.bg,
      title: p.title,
      sub: p.c ? 'h/' + COMMUNITIES[p.c].name : 'Sponsored',
    }));
  return [...comms, ...found];
}

/** The word a "Trending today" row searches for: "🐶 puppy tricks" -> "puppy". */
export function trendingQuery(label: string): string {
  return label.split(' ')[1] ?? '';
}
