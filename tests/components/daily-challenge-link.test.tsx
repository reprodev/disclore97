// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../src/App';
import { KeepMazeUI } from '../../src/components/KeepMazeUI';
import { castlesDisc } from '../../src/discs/castles';
import { LOCALES, t, TABLES } from '../../src/i18n';
import { LocaleContext } from '../../src/i18n/LocaleContext';
import type { StorageLike } from '../../src/library/discLibrary';
import { challengeQuery, parseDeepLink, resolveDeepLink, shareQuery } from '../../src/model/deepLink';
import { solveDungeon } from '../../src/model/solver';

function memoryStorage(init: Record<string, string> = {}): StorageLike {
  const map = new Map(Object.entries(init));
  return {
    get length() {
      return map.size;
    },
    key: (i) => [...map.keys()][i] ?? null,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  Reflect.deleteProperty(navigator, 'clipboard');
});

const dungeon = castlesDisc.dungeons[0]!;
const today = () => new Date(2026, 10, 23, 9, 30);
const URL_FOR = 'https://disclore.test/' + challengeQuery('castles');

/** Walks the shortest path, answering every door correctly. Uses fireEvent for speed. */
function walk() {
  for (const roomId of solveDungeon(dungeon).path.slice(1)) {
    const dest = dungeon.rooms.find((r) => r.room_id === roomId)!;
    fireEvent.click(within(document.querySelector('.keepmaze__exits') as HTMLElement).getByRole('button', { name: dest.name }));
    const prompt = document.querySelector('.keepmaze__prompt')!.textContent!;
    const q = castlesDisc.trivia.find((x) => x.prompt === prompt)!;
    fireEvent.click(screen.getByRole('button', { name: q.options[q.correct_index]! }));
  }
}

/** Wins the run and returns the (English) Victory Certificate. */
function win() {
  walk();
  return screen.getByRole('region', { name: 'Victory Certificate' });
}

/** The first question a run asks, after taking the first exit. */
async function firstPrompt(user: ReturnType<typeof userEvent.setup>) {
  const exits = screen.getAllByRole('button').filter((b) => b.closest('.keepmaze__exits'));
  await user.click(exits[0]!);
  return document.querySelector('.keepmaze__prompt')!.textContent!;
}

describe('?daily=1 deep links', () => {
  it('parses daily=1 (and daily=true) only together with view=keepmaze', () => {
    expect(parseDeepLink('?disc=castles&view=keepmaze&daily=1')).toEqual({ disc: 'castles', view: 'keepmaze', daily: true });
    expect(parseDeepLink('disc=castles&view=KeepMaze&daily=TRUE').daily).toBe(true);
    for (const q of ['?disc=castles&view=keepmaze', '?disc=castles&view=keepmaze&daily=0', '?disc=castles&view=keepmaze&daily=yes', '?disc=castles&view=tour&daily=1', '?disc=castles&daily=1']) {
      expect(parseDeepLink(q).daily, q).toBeUndefined();
    }
  });

  it('builds the challenge query, which parses and resolves back to the dungeon', () => {
    expect(challengeQuery('castles')).toBe('?disc=castles&view=keepmaze&daily=1');
    expect(challengeQuery('a b&c')).toBe('?disc=a+b%26c&view=keepmaze&daily=1');
    const link = parseDeepLink(challengeQuery('castles'));
    expect(resolveDeepLink(link, [castlesDisc])).toEqual({ discId: 'castles', view: { kind: 'keepmaze', dungeon_id: dungeon.dungeon_id } });
    // An ordinary share link never carries daily.
    expect(shareQuery('castles', { kind: 'keepmaze', dungeon_id: dungeon.dungeon_id })).toBe('?disc=castles&view=keepmaze');
  });

  it('opening the link starts today\u2019s Daily Challenge at once, with the same order as a manual daily run', async () => {
    const user = userEvent.setup();
    render(<App sources={[castlesDisc]} storage={memoryStorage()} search={challengeQuery('castles')} />);
    expect(screen.queryByRole('button', { name: 'Start' })).toBeNull();
    expect(document.querySelector('.keepmaze__exits')).not.toBeNull();
    const fromLink = await firstPrompt(user);
    cleanup();
    render(<KeepMazeUI disc={castlesDisc} dungeon={dungeon} onOpenSection={() => {}} rng={() => 0.99} />);
    await user.click(screen.getByRole('checkbox', { name: /Daily Challenge/ }));
    await user.click(screen.getByRole('button', { name: 'Start' }));
    expect(await firstPrompt(user)).toBe(fromLink);
  });

  it('a plain KeepMaze link still shows the Welcome card', () => {
    render(<App sources={[castlesDisc]} storage={memoryStorage()} search="?disc=castles&view=keepmaze" />);
    expect(screen.getByRole('button', { name: 'Start' })).toBeTruthy();
    expect((screen.getByRole('checkbox', { name: /Daily Challenge/ }) as HTMLInputElement).checked).toBe(false);
  });

  it('startDaily calls back once, and is ignored on a disc with no trivia', () => {
    const started = vi.fn();
    render(<KeepMazeUI disc={castlesDisc} dungeon={dungeon} onOpenSection={() => {}} startDaily onDailyStarted={started} today={today} />);
    expect(started).toHaveBeenCalledTimes(1);
    cleanup();
    const bare = { ...castlesDisc, trivia: [] };
    const none = vi.fn();
    render(<KeepMazeUI disc={bare} dungeon={dungeon} onOpenSection={() => {}} startDaily onDailyStarted={none} today={today} />);
    expect(none).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Start' })).toBeTruthy();
  });
});

