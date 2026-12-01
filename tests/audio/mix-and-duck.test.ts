import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as audio from '../../src/audio/audio';
import {
  __setContextFactory,
  AMBIENCE_DUCK_FADE,
  AMBIENCE_LEVEL,
  isAmbienceOn,
  isAmbienceSuppressed,
  MASTER_LEVEL,
  setAmbienceSuppressed,
  setAudioEdition,
  setMuted,
  SFX_LEVEL,
  SFX_LOWPASS_HZ,
  SFX_LOWPASS_Q,
  SFX_MIN_ATTACK,
  startAmbience,
  stopAmbience,
} from '../../src/audio/audio';
import type { Theme } from '../../src/model/editions';

/** An AudioContext double that records every node, connection, value, and ramp. */
interface Param {
  name: string;
  value: number;
  sets: number[];
  ramps: { value: number; time: number }[];
}
interface GNode {
  kind: 'osc' | 'noise' | 'filter' | 'gain' | 'destination';
  type: string;
  out: GNode[];
  params: Record<string, Param>;
  started: boolean;
  stops: (number | undefined)[];
}
function graph() {
  const nodes: GNode[] = [];
  const make = (kind: GNode['kind'], names: string[], type = '') => {
    const n: GNode = { kind, type, out: [], params: {}, started: false, stops: [] };
    for (const name of names) n.params[name] = { name, value: 0, sets: [], ramps: [] };
    nodes.push(n);
    const api: Record<string, unknown> = {
      __node: n,
      connect(t: { __node?: GNode; __param?: Param }) {
        if (t.__node) n.out.push(t.__node);
      },
      disconnect() {},
      start() {
        n.started = true;
      },
      stop(when?: number) {
        n.stops.push(when);
      },
      onended: null,
      buffer: null,
      loop: false,
    };
    Object.defineProperty(api, 'type', { get: () => n.type, set: (v: string) => void (n.type = v) });
    for (const [name, p] of Object.entries(n.params)) {
      api[name] = {
        __param: p,
        get value() {
          return p.value;
        },
        set value(v: number) {
          p.value = v;
        },
        setValueAtTime(v: number) {
          p.sets.push(v);
          p.value = v;
        },
        linearRampToValueAtTime(v: number, time: number) {
          p.ramps.push({ value: v, time });
        },
        cancelScheduledValues() {},
      };
    }
    return api;
  };
  const destination = make('destination', []);
  const ctx = {
    state: 'running',
    currentTime: 0,
    sampleRate: 8000,
    destination,
    resume: () => Promise.resolve(),
    createGain: () => make('gain', ['gain']),
    createOscillator: () => make('osc', ['frequency'], 'sine'),
    createBufferSource: () => make('noise', []),
    createBiquadFilter: () => make('filter', ['frequency', 'Q'], 'lowpass'),
    createBuffer: (_c: number, len: number) => ({ getChannelData: () => new Float32Array(len) }),
  };
  const g = { nodes, factory: () => ctx as unknown as AudioContext };
  __setContextFactory(g.factory);
  return g;
}
type Graph = ReturnType<typeof graph>;
const master = (g: Graph) => g.nodes.find((n) => n.kind === 'gain' && n.out.some((t) => t.kind === 'destination'))!;
/** The effects bus: the gain at SFX_LEVEL that feeds the warm low-pass. */
const sfxBus = (g: Graph) => g.nodes.find((n) => n.kind === 'gain' && n.params.gain!.value === SFX_LEVEL && n.out[0]?.kind === 'filter')!;
/** The duck: the gain between the ambience bus and the master. */
const duck = (g: Graph) => g.nodes.find((n) => n.kind === 'gain' && n.out.length === 1 && n.out[0] === master(g))!;
/** Envelopes: per-voice gains that swell up from 0.0001. */
const envelopes = (g: Graph) => g.nodes.filter((n) => n.kind === 'gain' && n.params.gain!.sets[0] === 0.0001);
const ambienceBus = (g: Graph) =>
  g.nodes.find((n) => n.kind === 'gain' && n.params.gain!.sets[0]! < 0.001 && n.params.gain!.ramps.some((r) => r.value === AMBIENCE_LEVEL))!;

