/**
 * The source notes for the Language Starter Packs: one short original study note per non-English
 * shell language, all on the same plain topic (lighthouses), written in that language.
 *
 * Nothing in the app imports this file, so it is never in a bundle. `tests/packs/build-packs.test.ts`
 * compiles each note with compileDisc(source, { language }) and writes the result to
 * `public/packs/<code>.json` (`npm run packs`). A normal test run fails if a committed pack no longer
 * matches its note, or no longer passes loadDisc.
 */
import type { PackLanguage } from '../adapters/starterPacks';
import type { ExtractedSource } from '../model/compiler';

interface PackNote {
  title: string;
  /** Five headings, so the compiler adds no filler section. */
  headings: [string, string, string, string, string];
  /** One paragraph per heading, in the same order. */
  paragraphs: [string, string, string, string, string];
  /** The source line shown in the article attribution, in the pack's language. */
  source: string;
}

const NOTES: Readonly<Record<PackLanguage, PackNote>> = {
  fr: {
    title: 'Les phares',
    headings: ['Qu’est-ce qu’un phare', 'Les signaux lumineux', 'La lentille de Fresnel', 'Les gardiens de phare', 'Les phares aujourd’hui'],
    paragraphs: [
      'Un phare est une tour munie d’une lumière puissante qui guide les navires la nuit.',
      'Chaque phare a son propre rythme d’éclats, ce qui permet aux marins de le reconnaître.',
      'La lentille de Fresnel, mise au point en France en 1822, concentre la lumière grâce à des anneaux de prismes de verre.',
      'Autrefois, des gardiens vivaient au phare : ils entretenaient la lampe et nettoyaient la lentille chaque jour.',
      'Aujourd’hui, la plupart des phares sont automatisés, et beaucoup d’anciennes tours sont devenues des musées.',
    ],
    source: 'Disque de démarrage DiscLore',
  },
  de: {
    title: 'Leuchttürme',
    headings: ['Was ist ein Leuchtturm', 'Die Kennung', 'Die Fresnel-Linse', 'Leuchtturmwärter', 'Leuchttürme heute'],
    paragraphs: [
      'Ein Leuchtturm ist ein Turm mit einem starken Licht, das Schiffen nachts den Weg weist.',
      'Jeder Leuchtturm hat eine eigene Folge von Blitzen, die Kennung, an der Seeleute ihn erkennen.',
      'Die Fresnel-Linse wurde 1822 in Frankreich entwickelt und bündelt das Licht mit Ringen aus Glasprismen.',
      'Früher lebten Leuchtturmwärter am Turm, hielten die Lampe in Gang und putzten jeden Tag die Linse.',
      'Heute arbeiten die meisten Leuchttürme automatisch, und viele alte Türme sind Museen.',
    ],
    source: 'DiscLore-Startdisc',
  },
  es: {
    title: 'Los faros',
    headings: ['Qué es un faro', 'Las señales de luz', 'La lente de Fresnel', 'Los fareros', 'Los faros hoy'],
    paragraphs: [
      'Un faro es una torre con una luz potente que guía a los barcos durante la noche.',
      'Cada faro tiene su propio ritmo de destellos, así los marinos pueden reconocerlo.',
      'La lente de Fresnel, creada en Francia en 1822, concentra la luz con anillos de prismas de vidrio.',
      'Antes, los fareros vivían en el faro, mantenían la lámpara encendida y limpiaban la lente cada día.',
      'Hoy casi todos los faros funcionan de forma automática y muchas torres antiguas son museos.',
    ],
    source: 'Disco de inicio de DiscLore',
  },
  it: {
    title: 'I fari',
    headings: ['Che cos’è un faro', 'I segnali luminosi', 'La lente di Fresnel', 'I guardiani del faro', 'I fari oggi'],
    paragraphs: [
      'Un faro è una torre con una luce potente che guida le navi durante la notte.',
      'Ogni faro ha un proprio ritmo di lampi, così i marinai possono riconoscerlo.',
      'La lente di Fresnel, ideata in Francia nel 1822, concentra la luce con anelli di prismi di vetro.',
      'Un tempo i guardiani vivevano nel faro, tenevano accesa la lampada e pulivano la lente ogni giorno.',
      'Oggi quasi tutti i fari sono automatici e molte vecchie torri sono diventate musei.',
    ],
    source: 'Disco iniziale DiscLore',
  },
  pt: {
    title: 'Faróis',
    headings: ['O que é um farol', 'Os sinais de luz', 'A lente de Fresnel', 'Os faroleiros', 'Os faróis hoje'],
    paragraphs: [
      'Um farol é uma torre com uma luz forte que orienta os navios durante a noite.',
      'Cada farol tem seu próprio ritmo de lampejos, e assim os navegantes conseguem reconhecê-lo.',
      'A lente de Fresnel, criada na França em 1822, concentra a luz com anéis de prismas de vidro.',
      'Antigamente, os faroleiros moravam no farol, mantinham a lâmpada acesa e limpavam a lente todos os dias.',
      'Hoje quase todos os faróis são automáticos, e muitas torres antigas viraram museus.',
    ],
    source: 'Disco inicial do DiscLore',
  },
  nl: {
    title: 'Vuurtorens',
    headings: ['Wat is een vuurtoren', 'Het lichtkarakter', 'De fresnellens', 'Vuurtorenwachters', 'Vuurtorens nu'],
    paragraphs: [
      'Een vuurtoren is een toren met een sterk licht dat schepen ’s nachts de weg wijst.',
      'Elke vuurtoren heeft een eigen ritme van flitsen, zodat zeelieden hem kunnen herkennen.',
      'De fresnellens werd in 1822 in Frankrijk ontwikkeld en bundelt het licht met ringen van glazen prisma’s.',
      'Vroeger woonden vuurtorenwachters bij de toren, hielden de lamp brandend en poetsten elke dag de lens.',
      'Tegenwoordig werken de meeste vuurtorens automatisch, en veel oude torens zijn nu museum.',
    ],
    source: 'DiscLore-startschijf',
  },
  pl: {
    title: 'Latarnie morskie',
    headings: ['Czym jest latarnia morska', 'Sygnały świetlne', 'Soczewka Fresnela', 'Latarnicy', 'Latarnie dzisiaj'],
    paragraphs: [
      'Latarnia morska to wieża z silnym światłem, które nocą prowadzi statki.',
      'Każda latarnia ma własny rytm błysków, dzięki któremu żeglarze mogą ją rozpoznać.',
      'Soczewka Fresnela, opracowana we Francji w 1822 roku, skupia światło za pomocą pierścieni ze szklanych pryzmatów.',
      'Dawniej latarnicy mieszkali przy latarni, dbali o lampę i codziennie czyścili soczewkę.',
      'Dziś większość latarni działa automatycznie, a wiele dawnych wież stało się muzeami.',
    ],
    source: 'Płyta startowa DiscLore',
  },
  ja: {
    title: '灯台',
    headings: ['灯台とは', '光り方の違い', 'フレネルレンズ', '灯台守', '現在の灯台'],
    paragraphs: [
      '灯台は、夜の海で船を導く強い光を備えた塔です。',
      '灯台ごとに光の点滅の仕方が決まっていて、船乗りはそれで灯台を見分けます。',
      'フレネルレンズは1822年にフランスで考案され、ガラスのプリズムの輪で光を遠くまで届けます。',
      'かつては灯台守が灯台に住み、灯りを保ち、毎日レンズを磨いていました。',
      '現在ではほとんどの灯台が自動化され、古い灯台の多くは博物館になっています。',
    ],
    source: 'DiscLore スターター ディスク',
  },
  ko: {
    title: '등대',
    headings: ['등대란 무엇인가', '불빛 신호', '프레넬 렌즈', '등대지기', '오늘날의 등대'],
    paragraphs: [
      '등대는 밤바다에서 배를 안내하는 강한 불빛을 갖춘 탑입니다.',
      '등대마다 고유한 깜박임 방식이 있어서 선원들은 그것으로 등대를 구별합니다.',
      '프레넬 렌즈는 1822년 프랑스에서 고안되었으며, 유리 프리즘 고리로 빛을 멀리까지 보냅니다.',
      '예전에는 등대지기가 등대에 살면서 불을 지키고 매일 렌즈를 닦았습니다.',
      '오늘날 대부분의 등대는 자동으로 운영되며, 오래된 등대 중 상당수는 박물관이 되었습니다.',
    ],
    source: 'DiscLore 시작 디스크',
  },
  zh: {
    title: '灯塔',
    headings: ['什么是灯塔', '灯光信号', '菲涅耳透镜', '灯塔看守人', '今天的灯塔'],
    paragraphs: [
      '灯塔是一种装有强光的塔，在夜间为船只指引方向。',
      '每座灯塔都有自己的闪光节奏，水手可以据此认出它。',
      '菲涅耳透镜于1822年在法国设计出来，利用一圈圈玻璃棱镜把光送得很远。',
      '过去，灯塔看守人住在灯塔里，负责照看灯火，每天擦拭透镜。',
      '如今大多数灯塔已实现自动化，许多旧灯塔成了博物馆。',
    ],
    source: 'DiscLore 入门光盘',
  },
  ar: {
    title: 'المنارات',
    headings: ['ما هي المنارة', 'إشارات الضوء', 'عدسة فرينل', 'حرّاس المنارات', 'المنارات اليوم'],
    paragraphs: [
      'المنارة برج مزوّد بضوء قوي يرشد السفن في الليل.',
      'لكل منارة نمط خاص من الومضات، فيتعرّف عليها البحّارة من خلاله.',
      'صُمّمت عدسة فرينل في فرنسا عام 1822، وهي تجمع الضوء بحلقات من المناشير الزجاجية.',
      'في الماضي كان حرّاس المنارات يقيمون فيها، فيحافظون على الضوء وينظّفون العدسة كل يوم.',
      'تعمل معظم المنارات اليوم تلقائيًا، وتحوّل كثير من الأبراج القديمة إلى متاحف.',
    ],
    source: 'قرص البداية من DiscLore',
  },
};

/** The source for one pack, ready for compileDisc(source, { language: code }). */
export function packSource(code: PackLanguage): ExtractedSource {
  const n = NOTES[code];
  return { title: n.title, headings: [...n.headings], paragraphs: [...n.paragraphs], metadata: { kind: 'markdown', source: n.source } };
}
