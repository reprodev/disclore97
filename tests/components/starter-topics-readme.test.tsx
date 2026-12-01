// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BurnDialog } from '../../src/components/BurnDialog';
import { BURN_PRESETS, STARTER_TOPICS } from '../../src/components/burnPresets';
import { README_TEXT } from '../../src/components/NotepadWindow';
import { LOCALES, t, TABLES } from '../../src/i18n';
import { LocaleContext } from '../../src/i18n/LocaleContext';
import type { FetchLike } from '../../src/adapters/types';
import type { DiscManifest } from '../../src/model/manifest';

afterEach(cleanup);

const ROOT = resolve(__dirname, '../..');
const offline: FetchLike = () => Promise.reject(new TypeError('offline'));
const starters = () => screen.queryByRole('group', { name: 'Try a starter topic:' });
const input = () => screen.getByRole('textbox') as HTMLTextAreaElement;

describe('Starter Topic chips in the Burn dialog', () => {
  it('offers four compact BevelButton chips beside the presets while the box is empty', () => {
    render(<BurnDialog onBurned={() => {}} onClose={() => {}} fetch={offline} minBurnMs={0} online={() => true} />);
    const group = starters()!;
    const chips = within(group).getAllByRole('button');
    expect(chips.map((b) => b.textContent)).toEqual([...STARTER_TOPICS]);
    expect(STARTER_TOPICS).toEqual(['Lighthouse', 'Apollo 11', 'Alan Turing', 'Bioluminescence', 'Plan 9 from Outer Space']);
    for (const c of chips) expect(c.className).toContain('bevel-button');
    // The presets and the Burn button are untouched.
    expect(screen.getByRole('list', { name: 'Presets' })).toBeTruthy();
    for (const p of BURN_PRESETS) expect(screen.getByRole('button', { name: p.label })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Burn' })).toBeTruthy();
  });

  it('one click fills the box with the topic and burns it', async () => {
    const user = userEvent.setup();
    const burned: DiscManifest[] = [];
    render(<BurnDialog onBurned={(m) => burned.push(m)} onClose={() => {}} fetch={offline} minBurnMs={0} online={() => true} />);
    await user.click(within(starters()!).getByRole('button', { name: 'Apollo 11' }));
    expect(input().value).toBe('Apollo 11');
    await waitFor(() => expect(burned).toHaveLength(1), { timeout: 4000 });
    expect(burned[0]!.title).toContain('Apollo 11');
  });

  it('stays beside a typed topic, and steps aside for a URL or Markdown', async () => {
    const user = userEvent.setup();
    render(<BurnDialog onBurned={() => {}} onClose={() => {}} fetch={offline} minBurnMs={0} online={() => true} />);
    await user.type(input(), 'Tide pools');
    expect(starters()).not.toBeNull();
    await user.clear(input());
    await user.type(input(), 'https://github.com/octocat/Hello-World');
    expect(starters()).toBeNull();
    await user.clear(input());
    expect(starters()).not.toBeNull();
  });

  it('chips are disabled while a burn is running', async () => {
    const user = userEvent.setup();
    const pending: FetchLike = (_u, init) =>
      new Promise((_res, rej) => init?.signal?.addEventListener('abort', () => rej(new DOMException('a', 'AbortError'))));
    render(<BurnDialog onBurned={() => {}} onClose={() => {}} fetch={pending} minBurnMs={0} online={() => true} />);
    await user.click(within(starters()!).getByRole('button', { name: 'Lighthouse' }));
    for (const c of within(starters()!).getAllByRole('button')) expect((c as HTMLButtonElement).disabled).toBe(true);
  });

  it('the label is translated in all 12 dictionaries', () => {
    for (const l of LOCALES) {
      expect(TABLES[l].burn_starters.trim(), l).not.toBe('');
      if (l !== 'en') expect(TABLES[l].burn_starters, l).not.toBe(TABLES.en.burn_starters);
    }
    render(
      <LocaleContext.Provider value="ar">
        <BurnDialog onBurned={() => {}} onClose={() => {}} fetch={offline} minBurnMs={0} online={() => true} />
      </LocaleContext.Provider>,
    );
    expect(screen.getByRole('group', { name: t('ar', 'burn_starters') })).toBeTruthy();
  });

  it('the chip styles follow the design rules', () => {
    const css = readFileSync(resolve(ROOT, 'src/styles/burn.css'), 'utf8');
    const block = css.slice(css.indexOf('.burn-starters {'));
    expect(block).not.toMatch(/#[0-9a-f]{3,8}\b|gradient\(|border-radius:\s*[1-9]/i);
    expect(block).toContain('flex-wrap: wrap');
  });
});

describe('the in-app ReadMe', () => {
  it('describes the current app', () => {
    for (const needle of [
      'Wikipedia Language list',
      'There are 14 to choose from',
      'Swedish, and Turkish',
      'Start > Settings > Language...',
      '12 languages',
      'Arabic runs from right to left',
      'Display Properties',
      'six wallpapers: Edition Default, Classic Teal, Midnight Slate, 1997 Crosshatch Tile, Parchment Desk, and Blueprint Grid',
      'Study Mastery',
      'Continue Studying',
      'Daily Challenge',
      '?disc=<disc id>&view=keepmaze&daily=1',
      'Copy Challenge Link',
      'Jewel-Case Booklet',
      'Disc Assistant',
      'Help > Disc Assistant',
      'Export Study Progress (.json)...',
      'Import Study Progress (.json)...',
      'Working offline',
      'ever answered from the saved copy',
      'A topic burn without one gives you the offline outline',
      'Starter topics',
    ]) {
      expect(README_TEXT, needle).toContain(needle);
    }
  });

  it('no longer says topics come from English Wikipedia only, and holds no absolute URLs', () => {
    expect(README_TEXT).not.toContain('English Wikipedia');
    expect(README_TEXT).not.toMatch(/https?:/);
  });

  it('names the same wallpapers and starter topics as the app', async () => {
    const { WALLPAPERS } = await import('../../src/model/wallpapers');
    for (const w of WALLPAPERS) expect(README_TEXT).toContain(w.name);
    for (const s of STARTER_TOPICS) expect(README_TEXT).toContain(s);
  });
});

describe('the new Kiro hook and agent', () => {
  it('compiler-template-guard.json matches the hook schema and runs real test files', () => {
    const hook = JSON.parse(readFileSync(resolve(ROOT, '.kiro/hooks/compiler-template-guard.json'), 'utf8')) as {
      version: string;
      hooks: { name: string; trigger: string; description: string; matcher: string; action: { type: string; command: string; timeout: number } }[];
    };
    expect(hook.version).toBe('v1');
    expect(hook.hooks).toHaveLength(1);
    const h = hook.hooks[0]!;
    expect(h.trigger).toBe('PostFileSave');
    expect(h.matcher).toBe('(^|[\\\\/])src[\\\\/]model[\\\\/]compile[\\\\/]');
    expect(h.name.trim()).not.toBe('');
    expect(h.description.trim()).not.toBe('');
    const re = new RegExp(h.matcher);
    for (const yes of ['src/model/compile/templates.ts', 'C:\\repo\\src\\model\\compile\\sections.ts']) expect(re.test(yes), yes).toBe(true);
    for (const no of ['src/model/compiler.ts', 'src/model/languages.ts', 'tests/compiler/x.ts']) expect(re.test(no), no).toBe(false);
    expect(h.action.type).toBe('command');
    expect(h.action.command.startsWith('npx vitest --run ')).toBe(true);
    for (const file of h.action.command.split(' ').filter((p) => p.endsWith('.test.ts'))) {
      expect(existsSync(resolve(ROOT, file)), file).toBe(true);
    }
    expect(h.action.timeout).toBeGreaterThan(0);
  });

  it('pwa-and-offline-auditor.md matches the agent schema and can never write or build', () => {
    const text = readFileSync(resolve(ROOT, '.kiro/agents/pwa-and-offline-auditor.md'), 'utf8').replace(/\r\n/g, '\n');
    expect(text.startsWith('---\n')).toBe(true);
    const front = text.slice(4, text.indexOf('\n---', 4));
    expect(front).toContain('name: pwa-and-offline-auditor');
    expect(front).toMatch(/^description: \S/m);
    expect(front).toContain('tools: ["read", "shell"]');
    expect(front).toContain('includeMcpJson: false');
    expect(front).toMatch(/capability: fs_write\n\s+match: \["\*\*"\]\n\s+effect: deny/);
    expect(front).toMatch(/"npm run build\*"[^\]]*\]\n\s+effect: deny/);
    for (const git of ['git add *', 'git commit *', 'git push *', 'git reset *']) expect(front).toContain(`"${git}"`);
    for (const f of ['public/sw.js', 'public/manifest.webmanifest', 'src/pwa.ts', 'src/library/progress.ts']) {
      expect(front, f).toContain(`file://${f}`);
      expect(existsSync(resolve(ROOT, f)), f).toBe(true);
    }
    const body = text.slice(text.indexOf('\n---', 4) + 4);
    for (const rule of ['/api/*', 'content type', 'Export/Import Study Progress']) expect(body, rule).toContain(rule);
  });
});
