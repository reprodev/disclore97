import type { WikiLanguage } from '../model/languages';
import { parseInput } from '../model/sourceInput';

export type BurnPreset = {
  id: string;
  label: string;
  text: string;
  kind: 'github' | 'topic';
};

export const BURN_PRESETS: readonly BurnPreset[] = [
  {
    id: 'repo-hello-world',
    label: 'GitHub: octocat/Hello-World',
    text: 'https://github.com/octocat/Hello-World',
    kind: 'github',
  },
  {
    id: 'repo-react',
    label: 'GitHub: facebook/react',
    text: 'https://github.com/facebook/react',
    kind: 'github',
  },
  {
    id: 'topic-lighthouses',
    label: 'Topic: Lighthouses',
    text: 'Lighthouses and the keepers who tended their lamps',
    kind: 'topic',
  },
  {
    id: 'topic-tide-pools',
    label: 'Topic: Tide pools',
    text: 'Life in tide pools along a rocky shore',
    kind: 'topic',
  },
];

/** True when every preset parses to its declared kind. */
export function presetsAreValid(): boolean {
  return BURN_PRESETS.every((p) => {
    const r = parseInput(p.text);
    return r.ok && r.kind === p.kind;
  });
}

/**
 * One-click Wikipedia starter topics, shown in the Burn dialog while the box is empty or holds a topic.
 * Plan 9 from Outer Space is the video demo: its article embeds the public-domain film as a .webm clip.
 */
export const STARTER_TOPICS: readonly string[] = ['Lighthouse', 'Apollo 11', 'Alan Turing', 'Bioluminescence', 'Plan 9 from Outer Space'];

/**
 * The starter topics for each Wikipedia language: well-known article titles on that Wikipedia, so a
 * chip burns an article in the language the dialog is set to. English has five chips.
 */
export const STARTER_TOPICS_BY_LANGUAGE: Readonly<Record<WikiLanguage, readonly string[]>> = {
  en: STARTER_TOPICS,
  fr: ['Phare', 'Apollo 11', 'Marie Curie'],
  de: ['Leuchtturm', 'Apollo 11', 'Johannes Gutenberg'],
  es: ['Faro', 'Apolo 11', 'Miguel de Cervantes'],
  it: ['Faro', 'Apollo 11', 'Leonardo da Vinci'],
  pt: ['Farol', 'Apollo 11', 'Santos Dumont'],
  nl: ['Vuurtoren', 'Apollo 11', 'Vincent van Gogh'],
  pl: ['Latarnia morska', 'Apollo 11', 'Maria Skłodowska-Curie'],
  ja: ['灯台', 'アポロ11号', '葛飾北斎'],
  ko: ['등대', '아폴로 11호', '세종대왕'],
  zh: ['灯塔', '阿波罗11号', '万里长城'],
  ar: ['منارة', 'أبولو 11', 'ابن سينا'],
  sv: ['Fyr', 'Apollo 11', 'Carl von Linné'],
  tr: ['Deniz feneri', 'Apollo 11', 'Mimar Sinan'],
};
