/**
 * Writes the Language Starter Packs. `npm run packs` runs this file with -u, which writes
 * public/packs/<code>.json from src/packs/sources.ts. A normal run fails when a committed pack no
 * longer matches its source, byte for byte.
 */
import { describe, expect, it } from 'vitest';
import { PACK_LANGUAGES } from '../../src/adapters/starterPacks';
import { compileDisc } from '../../src/model/compiler';
import { packSource } from '../../src/packs/sources';

describe('public/packs', () => {
  it.each(PACK_LANGUAGES.map((c) => [c]))('%s.json is the compiled source, byte for byte', async (code) => {
    await expect(JSON.stringify(compileDisc(packSource(code), { language: code })) + '\n').toMatchFileSnapshot(`../../public/packs/${code}.json`);
  });
});
