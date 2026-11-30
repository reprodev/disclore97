// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../src/App';
import { KeepMazeUI } from '../../src/components/KeepMazeUI';
import { SharePanel } from '../../src/components/SharePanel';
import { castlesDisc } from '../../src/discs/castles';
import { prebakedDiscs } from '../../src/discs';
import { LOCALES, t, TABLES } from '../../src/i18n';
import type { MessageKey } from '../../src/i18n';
import type { StorageLike } from '../../src/library/discLibrary';
import { challengeQuery } from '../../src/model/deepLink';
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
  Reflect.deleteProperty(navigator, 'share');
});

const URL_ = 'https://example.test/?disc=castles';
const demo = (id: string) => document.querySelector<HTMLElement>(`[data-demo="${id}"]`);

describe('SharePanel', () => {
  it('copies the link and says Copied!', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<SharePanel url={URL_} text="Hello" title="Castles" />);
    expect((screen.getByRole('textbox', { name: 'Link' }) as HTMLInputElement).value).toBe(URL_);
    fireEvent.click(screen.getByRole('button', { name: 'Copy Link' }));
    await waitFor(() => expect(screen.getByText('Copied!')).toBeTruthy());
    expect(writeText).toHaveBeenCalledWith(URL_);
  });

  it('without a clipboard, selects the link for copying by hand', async () => {
    render(<SharePanel url={URL_} text="Hello" title="Castles" />);
    fireEvent.click(screen.getByRole('button', { name: 'Copy Link' }));
    await waitFor(() => expect(screen.getByText(TABLES.en.share_manual)).toBeTruthy());
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Link' }));
  });

  it('offers Share... only where the browser has a share sheet, and passes title, text, and url', async () => {
    render(<SharePanel url={URL_} text="Hello" title="Castles" />);
    expect(screen.queryByRole('button', { name: 'Share...' })).toBeNull();
    cleanup();
    const share = vi.fn(() => Promise.reject(new DOMException('cancelled', 'AbortError')));
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    render(<SharePanel url={URL_} text="Hello" title="Castles" />);
    fireEvent.click(screen.getByRole('button', { name: 'Share...' }));
    await waitFor(() => expect(share).toHaveBeenCalledWith({ title: 'Castles', text: 'Hello', url: URL_ }));
  });

  it('links X, LinkedIn, and Bluesky in a new tab, with no opener and no referrer', () => {
    render(<SharePanel url={URL_} text="Hello" title="Castles" />);
    const links = screen.getAllByRole('link');
    expect(links.map((a) => a.textContent)).toEqual(['Share on X', 'Share on LinkedIn', 'Share on Bluesky']);
    for (const a of links) {
      expect(a.getAttribute('target')).toBe('_blank');
      expect(a.getAttribute('rel')).toBe('noopener noreferrer');
      expect(a.getAttribute('aria-label')).toContain(TABLES.en.share_newTab);
    }
    expect(new URL(links[0]!.getAttribute('href')!).searchParams.get('url')).toBe(URL_);
  });

  it('without copy, leaves the link box out (the certificate has its own copy button)', () => {
    render(<SharePanel url={URL_} text="Hello" title="Castles" copy={false} />);
    expect(screen.queryByRole('button', { name: 'Copy Link' })).toBeNull();
    expect(screen.getAllByRole('link')).toHaveLength(3);
  });
});

describe('Share in a disc window', () => {
  it('View > Share... and the Share tool open the dialog with the canonical disc link and share text', async () => {
    const user = userEvent.setup();
    const section = castlesDisc.sections[1]!;
    render(<App sources={[...prebakedDiscs]} storage={memoryStorage()} search={`?disc=castles&section=${section.section_id}`} />);
    await user.click(screen.getByRole('menuitem', { name: 'View' }));
    await user.click(screen.getByRole('menuitem', { name: 'Share...' }));
    const dialog = screen.getByRole('dialog', { name: 'Share This Disc' });
    const url = (within(dialog).getByRole('textbox', { name: 'Link' }) as HTMLInputElement).value;
    expect(url.endsWith(`?disc=castles&section=${section.section_id}`)).toBe(true);
    const x = new URL(within(dialog).getByRole('link', { name: /Share on X/ }).getAttribute('href')!);
    expect(x.searchParams.get('text')).toBe(t('en', 'share_discText', { title: castlesDisc.title }));
    await user.click(within(dialog).getByRole('button', { name: 'OK' }));
    expect(screen.queryByRole('dialog', { name: 'Share This Disc' })).toBeNull();
    await user.click(demo('share-tool')!);
    expect(screen.getByRole('dialog', { name: 'Share This Disc' })).toBeTruthy();
  });
});

