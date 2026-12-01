// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../src/App';
import { MediaGallery } from '../../src/components/MediaGallery';
import { MediaReel } from '../../src/components/MediaReel';
import { MediaViewerModal } from '../../src/components/MediaViewerModal';
import { StartMenu } from '../../src/components/StartMenu';
import { castlesDisc } from '../../src/discs/castles';
import { LOCALES, t, TABLES } from '../../src/i18n';
import type { Locale, MessageKey } from '../../src/i18n';
import { LocaleContext } from '../../src/i18n/LocaleContext';
import type { StorageLike } from '../../src/library/discLibrary';
import type { DiscManifest, MediaItem } from '../../src/model/manifest';
import { projectStar, STAR_NEAR, starfield3d, stepStar } from '../../src/model/easterEggs';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function memoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    key: (i: number) => [...map.keys()][i] ?? null,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  } as StorageLike;
}

const css = (f: string) => readFileSync(resolve(__dirname, '../../src/styles', f), 'utf8');
const ruleOf = (src: string, selector: string) => {
  const at = src.indexOf(`${selector} {`);
  expect(at, selector).toBeGreaterThanOrEqual(0);
  return src.slice(at, src.indexOf('}', at));
};
/** The body of the first `@media` block whose query starts with `query`. */
const mediaBlock = (src: string, query: string) => {
  const at = src.indexOf(`@media ${query}`);
  expect(at, query).toBeGreaterThanOrEqual(0);
  let depth = 0;
  const open = src.indexOf('{', at);
  for (let i = open; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) return src.slice(open + 1, i);
  }
  throw new Error('unbalanced');
};