describe('Copy Challenge Link on the Daily Victory Certificate', () => {
  it('copies the ?disc=...&view=keepmaze&daily=1 address to the clipboard', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<KeepMazeUI disc={castlesDisc} dungeon={dungeon} onOpenSection={() => {}} startDaily today={today} challengeUrl={URL_FOR} />);
    const cert = win();
    expect(cert.querySelector('.certificate__daily')).not.toBeNull();
    // The live region is already mounted, empty, so its message is announced when it arrives.
    const note = cert.querySelector('.certificate__challenge-note')!;
    expect(note.getAttribute('aria-live')).toBe('polite');
    expect(note.textContent).toBe('');
    await user.click(within(cert).getByRole('button', { name: 'Copy Challenge Link' }));
    expect(writeText).toHaveBeenCalledWith(URL_FOR);
    expect(within(cert).getByText(t('en', 'km_challengeCopied'))).toBeTruthy();
    // The certificate still has exactly one status line.
    expect(within(cert).getAllByRole('status')).toHaveLength(1);
  });

  it('shows the address for copying by hand when the clipboard refuses', async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('denied')) }, configurable: true });
    render(<KeepMazeUI disc={castlesDisc} dungeon={dungeon} onOpenSection={() => {}} startDaily today={today} challengeUrl={URL_FOR} />);
    const cert = win();
    await user.click(within(cert).getByRole('button', { name: 'Copy Challenge Link' }));
    const box = within(cert).getByLabelText(t('en', 'km_challengeManual')) as HTMLInputElement;
    expect(box.value).toBe(URL_FOR);
    expect(box.readOnly).toBe(true);
    expect(box.getAttribute('dir')).toBe('ltr');
    expect(document.activeElement).toBe(box);
  });

  it('a normal run offers no challenge link', () => {
    render(<KeepMazeUI disc={castlesDisc} dungeon={dungeon} onOpenSection={() => {}} today={today} rng={() => 0.5} challengeUrl={URL_FOR} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    const cert = win();
    expect(cert.querySelector('.certificate__daily')).toBeNull();
    expect(within(cert).queryByRole('button', { name: 'Copy Challenge Link' })).toBeNull();
  });

  it('a daily run without an address offers no challenge link', () => {
    render(<KeepMazeUI disc={castlesDisc} dungeon={dungeon} onOpenSection={() => {}} startDaily today={today} />);
    const cert = win();
    expect(cert.querySelector('.certificate__daily')).not.toBeNull();
    expect(within(cert).queryByRole('button', { name: 'Copy Challenge Link' })).toBeNull();
  });

  it('the App passes the challenge address for the open disc, and the button is translated', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<App sources={[castlesDisc]} storage={memoryStorage({ 'disclore97.locale': 'de' })} search={challengeQuery('castles')} />);
    walk();
    expect(document.querySelector('.certificate__daily')).not.toBeNull();
    await user.click(screen.getByRole('button', { name: 'Herausforderungslink kopieren' }));
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(String((writeText.mock.calls[0] as unknown[])[0])).toMatch(/\?disc=castles&view=keepmaze&daily=1$/);
  });

  it('all 12 dictionaries translate the three new strings', () => {
    for (const l of LOCALES) {
      for (const k of ['km_copyChallenge', 'km_challengeCopied', 'km_challengeManual'] as const) {
        expect(TABLES[l][k].trim(), `${l}.${k}`).not.toBe('');
        if (l !== 'en') expect(TABLES[l][k], `${l}.${k}`).not.toBe(TABLES.en[k]);
      }
    }
    render(
      <LocaleContext.Provider value="ar">
        <KeepMazeUI disc={castlesDisc} dungeon={dungeon} onOpenSection={() => {}} startDaily today={today} challengeUrl={URL_FOR} />
      </LocaleContext.Provider>,
    );
    expect(document.querySelector('.keepmaze__exits')).not.toBeNull();
  });
});