const EFFECTS = [
  'playSpinUp',
  'playClick',
  'playPageFlip',
  'playTorch',
  'playDoorUnlock',
  'playChime',
  'playSlideClick',
  'playBurnComplete',
  'playVictoryFanfare',
  'playLinerChime',
  'playEject',
  'playKonamiArpeggio',
  'playModemChirp',
  'playWoodKnock',
] as const;

beforeEach(() => setMuted(false));
afterEach(() => {
  stopAmbience();
  setAudioEdition('classic');
  setMuted(false);
  __setContextFactory(null);
});

describe('the softer effects bus', () => {
  it('sits under the master at a lower level, through a broad, gentle low-pass', () => {
    const g = graph();
    audio.playClick();
    const bus = sfxBus(g);
    expect(SFX_LEVEL).toBeLessThan(1);
    expect(MASTER_LEVEL * SFX_LEVEL).toBeLessThanOrEqual(0.16);
    const warm = bus.out[0]!;
    expect(warm.type).toBe('lowpass');
    expect(warm.params.frequency!.value).toBe(SFX_LOWPASS_HZ);
    expect(SFX_LOWPASS_HZ).toBeLessThanOrEqual(4000);
    expect(warm.params.Q!.value).toBe(SFX_LOWPASS_Q);
    expect(SFX_LOWPASS_Q).toBeLessThanOrEqual(0.71);
    expect(warm.out).toEqual([master(g)]);
  });

  it.each(EFFECTS)('%s plays only through the effects bus, never straight into the master', (name) => {
    const g = graph();
    (audio[name] as () => void)();
    const env = envelopes(g);
    expect(env.length).toBeGreaterThan(0);
    for (const e of env) expect(e.out).toEqual([sfxBus(g)]);
    expect(g.nodes.filter((n) => n.out.includes(master(g))).every((n) => n.kind === 'filter' || n === duck(g))).toBe(true);
  });

  it.each(EFFECTS)('%s has soft attacks, modest peaks, and no buzzing waveforms or high-pass hiss', (name) => {
    const g = graph();
    (audio[name] as () => void)();
    for (const e of envelopes(g)) {
      const [rise] = e.params.gain!.ramps;
      expect(rise!.value).toBeLessThanOrEqual(0.36);
    }
    for (const o of g.nodes.filter((n) => n.kind === 'osc')) expect(['sine', 'triangle']).toContain(o.type);
    expect(g.nodes.some((n) => n.kind === 'filter' && n.type === 'highpass')).toBe(false);
  });

  it('a click, a page flip, and a slide click stay warm: soft edges and no bright voices', () => {
    for (const name of ['playClick', 'playPageFlip', 'playSlideClick'] as const) {
      const g = graph();
      (audio[name] as () => void)();
      // Every voice starts at time 0 or later; a voice's rise takes at least SFX_MIN_ATTACK.
      for (const e of envelopes(g)) {
        const rise = e.params.gain!.ramps[0]!.time;
        expect(rise, name).toBeGreaterThanOrEqual(SFX_MIN_ATTACK);
      }
      for (const o of g.nodes.filter((n) => n.kind === 'osc' && n.started)) expect(o.params.frequency!.sets[0]!, name).toBeLessThanOrEqual(1300);
      for (const f of g.nodes.filter((n) => n.kind === 'filter' && n.params.frequency!.sets.length > 0)) expect(f.params.frequency!.sets[0]!, name).toBeLessThanOrEqual(2000);
    }
  });

  it('the disc spin-up has no sawtooth and tops out well under 1 kHz', () => {
    const g = graph();
    audio.playSpinUp();
    const oscs = g.nodes.filter((n) => n.kind === 'osc');
    expect(oscs.some((o) => o.type === 'sawtooth')).toBe(false);
    for (const o of oscs) for (const r of o.params.frequency!.ramps) expect(r.value).toBeLessThan(1000);
  });
});

