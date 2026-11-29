// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { App } from '../../src/App';
import { DidYouKnow } from '../../src/components/DidYouKnow';
import { discMeta } from '../../src/components/ExpansionPackList';
import { StatusBar } from '../../src/components/StatusBar';
import { castlesDisc } from '../../src/discs/castles';
import { retroDisc } from '../../src/discs/retro';
import { t } from '../../src/i18n';
import { LocaleContext } from '../../src/i18n/LocaleContext';
import { createDiscLibrary, type StorageLike } from '../../src/library/discLibrary';
import { LOCALE_KEY } from '../../src/library/locale';
import { compileDisc } from '../../src/model/compiler';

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

afterEach(cleanup);

describe('Home shell strings', () => {
  it('a French shell translates the masthead, How It Works, Pinpointer, card counts, and the pack count', () => {
    const { container } = render(<App sources={[castlesDisc, retroDisc]} storage={memoryStorage({ [LOCALE_KEY]: 'fr' })} />);
    expect(container.querySelector('.home-hero__eyebrow')!.textContent).toBe('Encyclopédie multimédia \u2022 Édition 1997');
    expect(container.querySelector('.home-hero__tag')!.textContent).toBe('encyclopédie');
    expect(container.querySelector('.home-hero__badge')!.textContent).toBe('D: CD-ROM monté \u2022 Audio procédural');
    const how = container.querySelector('.home-info__list')!.textContent!;
    for (const k of ['home_how1_term', 'home_how1_text', 'home_how2_term', 'home_how2_text', 'home_how3_term', 'home_how3_text'] as const) {
      expect(how).toContain(t('fr', k));
    }
    const box = screen.getByRole('combobox', { name: new RegExp(t('fr', 'pin_label')) }) as HTMLInputElement;
    expect(box.placeholder).toBe('Rechercher dans tous les disques...');
    expect(box.getAttribute('aria-label')).toBe('Localisateur \u2014 Rechercher dans tous les disques...');
    expect(container.querySelector('.pack-card__meta')!.textContent).toMatch(/^\d+ sections \u2022 1 schéma \u2022 \d+ questions \u2022 1 donjon$/);
    expect(screen.getByRole('group', { name: t('fr', 'home_statusLabel') }).textContent).toContain('2 packs d’extension prêts');
  });

  it('the eyebrow follows the edition in the shell language', () => {
    const { container } = render(<App sources={[castlesDisc]} storage={memoryStorage({ [LOCALE_KEY]: 'de', 'disclore97.theme': 'haunted' })} />);
    expect(container.querySelector('.home-hero__eyebrow')!.textContent).toBe('Multimedia-Lexikon \u2022 Spukausgabe');
    expect(screen.getByRole('group', { name: t('de', 'home_statusLabel') }).textContent).toContain('1 Erweiterungspaket bereit');
  });

  it('translates Save .json and Eject on a burned disc card, with their tooltips', () => {
    const storage = memoryStorage({ [LOCALE_KEY]: 'es' });
    const burned = compileDisc({ title: 'Faros', headings: ['Historia'], paragraphs: ['Los faros guían a los barcos por la noche desde hace siglos.', 'Hoy muchos están automatizados.'], metadata: { kind: 'topic', source: 'Topic: Faros' } });
    createDiscLibrary(storage).save(burned);
    render(<App sources={[castlesDisc]} storage={storage} />);
    const save = screen.getByRole('button', { name: 'Guardar .json' });
    expect(save.getAttribute('title')).toBe(`Guardar «${burned.title}» como imagen de disco .json`);
    const eject = screen.getByRole('button', { name: 'Expulsar' });
    expect(eject.getAttribute('title')).toBe(`Expulsar «${burned.title}» de la biblioteca`);
  });

  it('English card counts read exactly as before, and other languages use their own counting', () => {
    expect(discMeta(castlesDisc)).toBe(`${castlesDisc.sections.length} sections \u2022 1 diagram \u2022 ${castlesDisc.trivia.length} trivia \u2022 1 dungeon`);
    const tr = (lang: string) => (k: Parameters<typeof t>[1], v?: Record<string, string | number>) => t(lang, k, v);
    expect(discMeta(castlesDisc, tr('pl'))).toBe(`Sekcje: ${castlesDisc.sections.length} \u2022 Diagramy: 1 \u2022 Pytania: ${castlesDisc.trivia.length} \u2022 Lochy: 1`);
    expect(discMeta(castlesDisc, tr('ja'))).toBe(`セクション ${castlesDisc.sections.length} \u2022 図解 1 \u2022 クイズ ${castlesDisc.trivia.length} \u2022 ダンジョン 1`);
  });
});

