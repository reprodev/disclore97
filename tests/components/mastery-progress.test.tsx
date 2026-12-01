// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../src/App';
import { BootSplash } from '../../src/components/BootSplash';
import { FlashcardsView } from '../../src/components/FlashcardsView';
import { PackShelf } from '../../src/components/PackShelf';
import { TourView } from '../../src/components/TourView';
import { castlesDisc } from '../../src/discs/castles';
import { retroDisc } from '../../src/discs/retro';
import { LocaleContext } from '../../src/i18n/LocaleContext';
import { readFileText } from '../../src/library/discImage';
import type { StorageLike } from '../../src/library/discLibrary';
import { LOCALE_KEY } from '../../src/library/locale';
import { parseStudyProgress, PROGRESS_FILE_NAME, VICTORIES_KEY } from '../../src/library/progress';
import { VISITED_PREFIX } from '../../src/library/visited';
import type { DiscManifest } from '../../src/model/manifest';
import { discProgress } from '../../src/model/mastery';
import type { DiscProgress } from '../../src/model/mastery';

function memoryStorage(init: Record<string, string> = {}): StorageLike & { map: Map<string, string> } {
  const map = new Map(Object.entries(init));
  return {
    map,
    get length() {
      return map.size;
    },
    key: (i) => [...map.keys()][i] ?? null,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

const ids = castlesDisc.sections.map((s) => s.section_id);
const total = ids.length;
const card = (title: string) => Array.from(document.querySelectorAll('.pack-tile')).find((t) => t.querySelector('.disc-title')!.textContent === title)!;

let savedBlobs: Blob[];
let savedNames: string[];
beforeEach(() => {
  savedBlobs = [];
  savedNames = [];
  Object.defineProperty(URL, 'createObjectURL', {
    value: (b: Blob) => {
      savedBlobs.push(b);
      return 'blob:progress';
    },
    configurable: true,
    writable: true,
  });
  Object.defineProperty(URL, 'revokeObjectURL', { value: () => {}, configurable: true, writable: true });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    savedNames.push(this.download);
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  Reflect.deleteProperty(URL, 'createObjectURL');
  Reflect.deleteProperty(URL, 'revokeObjectURL');
});

describe('discProgress (model)', () => {
  it('counts only real sections, and marks a disc cleared after one KeepMaze win', () => {
    const p = discProgress([castlesDisc, retroDisc], {
      read: new Map([[castlesDisc.disc_id, [ids[0]!, ids[0]!, 'gone']]]),
      wins: new Map([[castlesDisc.disc_id, 2], [retroDisc.disc_id, 0]]),
    });
    expect(p.get(castlesDisc.disc_id)).toEqual({ read: 1, total, cleared: true });
    expect(p.get(retroDisc.disc_id)).toEqual({ read: 0, total: retroDisc.sections.length, cleared: false });
    expect(discProgress([], { read: new Map(), wins: new Map() }).size).toBe(0);
  });
});

describe('per-disc mastery badges on the shelf', () => {
  const progress = new Map<string, DiscProgress>([
    [castlesDisc.disc_id, { read: 2, total, cleared: true }],
    [retroDisc.disc_id, { read: 0, total: retroDisc.sections.length, cleared: false }],
  ]);

  it('shows X/Y read on every card, and the KeepMaze Cleared stamp only after a victory', () => {
    render(<PackShelf discs={[castlesDisc, retroDisc]} onPick={() => {}} progress={progress} />);
    const castles = card(castlesDisc.title);
    expect(castles.querySelector('.pack-progress__read')!.textContent).toBe(`2/${total} read`);
    expect(castles.querySelector('.pack-progress__stamp')!.textContent).toBe('KeepMaze Cleared');
    const retro = card(retroDisc.title);
    expect(retro.querySelector('.pack-progress__read')!.textContent).toBe(`0/${retroDisc.sections.length} read`);
    expect(retro.querySelector('.pack-progress__stamp')).toBeNull();
    // The badge sits in the footer, so the card's open button keeps its name, and the origin tag stays first.
    expect(castles.querySelector('.pack-tile__open .pack-progress')).toBeNull();
    expect(castles.querySelector('.pack-badge')!.textContent).toBe('Built-In');
  });

  it('marks a fully read disc, and shows no badge without progress', () => {
    const full = new Map([[castlesDisc.disc_id, { read: total, total, cleared: false }]]);
    const { unmount } = render(<PackShelf discs={[castlesDisc]} onPick={() => {}} progress={full} />);
    expect(card(castlesDisc.title).querySelector('.pack-progress__read')!.getAttribute('data-complete')).toBe('true');
    unmount();
    render(<PackShelf discs={[castlesDisc]} onPick={() => {}} />);
    expect(document.querySelector('.pack-progress')).toBeNull();
  });

  it('translates the badge in the shell language', () => {
    render(
      <LocaleContext.Provider value="de">
        <PackShelf discs={[castlesDisc]} onPick={() => {}} progress={progress} />
      </LocaleContext.Provider>,
    );
    expect(document.querySelector('.pack-progress__read')!.textContent).toBe(`2/${total} gelesen`);
    expect(document.querySelector('.pack-progress__stamp')!.textContent).toBe('KeepMaze bezwungen');
  });

  it('Home reads the saved progress into the badges', () => {
    const storage = memoryStorage({
      [VISITED_PREFIX + castlesDisc.disc_id]: JSON.stringify({ v: 1, sections: [ids[0], ids[1], 'gone'] }),
      [VICTORIES_KEY]: JSON.stringify({ v: 1, wins: { [castlesDisc.disc_id]: 1 } }),
    });
    render(<App sources={[castlesDisc, retroDisc]} storage={storage} />);
    expect(card(castlesDisc.title).querySelector('.pack-progress__read')!.textContent).toBe(`2/${total} read`);
    expect(card(castlesDisc.title).querySelector('.pack-progress__stamp')).not.toBeNull();
    expect(card(retroDisc.title).querySelector('.pack-progress__stamp')).toBeNull();
  });
});

describe('Export and Import Study Progress from the Start menu', () => {
  /** Opens Start > Study Tools, where Export and Import live. */
  const openStart = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(screen.getByRole('button', { name: 'Start menu' }));
    const menu = screen.getByRole('menu', { name: 'Start menu' });
    await user.click(menu.querySelector('[data-flyout="study"]') as HTMLElement);
    return menu;
  };

  it('labels both items in the shell language', async () => {
    const user = userEvent.setup();
    render(<App sources={[castlesDisc]} storage={memoryStorage({ [LOCALE_KEY]: 'pl' })} />);
    const menu = await openStart(user);
    expect(within(menu).getByRole('menuitem', { name: 'Eksportuj postęp nauki (.json)...' })).toBeTruthy();
    expect(within(menu).getByRole('menuitem', { name: 'Importuj postęp nauki (.json)...' })).toBeTruthy();
  });

  it('exports every progress key to a .json download', async () => {
    const user = userEvent.setup();
    const storage = memoryStorage({
      [VISITED_PREFIX + castlesDisc.disc_id]: JSON.stringify({ v: 1, sections: [ids[0]] }),
      [VICTORIES_KEY]: JSON.stringify({ v: 1, wins: { [castlesDisc.disc_id]: 3 } }),
    });
    render(<App sources={[castlesDisc]} storage={storage} />);
    await user.click(within(await openStart(user)).getByRole('menuitem', { name: 'Export Study Progress (.json)...' }));
    expect(savedNames).toEqual([PROGRESS_FILE_NAME]);
    const parsed = parseStudyProgress(await readFileText(savedBlobs[0]!));
    if (!parsed.ok) throw new Error(parsed.reason);
    expect(parsed.backup.visited).toEqual({ [castlesDisc.disc_id]: [ids[0]] });
    expect(parsed.backup.victories).toEqual({ [castlesDisc.disc_id]: 3 });
  });

  const importInput = () => screen.getByLabelText('Import Study Progress file') as HTMLInputElement;
  const backupText = (extra: Record<string, unknown> = {}) =>
    JSON.stringify({
      kind: 'disclore97.studyProgress',
      v: 1,
      visited: { [castlesDisc.disc_id]: [ids[0], ids[1], ids[2]] },
      bookmarks: {},
      mastered: {},
      victories: { [castlesDisc.disc_id]: 1 },
      dailyChallenge: {},
      ...extra,
    });

  it('imports a backup: progress, wallpaper, and language are restored, and Home updates at once', async () => {
    const storage = memoryStorage();
    const { container } = render(<App sources={[castlesDisc]} storage={storage} />);
    expect(card(castlesDisc.title).querySelector('.pack-progress__read')!.textContent).toBe(`0/${total} read`);
    fireEvent.change(importInput(), { target: { files: [new File([backupText({ wallpaper: 'blueprint', locale: 'de' })], 'p.json', { type: 'application/json' })] } });
    const dialog = await screen.findByRole('dialog', { name: 'Lernfortschritt' }, { timeout: 4000 });
    expect(dialog.textContent).toContain('Dein Lernfortschritt wurde wiederhergestellt.');
    expect(storage.map.get(LOCALE_KEY)).toBe('de');
    expect(container.querySelector('.desktop')!.getAttribute('lang')).toBe('de');
    expect(container.querySelector('.app-shell')!.getAttribute('data-wallpaper')).toBe('blueprint');
    expect(card(castlesDisc.title).querySelector('.pack-progress__read')!.textContent).toBe(`3/${total} gelesen`);
    expect(card(castlesDisc.title).querySelector('.pack-progress__stamp')).not.toBeNull();
  });

  it.each([
    ['a malformed backup', backupText({ victories: { [castlesDisc.disc_id]: -4 } }), "That file is not a DiscLore '97 study progress backup, or it did not pass the safety checks."],
    ['a file that is not JSON', '{ nope', 'That file is not valid JSON, so it cannot be a study progress backup.'],
  ])('rejects %s with an error dialog and changes nothing', async (_name, text, message) => {
    const before = { [VISITED_PREFIX + castlesDisc.disc_id]: JSON.stringify({ v: 1, sections: [ids[0]] }) };
    const storage = memoryStorage(before);
    render(<App sources={[castlesDisc]} storage={storage} />);
    fireEvent.change(importInput(), { target: { files: [new File([text], 'p.json', { type: 'application/json' })] } });
    const dialog = await screen.findByRole('dialog', { name: 'Study Progress' }, { timeout: 4000 });
    expect(dialog.textContent).toContain(message);
    expect(dialog.textContent).toContain('Your saved progress was not changed.');
    expect(Object.fromEntries(storage.map)).toEqual(before);
    await waitFor(() => expect(card(castlesDisc.title).querySelector('.pack-progress__read')!.textContent).toBe(`1/${total} read`));
  });
});

describe('the read-only Kiro review agents', () => {
  it.each(['i18n-and-rtl-reviewer.md', 'bundle-and-perf-reviewer.md'])('%s matches the compliance-reviewer schema and can never write', (f) => {
    const text = readFileSync(resolve(__dirname, '../../.kiro/agents', f), 'utf8').replace(/\r\n/g, '\n');
    expect(text.startsWith('---\n')).toBe(true);
    const front = text.slice(4, text.indexOf('\n---', 4));
    expect(front).toContain(`name: ${f.replace(/\.md$/, '')}`);
    expect(front).toMatch(/^description: \S/m);
    expect(front).toContain('tools: ["read", "shell"]');
    expect(front).toContain('includeMcpJson: false');
    expect(front).toMatch(/capability: fs_write\n\s+match: \["\*\*"\]\n\s+effect: deny/);
    expect(front).toMatch(/"npm run build\*"[^\]]*\]\n\s+effect: deny/);
    expect(front).toMatch(/"git commit \*"/);
  });
});