describe('the ambience is audible and has its own edition colour', () => {
  it('reaches a clearly audible share of full scale, through the duck', () => {
    const g = graph();
    startAmbience('study');
    expect(MASTER_LEVEL * AMBIENCE_LEVEL).toBeGreaterThanOrEqual(0.12);
    expect(ambienceBus(g).out).toEqual([duck(g)]);
    expect(duck(g).params.gain!.value).toBe(1);
  });

  it.each<Theme>(['classic', 'haunted', 'christmas'])('%s adds its own layer, and no noise layer is high-passed', (edition) => {
    const g = graph();
    setAudioEdition(edition);
    startAmbience('study');
    expect(g.nodes.some((n) => n.kind === 'filter' && n.type === 'highpass')).toBe(false);
    const pitches = g.nodes.filter((n) => n.kind === 'osc' && n.started).map((n) => n.params.frequency!.sets[0]!);
    const signature = { classic: 82.41, haunted: 87.31, christmas: 196 }[edition];
    expect(pitches).toContain(signature);
  });
});

describe('setAmbienceSuppressed', () => {
  it('fades the ambience to silence and back, leaving Ambience On and the voices as they are', () => {
    const g = graph();
    startAmbience('castle');
    const d = duck(g);
    const voices = g.nodes.filter((n) => n.started);
    setAmbienceSuppressed(true);
    expect(isAmbienceSuppressed()).toBe(true);
    expect(d.params.gain!.ramps.slice(-1)[0]).toEqual({ value: 0, time: AMBIENCE_DUCK_FADE });
    expect(isAmbienceOn()).toBe(true);
    expect(voices.every((n) => n.stops.length === 0)).toBe(true);
    setAmbienceSuppressed(false);
    expect(isAmbienceSuppressed()).toBe(false);
    expect(d.params.gain!.ramps.slice(-1)[0]).toEqual({ value: 1, time: AMBIENCE_DUCK_FADE });
    expect(AMBIENCE_DUCK_FADE).toBeGreaterThan(0.2);
    expect(AMBIENCE_DUCK_FADE).toBeLessThanOrEqual(1.5);
  });

  it('only acts on a change, so repeated play events add no ramps', () => {
    const g = graph();
    startAmbience('study');
    setAmbienceSuppressed(true);
    setAmbienceSuppressed(true);
    expect(duck(g).params.gain!.ramps).toHaveLength(1);
  });

  it('stays silent while muted, and an ambience rebuilt under a playing clip starts at zero', () => {
    const g = graph();
    startAmbience('night');
    setAmbienceSuppressed(true);
    setMuted(true);
    const count = g.nodes.length;
    setAmbienceSuppressed(false);
    setAmbienceSuppressed(true);
    expect(g.nodes.length).toBe(count);
    setMuted(false);
    expect(ambienceBus(g)).toBeDefined();
    expect(duck(g).params.gain!.ramps.slice(-1)[0]?.value).toBe(0);
    setAmbienceSuppressed(false);
    expect(duck(g).params.gain!.ramps.slice(-1)[0]).toEqual({ value: 1, time: AMBIENCE_DUCK_FADE });
  });

  it('a clip that starts before any sound has played leaves the duck at zero when the context opens', () => {
    const g = graph();
    setAmbienceSuppressed(true);
    startAmbience('web');
    expect(duck(g).params.gain!.value).toBe(0);
  });

  it('never throws, with or without a working context', () => {
    __setContextFactory(() => {
      throw new Error('no audio');
    });
    expect(() => setAmbienceSuppressed(true)).not.toThrow();
    expect(() => setAmbienceSuppressed(false)).not.toThrow();
  });
});
