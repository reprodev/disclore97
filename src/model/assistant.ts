/**
 * The Disc Assistant's tip rules: pure, no React, no DOM. The caller passes in where the reader is,
 * and gets back which one-liner (and its one-click action) to show, or null for none.
 */

export type AssistantTip = 'welcomeBack' | 'burnFirst' | 'burnMore' | 'noMatch' | 'wrongDoor';

export interface AssistantContext {
  /** Home, a KeepMaze run, or any other view. */
  view: 'home' | 'keepmaze' | 'other';
  /** Burned or mounted discs in the library. */
  burnedCount: number;
  /** Whether Continue Studying has somewhere to go. */
  canContinue: boolean;
  /** The Pinpointer text when it found no local article, otherwise null. */
  noMatchQuery: string | null;
  /** Whether the last KeepMaze door was answered wrong and still shows its cited article. */
  wrongDoor: boolean;
}

/**
 * Picks the tip. On Home a search with no local match comes first (it answers what was just typed),
 * then a returning reader's Continue Studying, then the first-burn nudge, then the general burn tip.
 * In KeepMaze the assistant speaks only after a wrong door, so it never sits over a question.
 * Every other view stays quiet.
 */
export function assistantTip(ctx: AssistantContext): AssistantTip | null {
  if (ctx.view === 'keepmaze') return ctx.wrongDoor ? 'wrongDoor' : null;
  if (ctx.view !== 'home') return null;
  if (ctx.noMatchQuery !== null && ctx.noMatchQuery.trim() !== '') return 'noMatch';
  if (ctx.canContinue) return 'welcomeBack';
  return ctx.burnedCount === 0 ? 'burnFirst' : 'burnMore';
}

/** Longest search text quoted on the assistant's Burn button, so the bubble stays compact. */
export const MAX_QUOTED_QUERY = 32;

/** The search text as quoted on the button: trimmed, one line, cut with an ellipsis when long. */
export function quoteQuery(query: string): string {
  const q = query.replace(/\s+/g, ' ').trim();
  return q.length > MAX_QUOTED_QUERY ? `${q.slice(0, MAX_QUOTED_QUERY - 1).trimEnd()}\u2026` : q;
}