describe('Did You Know?', () => {
  const renderIn = (locale: string, discs = [castlesDisc]) =>
    render(
      <LocaleContext.Provider value={locale as never}>
        <DidYouKnow discs={discs} onOpenSection={() => {}} random={() => 0} />
      </LocaleContext.Provider>,
    );

  it('translates the title, buttons, and the attribution around the cited article', () => {
    renderIn('fr');
    const box = screen.getByRole('region', { name: 'Le saviez-vous ?' });
    expect(within(box).getByRole('heading', { level: 2 }).textContent).toBe('Le saviez-vous ?');
    expect(within(box).getByRole('button', { name: 'Fait suivant' })).toBeTruthy();
    expect(within(box).getByRole('button', { name: 'Ouvrir l’article' })).toBeTruthy();
    const source = box.querySelector('.spotlight__source')!;
    const cite = source.querySelector('cite')!.textContent!;
    expect(source.textContent).toBe(`Extrait de ${cite} dans ${castlesDisc.title}`);
  });

  it('keeps the cited article where the language puts it (Japanese names the disc first)', () => {
    renderIn('ja');
    const source = document.querySelector('.spotlight__source')!;
    const cite = source.querySelector('cite')!.textContent!;
    expect(source.textContent).toBe(`${castlesDisc.title} の ${cite} より`);
    expect(source.firstChild!.textContent).toBe(`${castlesDisc.title} の `);
  });

  it('an English shell reads exactly as before, with no lang or dir on the fact', () => {
    renderIn('en');
    const source = document.querySelector('.spotlight__source')!;
    expect(source.textContent).toMatch(/^From .+ in DiscLore '97: Ancient Castles & Keeps$/);
    expect(document.querySelector('.spotlight__fact')!.hasAttribute('dir')).toBe(false);
  });

  it('the fact keeps its own disc language and direction: an Arabic fact in an English shell reads right to left', () => {
    renderIn('en', [{ ...castlesDisc, language: 'ar' }]);
    const fact = document.querySelector('.spotlight__fact')!;
    expect(fact.getAttribute('lang')).toBe('ar');
    expect(fact.getAttribute('dir')).toBe('rtl');
    expect(document.querySelector('.spotlight__source cite')!.getAttribute('dir')).toBe('rtl');
    cleanup();
    renderIn('ar');
    expect(document.querySelector('.spotlight__fact')!.getAttribute('dir')).toBe('ltr');
  });
});

describe('StatusBar', () => {
  it('translates the CD-ROM panel, and English is unchanged', () => {
    const { container } = render(
      <LocaleContext.Provider value="it">
        <StatusBar discTitle="Castelli" viewLabel="Contents" />
      </LocaleContext.Provider>,
    );
    const cd = container.querySelector('.status-bar__panel--cd')!;
    expect(cd.textContent).toBe('Unità CD-ROM: Lettura 4xPronto');
    cleanup();
    const en = render(<StatusBar discTitle="Castles" viewLabel="Contents" />);
    expect(en.container.querySelector('.status-bar__panel--cd')!.textContent).toBe('CD-ROM: Reading 4xReady');
  });
});