describe('remaining shell strings', () => {
  it('the boot splash subtitle follows the shell language and edition, and English is unchanged', () => {
    const { unmount } = render(<BootSplash onDone={() => {}} />);
    expect(document.querySelector('.boot-subtitle')!.textContent).toBe('Multimedia Encyclopedia \u2022 1997 Edition');
    expect(document.querySelector('.boot-subtitle')!.hasAttribute('lang')).toBe(false);
    unmount();
    render(
      <LocaleContext.Provider value="ar">
        <BootSplash onDone={() => {}} edition="haunted" />
      </LocaleContext.Provider>,
    );
    const sub = document.querySelector('.boot-subtitle')!;
    expect(sub.textContent).not.toContain('Haunted Edition');
    expect(sub.getAttribute('lang')).toBe('ar');
    expect(sub.getAttribute('dir')).toBe('rtl');
  });

  it('the App splash reads the saved shell language', () => {
    render(<App storage={memoryStorage({ [LOCALE_KEY]: 'ja' })} sources={undefined} />);
    expect(document.querySelector('.boot-subtitle')!.getAttribute('lang')).toBe('ja');
  });

  it('Tour buttons and labels are translated', () => {
    render(
      <LocaleContext.Provider value="de">
        <TourView disc={castlesDisc} stop={0} onStop={() => {}} onOpenSection={() => {}} />
      </LocaleContext.Provider>,
    );
    const controls = screen.getByRole('group', { name: 'Tour-Steuerung' });
    expect(within(controls).getAllByRole('button').map((b) => b.textContent)).toEqual(['Show abspielen', 'Zurück', 'Weiter', 'Station vorlesen', 'Ganzen Artikel öffnen']);
    expect(document.querySelector('.tour__stop')!.textContent).toBe(`Station 1 von ${total}`);
    expect(document.querySelector('.tour__heading')!.textContent).toBe('Im Rampenlicht');
  });

  it('Flashcards buttons and labels are translated', () => {
    render(
      <LocaleContext.Provider value="ja">
        <FlashcardsView disc={castlesDisc} deck={null} onDeck={() => {}} onOpenSection={() => {}} />
      </LocaleContext.Provider>,
    );
    const controls = screen.getByRole('group', { name: 'カードの操作' });
    expect(within(controls).getAllByRole('button').map((b) => b.textContent)).toEqual(['カードをめくる', '要復習', 'わかった', '元の記事を開く']);
    expect(document.querySelector('.flashcards__tip')!.textContent).toBe('スペースキーでカードをめくります。');
  });

  it('inside a disc in another language, the shell controls state the shell language', () => {
    const french: DiscManifest = { ...castlesDisc, language: 'fr' };
    render(<TourView disc={french} stop={0} onStop={() => {}} onOpenSection={() => {}} />);
    expect(document.querySelector('section.tour')!.getAttribute('lang')).toBe('fr');
    const controls = screen.getByRole('group', { name: 'Tour controls' });
    expect(controls.getAttribute('lang')).toBe('en');
    expect(controls.getAttribute('dir')).toBe('ltr');
    cleanup();
    render(
      <LocaleContext.Provider value="ar">
        <FlashcardsView disc={castlesDisc} deck={null} onDeck={() => {}} onOpenSection={() => {}} />
      </LocaleContext.Provider>,
    );
    expect(document.querySelector('section.flashcards')!.getAttribute('dir')).toBe('ltr');
    expect(document.querySelector('.flashcards__buttons')!.getAttribute('dir')).toBe('rtl');
    expect(document.querySelector('.flashcards__card .flashcards__text')!.closest('[lang]')!.getAttribute('lang')).toBe('en');
  });

  it('English Tour and Flashcards keep their exact wording and add no lang attributes', () => {
    render(<TourView disc={castlesDisc} stop={0} onStop={() => {}} onOpenSection={() => {}} />);
    expect(within(screen.getByRole('group', { name: 'Tour controls' })).getAllByRole('button').map((b) => b.textContent)).toEqual(['Play Show', 'Previous', 'Next', 'Read Stop Aloud', 'Open Full Article']);
    expect(document.querySelectorAll('.tour [lang]')).toHaveLength(0);
    cleanup();
    render(<FlashcardsView disc={castlesDisc} deck={null} onDeck={() => {}} onOpenSection={() => {}} />);
    expect(within(screen.getByRole('group', { name: 'Flashcard controls' })).getAllByRole('button').map((b) => b.textContent)).toEqual(['Flip Card', 'Need Review', 'Got It', 'Open Source Article']);
    expect(document.querySelector('.flashcards__tip')!.textContent).toBe('Press Space to flip the card.');
    expect(document.querySelectorAll('.flashcards [lang]')).toHaveLength(0);
  });
});
