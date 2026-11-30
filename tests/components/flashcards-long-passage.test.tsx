// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { FlashcardsView } from '../../src/components/FlashcardsView';
import { compileDisc } from '../../src/model/compiler';
import type { ExtractedSource } from '../../src/model/compiler';
import type { DeckState } from '../../src/model/flashcards';
import { buildFlashcards } from '../../src/model/flashcards';

const LEAD =
  'The lighthouse at the harbour mouth was rebuilt in stone after the great storm, and for a century its keepers climbed one hundred and twelve steps each evening to light the lamp before dusk.';

const source: ExtractedSource = {
  title: 'Harbour Lights',
  headings: ['History', 'Optics', 'Keepers', 'Today'],
  paragraphs: [
    `${LEAD} It still stands today.`,
    'The Fresnel lens of 1822 made the light visible far out to sea and saved a great deal of fuel.',
    'Keepers tended the lamps through long winter nights and logged every passing ship in a book.',
    'Many lighthouses are automated today, and some have become small museums by the shore.',
  ],
  metadata: { kind: 'topic', source: 'Topic: Harbour Lights' },
};

afterEach(cleanup);

describe('FlashcardsView with a long passage prompt', () => {
  it('shows the whole quoted sentence on the card, with no cut marker', () => {
    expect(LEAD.length).toBeGreaterThan(100);
    const disc = compileDisc(source);
    const cards = buildFlashcards(disc);
    const card = cards.find((c) => c.kind === 'trivia' && c.front.includes(LEAD));
    expect(card, 'a passage card quotes the long lead sentence').toBeDefined();
    let deck: DeckState = { queue: [card!.id], mastered: [], flipped: false };
    const view = render(
      <FlashcardsView disc={disc} deck={deck} onDeck={(d) => (deck = d)} onOpenSection={() => undefined} />,
    );
    const text = view.container.querySelector('.flashcards__text')!;
    expect(text.textContent).toBe(card!.front);
    expect(text.textContent).toContain(LEAD);
    expect(text.textContent).not.toContain('\u2026');
    act(() => void fireEvent.click(screen.getByRole('button', { name: /flip/i })));
    view.rerender(<FlashcardsView disc={disc} deck={deck} onDeck={(d) => (deck = d)} onOpenSection={() => undefined} />);
    expect(view.container.querySelector('.flashcards__text')!.textContent).toBe(card!.back);
  });
});
