// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { BOOT_MESSAGES, BootSplash } from '../../src/components/BootSplash';
import { LOCALES, t } from '../../src/i18n';
import { LocaleContext } from '../../src/i18n/LocaleContext';

afterEach(cleanup);

const specs = () => Array.from(document.querySelectorAll('.boot-specs__row')).map((r) => [r.querySelector('dt')!.textContent, r.querySelector('dd')!.textContent]);

describe('boot splash strings', () => {
  it('English keeps the original wording and adds no lang or dir', () => {
    expect(['boot_msg1', 'boot_msg2', 'boot_msg3', 'boot_msg4'].map((k) => t('en', k as 'boot_msg1'))).toEqual([...BOOT_MESSAGES]);
    const { container } = render(<BootSplash onDone={() => {}} />);
    expect(container.querySelector('.boot-seal')!.textContent).toBe('KeepMaze Engine \u2022 Procedural Audio');
    expect(specs()).toEqual([
      ['Audio:', 'Procedural WebAudio'],
      ['Atlas:', 'Interactive SVG'],
      ['Maze:', 'BFS Verified'],
      ['Drive:', 'D: CD-ROM, 4x'],
    ]);
    expect(screen.getByRole('status').textContent).toBe(BOOT_MESSAGES[0]);
    expect(container.querySelector('.boot-plaque__hint')!.textContent).toBe('Click or press Enter to continue');
    expect(screen.getByRole('button', { name: 'Skip' })).toBeTruthy();
    expect(container.querySelectorAll('[lang], [dir]')).toHaveLength(0);
  });

  it('a German splash is translated throughout and marks its language', () => {
    const { container } = render(
      <LocaleContext.Provider value="de">
        <BootSplash onDone={() => {}} />
      </LocaleContext.Provider>,
    );
    expect(container.querySelector('.boot-splash')!.getAttribute('lang')).toBe('de');
    expect(container.querySelector('.boot-seal')!.textContent).toBe('KeepMaze-Engine \u2022 Prozeduraler Klang');
    expect(specs()[3]).toEqual(['Laufwerk:', 'D: CD-ROM, 4-fach']);
    expect(screen.getByRole('status').textContent).toBe('CD-ROM-Laufwerk 4-fach (D:) wird erkannt...');
    expect(container.querySelector('.boot-plaque__hint')!.textContent).toBe('Klicke oder drücke die Eingabetaste, um fortzufahren');
    expect(screen.getByRole('button', { name: 'Überspringen' })).toBeTruthy();
  });

  it('an Arabic splash runs right to left, and every language translates the hint and Skip', () => {
    const { container } = render(
      <LocaleContext.Provider value="ar">
        <BootSplash onDone={() => {}} />
      </LocaleContext.Provider>,
    );
    expect(container.querySelector('.boot-splash')!.getAttribute('dir')).toBe('rtl');
    for (const l of LOCALES.filter((x) => x !== 'en')) {
      expect(t(l, 'boot_hint'), l).not.toBe(t('en', 'boot_hint'));
      expect(t(l, 'boot_skip'), l).not.toBe(t('en', 'boot_skip'));
      expect(t(l, 'boot_msg4'), l).not.toBe(t('en', 'boot_msg4'));
    }
  });
});
