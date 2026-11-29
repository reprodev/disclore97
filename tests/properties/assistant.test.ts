import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { assistantTip, MAX_QUOTED_QUERY, quoteQuery } from '../../src/model/assistant';
import type { AssistantContext } from '../../src/model/assistant';

const arbContext: fc.Arbitrary<AssistantContext> = fc.record({
  view: fc.constantFrom('home' as const, 'keepmaze' as const, 'other' as const),
  burnedCount: fc.nat({ max: 20 }),
  canContinue: fc.boolean(),
  noMatchQuery: fc.option(fc.string({ maxLength: 60 }), { nil: null }),
  wrongDoor: fc.boolean(),
});

describe('Disc Assistant tip rules (properties)', () => {
  it('never speaks on an ordinary disc page', () => {
    fc.assert(
      fc.property(arbContext, (ctx) => {
        expect(assistantTip({ ...ctx, view: 'other' })).toBeNull();
      }),
    );
  });

  it('in KeepMaze, speaks only after a wrong door, and only about it', () => {
    fc.assert(
      fc.property(arbContext, (ctx) => {
        const tip = assistantTip({ ...ctx, view: 'keepmaze' });
        expect(tip).toBe(ctx.wrongDoor ? 'wrongDoor' : null);
      }),
    );
  });

  it('on Home always gives a tip, and a non-blank missed search wins', () => {
    fc.assert(
      fc.property(arbContext, (ctx) => {
        const tip = assistantTip({ ...ctx, view: 'home' });
        expect(tip).not.toBeNull();
        expect(tip).not.toBe('wrongDoor');
        if (ctx.noMatchQuery !== null && ctx.noMatchQuery.trim() !== '') expect(tip).toBe('noMatch');
        else if (ctx.canContinue) expect(tip).toBe('welcomeBack');
        else expect(tip).toBe(ctx.burnedCount === 0 ? 'burnFirst' : 'burnMore');
      }),
    );
  });

  it('quotes any search as one trimmed line of at most MAX_QUOTED_QUERY characters', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 200 }), (q) => {
        const out = quoteQuery(q);
        expect(out.length).toBeLessThanOrEqual(MAX_QUOTED_QUERY);
        expect(out).not.toMatch(/[\r\n\t]/);
        expect(out).toBe(out.trim());
      }),
    );
  });
});