describe('Start menu flyouts: layout rules', () => {
  const taskbar = css('taskbar.css');

  it('fly out beside their row on the inline end, so they go right, and left in Arabic', () => {
    const sub = ruleOf(taskbar, '.startmenu__sub');
    expect(sub).toMatch(/position:\s*absolute/);
    expect(sub).toMatch(/inset-inline-start:\s*100%/);
    expect(sub).toMatch(/max-block-size:\s*calc\(100dvh - 48px\)/);
    expect(sub).toMatch(/overflow-y:\s*auto/);
    expect(sub).not.toMatch(/(^|[\s;{])(left|right|top|bottom):/);
    // A raised Win95 menu of its own, token-coloured.
    expect(sub).toMatch(/border-color:\s*var\(--color-bevel-hi\) var\(--color-bevel-edge\)/);
    // Each row is the flyout's positioning box.
    expect(taskbar).toMatch(/\.startmenu__group,\s*\.startmenu__row\s*\{\s*position:\s*relative;/);
  });

  it('a long disc list scrolls inside the flyout', () => {
    const list = ruleOf(taskbar, '.startmenu__list');
    expect(list).toMatch(/max-block-size:/);
    expect(list).toMatch(/overflow-y:\s*auto/);
  });

  it('on a phone of 480px or less, a flyout opens inline and the menu scrolls inside the screen', () => {
    const narrow = mediaBlock(taskbar, '(max-width: 480px)');
    expect(ruleOf(narrow, '.startmenu__sub')).toMatch(/position:\s*static/);
    expect(ruleOf(narrow, '.startmenu__items')).toMatch(/overflow-y:\s*auto/);
    expect(ruleOf(narrow, '.startmenu')).toMatch(/max-inline-size:\s*calc\(100vw - 4px\)/);
  });

  it('uses no hex colours, rounded corners, or blur', () => {
    expect(taskbar).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(taskbar).not.toMatch(/blur\(|gradient\(/);
  });
});

describe('Start menu flyouts: behaviour', () => {
  const discs: DiscManifest[] = Array.from({ length: 30 }, (_, i) => ({ ...castlesDisc, disc_id: `d${i}`, title: `Disc ${i + 1}` }));

  it('lists every mounted disc inside the Discs flyout, above Burn and Mount', () => {
    render(<StartMenu discs={discs} onOpenDisc={() => {}} onCloseAll={() => {}} onClose={() => {}} onBurnNew={() => {}} onMountImage={() => {}} />);
    fireEvent.click(screen.getByRole('menuitem', { name: /^Discs/ }));
    const sub = screen.getByRole('menu', { name: 'Discs' });
    const list = within(sub).getByRole('group', { name: 'Mounted Discs' });
    expect(list.className).toBe('startmenu__list');
    expect(within(list).getAllByRole('menuitem')).toHaveLength(30);
    const items = within(sub).getAllByRole('menuitem').map((m) => m.textContent);
    expect(items.slice(-2)).toEqual(['Burn New CD-R Disc...', 'Mount Disc Image (.json)...']);
  });

  it('opening a flyout with the keyboard moves the focus into it, and one flyout replaces another', () => {
    render(<StartMenu discs={discs.slice(0, 2)} onOpenDisc={() => {}} onCloseAll={() => {}} onClose={() => {}} onOpenDictionary={() => {}} />);
    const study = screen.getByRole('menuitem', { name: /^Study Tools/ });
    study.focus();
    fireEvent.keyDown(study, { key: 'ArrowRight' });
    const sub = screen.getByRole('menu', { name: 'Study Tools' });
    expect(document.activeElement).toBe(within(sub).getByRole('menuitem', { name: 'Dictionary...' }));
    fireEvent.click(screen.getByRole('menuitem', { name: /^Settings/ }));
    expect(screen.queryByRole('menu', { name: 'Study Tools' })).toBeNull();
    expect(screen.getByRole('menu', { name: 'Settings' })).toBeTruthy();
  });

  it('Install sits with About and Replay only while the browser offers it, and the main list stays short', () => {
    const { rerender } = render(<StartMenu discs={[]} onOpenDisc={() => {}} onCloseAll={() => {}} onClose={() => {}} />);
    const rows = () => [...document.querySelectorAll('.startmenu__items > div > [role^="menuitem"]')].map((b) => b.textContent);
    expect(rows()).not.toContain("Install DiscLore '97");
    rerender(<StartMenu discs={[]} onOpenDisc={() => {}} onCloseAll={() => {}} onClose={() => {}} onInstallApp={() => {}} />);
    expect(rows()).toEqual(['Discs\u25BA', 'Study Tools\u25BA', 'Settings\u25BA', 'About / ReadMe.txt', 'Replay Intro Splash', "Install DiscLore '97", 'Close All Windows']);
    expect(rows().length).toBeLessThanOrEqual(8);
  });
});

describe('Display Properties: Test Starfield', () => {
  it('runs the screensaver over the dialog, and any key brings the dialog back', async () => {
    const user = userEvent.setup();
    render(<App sources={[castlesDisc]} storage={memoryStorage()} />);
    await user.click(screen.getByRole('button', { name: 'Start menu' }));
    await user.click(screen.getByRole('menuitem', { name: /^Settings/ }));
    await user.click(screen.getByRole('menuitem', { name: 'Display Properties...' }));
    const test = screen.getByRole('button', { name: 'Test Starfield' });
    expect(test.getAttribute('data-demo')).toBe('test-starfield');
    await user.click(test);
    expect(screen.getByRole('dialog', { name: /Starfield screensaver/ })).toBeTruthy();
    await user.keyboard('x');
    expect(screen.queryByRole('dialog', { name: /Starfield screensaver/ })).toBeNull();
    expect(screen.getByRole('dialog', { name: 'Display Properties' })).toBeTruthy();
  });
});

describe('the 3D starfield model', () => {
  it('starts deterministic, centred, and spread through depth', () => {
    const a = starfield3d();
    expect(a).toEqual(starfield3d());
    expect(a).toHaveLength(160);
    for (const s of a) {
      expect(Math.abs(s.x)).toBeLessThanOrEqual(1);
      expect(Math.abs(s.y)).toBeLessThanOrEqual(1);
      expect(s.z).toBeGreaterThan(STAR_NEAR);
      expect(s.z).toBeLessThanOrEqual(1);
    }
    const depths = a.map((s) => s.z);
    expect(Math.max(...depths) - Math.min(...depths)).toBeGreaterThan(0.8);
  });

  it('projects at (x/z, y/z) around the centre: nearer is further out, bigger, and brighter', () => {
    const far = projectStar({ x: 0.4, y: -0.2, z: 1 });
    const near = projectStar({ x: 0.4, y: -0.2, z: 0.5 });
    expect(far.cx).toBeCloseTo(50 + 0.4 * 25, 2);
    expect(near.cx).toBeCloseTo(50 + 0.8 * 25, 2);
    expect(near.cy).toBeLessThan(far.cy);
    expect(near.r).toBeGreaterThan(far.r);
    expect(near.opacity).toBeGreaterThan(far.opacity);
  });

  it('steps toward the viewer, and a star that flies past starts again far away on a new path', () => {
    const s = { x: 0.1, y: 0.2, z: 0.5 };
    expect(stepStar(s, 1 / 60).z).toBeLessThan(0.5);
    expect(stepStar(s, 0)).toEqual(s);
    const past = stepStar({ x: 0.1, y: 0.2, z: 0.05 }, 0.1);
    expect(past).toEqual({ x: -0.2, y: 0.1, z: 1 });
    // A huge frame gap (a background tab) cannot teleport the field.
    expect(stepStar(s, 10).z).toBeGreaterThan(0.4);
  });
});

describe('Media Viewer and Gallery strings', () => {
  const at = (path: string) => ['https:', '', 'upload.wikimedia.org', path].join('/');
  const media: MediaItem[] = [
    { url: at('a.jpg'), caption: 'A' },
    { url: at('b.jpg'), caption: 'B' },
  ];
  const KEYS: MessageKey[] = [
    'start_discs',
    'start_study',
    'start_settings',
    'start_shortcuts',
    'dp_testStarfield',
    'media_prev',
    'media_next',
    'media_loadingPicture',
    'media_viewerTitle',
    'media_galleryCount_one',
    'media_galleryCount_other',
  ];

  it('are in all 12 dictionaries, keep their placeholders, and name no tribute product', () => {
    expect(LOCALES).toHaveLength(12);
    for (const l of LOCALES) {
      for (const k of KEYS) {
        expect(TABLES[l][k]?.trim(), `${l}.${k}`).toBeTruthy();
        expect(TABLES[l][k], `${l}.${k}`).not.toMatch(/Encarta|MindMaze|Clippy|[<>]/i);
      }
      expect(t(l, 'media_viewerTitle', { title: 'ZZ' }), l).toContain('ZZ');
      for (const k of ['media_galleryCount_one', 'media_galleryCount_other'] as const) {
        const out = t(l, k, { n: 7, title: 'ZZ' });
        expect(out, `${l}.${k}`).toContain('7');
        expect(out, `${l}.${k}`).toContain('ZZ');
      }
    }
  });

  it('render in the shell language: German reel and viewer, Arabic gallery', () => {
    const shell = (locale: Locale, node: React.ReactNode) => render(<LocaleContext.Provider value={locale}>{node}</LocaleContext.Provider>);
    shell('de', <MediaReel media={media} fallback={(c) => <div>{c}</div>} title="Burgen" />);
    expect(screen.getByRole('button', { name: TABLES.de.media_prev })).toBeTruthy();
    expect(screen.getByRole('button', { name: TABLES.de.media_next })).toBeTruthy();
    expect(screen.getByText(TABLES.de.media_loadingPicture)).toBeTruthy();
    cleanup();
    shell(
      'de',
      <MediaViewerModal
        title="Burgen"
        media={media}
        index={0}
        broken={new Set()}
        loaded={new Set()}
        fallback={(c) => <div>{c}</div>}
        onStep={() => {}}
        onSelect={() => {}}
        onLoad={() => {}}
        onError={() => {}}
        onClose={() => {}}
      />,
    );
    expect(screen.getByRole('dialog', { name: t('de', 'media_viewerTitle', { title: 'Burgen' }) })).toBeTruthy();
    cleanup();
    shell('ar', <MediaGallery disc={{ ...castlesDisc, media }} onOpenSection={() => {}} />);
    expect(screen.getByText(t('ar', 'media_galleryCount_other', { n: 2, title: castlesDisc.title }))).toBeTruthy();
  });

  it('English keeps its wording', () => {
    expect(t('en', 'media_viewerTitle', { title: 'X' })).toBe('Picture Viewer \u2014 X');
    expect(t('en', 'media_galleryCount_one', { n: 1, title: 'X' })).toBe('1 item on X. Choose one to open it.');
    expect([TABLES.en.media_prev, TABLES.en.media_next, TABLES.en.media_loadingPicture]).toEqual(['Prev', 'Next', 'Loading picture...']);
  });
});