describe('Share on the Daily Victory Certificate', () => {
  it('a won daily run offers X, LinkedIn, and Bluesky with the score in the text', () => {
    const dungeon = castlesDisc.dungeons[0]!;
    const challengeUrl = 'https://example.test/' + challengeQuery('castles');
    render(
      <KeepMazeUI disc={castlesDisc} dungeon={dungeon} onOpenSection={() => {}} startDaily challengeUrl={challengeUrl} today={() => new Date(2026, 10, 23, 9, 30)} />,
    );
    for (const roomId of solveDungeon(dungeon).path.slice(1)) {
      const dest = dungeon.rooms.find((r) => r.room_id === roomId)!;
      fireEvent.click(within(document.querySelector('.keepmaze__exits') as HTMLElement).getByRole('button', { name: dest.name }));
      const q = castlesDisc.trivia.find((x) => x.prompt === document.querySelector('.keepmaze__prompt')!.textContent)!;
      fireEvent.click(screen.getByRole('button', { name: q.options[q.correct_index]! }));
    }
    const cert = screen.getByRole('region', { name: 'Victory Certificate' });
    const share = cert.querySelector('.certificate__share')!;
    const x = new URL(within(share as HTMLElement).getByRole('link', { name: /Share on X/ }).getAttribute('href')!);
    expect(x.searchParams.get('url')).toBe(challengeUrl);
    const scoreTerm = [...cert.querySelectorAll('dt')].find((dt) => dt.textContent === TABLES.en.km_score)!;
    const score = scoreTerm.nextElementSibling!.textContent!;
    expect(x.searchParams.get('text')).toContain(castlesDisc.title);
    expect(x.searchParams.get('text')).toMatch(/\d+ points/);
    expect(x.searchParams.get('text')).toContain(`with ${score} points`);
    // The certificate keeps its one Copy Challenge Link button; the share row adds no second copy button.
    expect(within(share as HTMLElement).queryByRole('button', { name: 'Copy Link' })).toBeNull();
  });
});

describe('Start > Install DiscLore \u201997', () => {
  it('appears only once the browser offers an install, prompts on click, and hides after appinstalled', async () => {
    const user = userEvent.setup();
    render(<App sources={[castlesDisc]} storage={memoryStorage()} />);
    await user.click(demo('start-button')!);
    expect(demo('install-app')).toBeNull();
    await user.keyboard('{Escape}');

    const event = new Event('beforeinstallprompt', { cancelable: true }) as Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
    event.prompt = vi.fn(() => Promise.resolve());
    event.userChoice = Promise.resolve({ outcome: 'dismissed' });
    act(() => void window.dispatchEvent(event));
    await user.click(demo('start-button')!);
    const item = screen.getByRole('menuitem', { name: "Install DiscLore '97" });
    expect(item.getAttribute('title')).toBe(TABLES.en.start_installTitle);
    await user.click(item);
    expect(event.prompt).toHaveBeenCalledTimes(1);
    // The browser allows one prompt per offer, so the item is gone afterwards.
    await user.click(demo('start-button')!);
    expect(demo('install-app')).toBeNull();
    await user.keyboard('{Escape}');

    act(() => void window.dispatchEvent(Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt: vi.fn(), userChoice: Promise.resolve({ outcome: 'dismissed' }) })));
    act(() => void window.dispatchEvent(new Event('appinstalled')));
    await user.click(demo('start-button')!);
    expect(demo('install-app')).toBeNull();
  });
});

describe('the in-app ReadMe', () => {
  it('documents Install, Share This Disc, its share options, and the &lang= topic links', async () => {
    const { README_TEXT } = await import('../../src/components/NotepadWindow');
    for (const needle of ["Install DiscLore '97", 'View > Share...', 'Share This Disc', 'Copy Link', 'share sheet', 'Share on X', 'Share on LinkedIn', 'Share on Bluesky', '&lang=', '?topic=Phare&lang=fr']) {
      expect(README_TEXT, needle).toContain(needle);
    }
    expect(README_TEXT).not.toMatch(/https?:|Encarta|MindMaze|Clippy/i);
  });
});

describe('the new labels in every language', () => {
  const KEYS: MessageKey[] = ['start_install', 'start_installTitle', 'menu_share', 'tool_share', 'share_title', 'share_linkLabel', 'share_copy', 'share_copied', 'share_manual', 'share_native', 'share_onX', 'share_onLinkedIn', 'share_onBluesky', 'share_newTab', 'share_discText', 'share_dailyText'];
  it('are translated in all 12 dictionaries, keep their placeholders, and name no tribute product', () => {
    for (const l of LOCALES) {
      for (const k of KEYS) {
        expect(TABLES[l][k]?.trim(), `${l}.${k}`).toBeTruthy();
        expect(TABLES[l][k], `${l}.${k}`).not.toMatch(/Encarta|MindMaze|Clippy|[<>]/i);
      }
      expect(t(l, 'share_discText', { title: 'ZZ' }), l).toContain('ZZ');
      expect(t(l, 'share_dailyText', { title: 'ZZ', score: 123 }), l).toMatch(/ZZ[\s\S]*123|123[\s\S]*ZZ/);
      if (l !== 'en') expect(TABLES[l].share_copy, l).not.toBe(TABLES.en.share_copy);
    }
  });
});
