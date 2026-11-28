/**
 * The disc compiler's generated wording in every Wikipedia language a disc can be burned in: trivia
 * prompts and filler options, KeepMaze room names and descriptions, the dungeon title, and the
 * diagram title. Pure data: no imports beyond types, no DOM, no clock, no randomness.
 *
 * English is the original wording, character for character, so English discs compile exactly as
 * before. Every language has the same number of distractors and room descriptions, so the seeded
 * streams draw the same numbers and the disc's structure is identical in every language.
 *
 * Room names avoid the English scene keywords the KeepMaze viewport matches on (hall, gate, tower,
 * and so on), so a translated room never lands on the wrong scene by accident.
 */
import type { WikiLanguage } from '../languages';
import type { SourceKind } from '../source';

export interface CompileTemplates {
  /** Trivia, statement form: which sentence appears in this article. */
  statementPrompt: (title: string) => string;
  /** Trivia, passage form: which article contains this passage. */
  passagePrompt: (snippet: string) => string;
  /** Option text when a section has no title. */
  untitled: string;
  /** Eight original false statements that fill out an option list. */
  distractors: readonly string[];
  /** Six room descriptions, each quoting the linked article title. */
  roomDescriptions: readonly ((title: string) => string)[];
  entrance: (discTitle: string) => string;
  throne: (discTitle: string) => string;
  hall: (sectionTitle: string) => string;
  /** The dungeon's title. */
  keep: (discTitle: string) => string;
  /** The diagram title for each source kind's scene. */
  diagram: Readonly<Record<SourceKind, (discTitle: string) => string>>;
}

const en: CompileTemplates = {
  statementPrompt: (t) => `Which statement appears in the article "${t}"?`,
  passagePrompt: (s) => `Which article contains this passage: "${s}"?`,
  untitled: 'Untitled',
  distractors: [
    'It is a recipe for baking bread.',
    'It lists the rules of a chess opening.',
    'It describes how to knit a woolen scarf.',
    'It is a timetable for a night train.',
    'It explains how to repot a cactus.',
    'It is a forecast for tomorrow\u2019s weather.',
    'It gives directions to a lighthouse on the coast.',
    'It is a shopping list for a picnic.',
  ],
  roomDescriptions: [
    (t) => `Torches light a room that holds the article "${t}".`,
    (t) => `Dusty shelves here are stacked with scrolls about "${t}".`,
    (t) => `A carved plaque on the wall reads "${t}" in faded gold letters.`,
    (t) => `Your footsteps echo in a chamber devoted to "${t}".`,
    (t) => `A cold draft carries a whisper of "${t}" through the stones.`,
    (t) => `Banners hang from the ceiling, each one stitched with the words "${t}".`,
  ],
  entrance: (d) => `Entrance: ${d}`,
  throne: (d) => `Throne Room of ${d}`,
  hall: (t) => `Hall of ${t}`,
  keep: (d) => `Keep of ${d}`,
  diagram: {
    github: (t) => `Architecture Blueprint of ${t}`,
    webpage: (t) => `Site Map of ${t}`,
    markdown: (t) => `Outline of ${t}`,
    topic: (t) => `Concept Chart of ${t}`,
  },
};

const fr: CompileTemplates = {
  statementPrompt: (t) => `Quelle affirmation figure dans l’article « ${t} » ?`,
  passagePrompt: (s) => `Quel article contient ce passage : « ${s} » ?`,
  untitled: 'Sans titre',
  distractors: [
    'C’est une recette de pain maison.',
    'Il énumère les règles d’une ouverture aux échecs.',
    'Il explique comment tricoter une écharpe en laine.',
    'C’est l’horaire d’un train de nuit.',
    'Il explique comment rempoter un cactus.',
    'C’est la météo de demain.',
    'Il indique le chemin d’un phare sur la côte.',
    'C’est une liste de courses pour un pique-nique.',
  ],
  roomDescriptions: [
    (t) => `Des torches éclairent une salle qui abrite l’article « ${t} ».`,
    (t) => `Des étagères poussiéreuses croulent sous les rouleaux sur « ${t} ».`,
    (t) => `Une plaque gravée au mur porte les mots « ${t} » en lettres d’or fanées.`,
    (t) => `Vos pas résonnent dans une salle dédiée à « ${t} ».`,
    (t) => `Un courant d’air froid murmure « ${t} » entre les pierres.`,
    (t) => `Des bannières pendent du plafond, brodées des mots « ${t} ».`,
  ],
  entrance: (d) => `Entrée : ${d}`,
  throne: (d) => `Salle du trône : ${d}`,
  hall: (t) => `Salle « ${t} »`,
  keep: (d) => `Donjon de ${d}`,
  diagram: {
    github: (t) => `Plan d’architecture de ${t}`,
    webpage: (t) => `Plan du site de ${t}`,
    markdown: (t) => `Plan de ${t}`,
    topic: (t) => `Carte conceptuelle de ${t}`,
  },
};

const de: CompileTemplates = {
  statementPrompt: (t) => `Welche Aussage steht im Artikel „${t}“?`,
  passagePrompt: (s) => `Welcher Artikel enthält diese Stelle: „${s}“?`,
  untitled: 'Ohne Titel',
  distractors: [
    'Es ist ein Rezept zum Brotbacken.',
    'Es listet die Regeln einer Schacheröffnung auf.',
    'Es beschreibt, wie man einen Wollschal strickt.',
    'Es ist ein Fahrplan für einen Nachtzug.',
    'Es erklärt, wie man einen Kaktus umtopft.',
    'Es ist die Wettervorhersage für morgen.',
    'Es beschreibt den Weg zu einem Leuchtturm an der Küste.',
    'Es ist ein Einkaufszettel für ein Picknick.',
  ],
  roomDescriptions: [
    (t) => `Fackeln erhellen einen Raum, der den Artikel „${t}“ birgt.`,
    (t) => `Staubige Regale sind voller Schriftrollen über „${t}“.`,
    (t) => `Eine geschnitzte Tafel an der Wand trägt in verblichenem Gold die Worte „${t}“.`,
    (t) => `Deine Schritte hallen in einer Kammer, die „${t}“ gewidmet ist.`,
    (t) => `Ein kalter Luftzug trägt ein Flüstern von „${t}“ durch die Steine.`,
    (t) => `Von der Decke hängen Banner, jedes mit den Worten „${t}“ bestickt.`,
  ],
  entrance: (d) => `Eingang: ${d}`,
  throne: (d) => `Thronsaal: ${d}`,
  hall: (t) => `Saal: ${t}`,
  keep: (d) => `Festung: ${d}`,
  diagram: {
    github: (t) => `Architekturplan: ${t}`,
    webpage: (t) => `Seitenübersicht: ${t}`,
    markdown: (t) => `Gliederung: ${t}`,
    topic: (t) => `Begriffskarte: ${t}`,
  },
};

const es: CompileTemplates = {
  statementPrompt: (t) => `¿Qué afirmación aparece en el artículo «${t}»?`,
  passagePrompt: (s) => `¿Qué artículo contiene este pasaje: «${s}»?`,
  untitled: 'Sin título',
  distractors: [
    'Es una receta para hornear pan.',
    'Enumera las reglas de una apertura de ajedrez.',
    'Describe cómo tejer una bufanda de lana.',
    'Es el horario de un tren nocturno.',
    'Explica cómo trasplantar un cactus.',
    'Es el pronóstico del tiempo para mañana.',
    'Indica cómo llegar a un faro de la costa.',
    'Es una lista de la compra para un pícnic.',
  ],
  roomDescriptions: [
    (t) => `Las antorchas iluminan una sala que guarda el artículo «${t}».`,
    (t) => `Estantes polvorientos rebosan de pergaminos sobre «${t}».`,
    (t) => `Una placa tallada en el muro dice «${t}» en letras de oro desvaído.`,
    (t) => `Tus pasos resuenan en una cámara dedicada a «${t}».`,
    (t) => `Una corriente fría lleva un susurro de «${t}» entre las piedras.`,
    (t) => `Del techo cuelgan estandartes bordados con las palabras «${t}».`,
  ],
  entrance: (d) => `Entrada: ${d}`,
  throne: (d) => `Sala del trono: ${d}`,
  hall: (t) => `Sala: ${t}`,
  keep: (d) => `Fortaleza de ${d}`,
  diagram: {
    github: (t) => `Plano de arquitectura de ${t}`,
    webpage: (t) => `Mapa del sitio de ${t}`,
    markdown: (t) => `Esquema de ${t}`,
    topic: (t) => `Mapa conceptual de ${t}`,
  },
};

const it: CompileTemplates = {
  statementPrompt: (t) => `Quale affermazione compare nella voce «${t}»?`,
  passagePrompt: (s) => `Quale voce contiene questo passo: «${s}»?`,
  untitled: 'Senza titolo',
  distractors: [
    'È una ricetta per fare il pane.',
    'Elenca le regole di un’apertura di scacchi.',
    'Spiega come lavorare a maglia una sciarpa di lana.',
    'È l’orario di un treno notturno.',
    'Spiega come rinvasare un cactus.',
    'È il meteo di domani.',
    'Indica la strada per un faro sulla costa.',
    'È una lista della spesa per un picnic.',
  ],
  roomDescriptions: [
    (t) => `Le torce illuminano una sala che custodisce la voce «${t}».`,
    (t) => `Scaffali polverosi traboccano di pergamene su «${t}».`,
    (t) => `Una targa incisa sul muro reca la scritta «${t}» in lettere d’oro sbiadite.`,
    (t) => `I tuoi passi echeggiano in una stanza dedicata a «${t}».`,
    (t) => `Una corrente fredda porta un sussurro di «${t}» tra le pietre.`,
    (t) => `Stendardi pendono dal soffitto, ricamati con le parole «${t}».`,
  ],
  entrance: (d) => `Ingresso: ${d}`,
  throne: (d) => `Sala del trono: ${d}`,
  hall: (t) => `Sala: ${t}`,
  keep: (d) => `Rocca di ${d}`,
  diagram: {
    github: (t) => `Progetto architettonico di ${t}`,
    webpage: (t) => `Mappa del sito di ${t}`,
    markdown: (t) => `Schema di ${t}`,
    topic: (t) => `Mappa concettuale di ${t}`,
  },
};

const pt: CompileTemplates = {
  statementPrompt: (t) => `Qual afirmação aparece no artigo «${t}»?`,
  passagePrompt: (s) => `Qual artigo contém este trecho: «${s}»?`,
  untitled: 'Sem título',
  distractors: [
    'É uma receita para fazer pão.',
    'Lista as regras de uma abertura de xadrez.',
    'Explica como tricotar um cachecol de lã.',
    'É o horário de um trem noturno.',
    'Explica como replantar um cacto.',
    'É a previsão do tempo para amanhã.',
    'Indica o caminho para um farol no litoral.',
    'É uma lista de compras para um piquenique.',
  ],
  roomDescriptions: [
    (t) => `Tochas iluminam uma sala que guarda o artigo «${t}».`,
    (t) => `Prateleiras empoeiradas estão cheias de pergaminhos sobre «${t}».`,
    (t) => `Uma placa entalhada na parede diz «${t}» em letras de ouro desbotadas.`,
    (t) => `Seus passos ecoam numa sala dedicada a «${t}».`,
    (t) => `Uma corrente de ar frio leva um sussurro de «${t}» pelas pedras.`,
    (t) => `Estandartes pendem do teto, bordados com as palavras «${t}».`,
  ],
  entrance: (d) => `Entrada: ${d}`,
  throne: (d) => `Sala do trono: ${d}`,
  hall: (t) => `Sala: ${t}`,
  keep: (d) => `Fortaleza de ${d}`,
  diagram: {
    github: (t) => `Planta arquitetônica de ${t}`,
    webpage: (t) => `Mapa do site de ${t}`,
    markdown: (t) => `Esboço de ${t}`,
    topic: (t) => `Mapa conceitual de ${t}`,
  },
};

const nl: CompileTemplates = {
  statementPrompt: (t) => `Welke bewering staat in het artikel ‘${t}’?`,
  passagePrompt: (s) => `Welk artikel bevat deze passage: ‘${s}’?`,
  untitled: 'Zonder titel',
  distractors: [
    'Het is een recept om brood te bakken.',
    'Het somt de regels van een schaakopening op.',
    'Het beschrijft hoe je een wollen sjaal breit.',
    'Het is een dienstregeling voor een nachttrein.',
    'Het legt uit hoe je een cactus verpot.',
    'Het is de weersverwachting voor morgen.',
    'Het wijst de weg naar een vuurtoren aan de kust.',
    'Het is een boodschappenlijst voor een picknick.',
  ],
  roomDescriptions: [
    (t) => `Fakkels verlichten een zaal waarin het artikel ‘${t}’ ligt.`,
    (t) => `Stoffige planken staan vol rollen over ‘${t}’.`,
    (t) => `Op een gegraveerd bord aan de muur staat ‘${t}’ in verbleekte gouden letters.`,
    (t) => `Je voetstappen echoën in een kamer gewijd aan ‘${t}’.`,
    (t) => `Een koude tocht draagt een fluistering van ‘${t}’ door de stenen.`,
    (t) => `Banieren hangen van het plafond, elk geborduurd met de woorden ‘${t}’.`,
  ],
  entrance: (d) => `Ingang: ${d}`,
  throne: (d) => `Troonzaal: ${d}`,
  hall: (t) => `Zaal: ${t}`,
  keep: (d) => `Burcht ${d}`,
  diagram: {
    github: (t) => `Architectuurplan van ${t}`,
    webpage: (t) => `Sitemap van ${t}`,
    markdown: (t) => `Overzicht van ${t}`,
    topic: (t) => `Begrippenkaart van ${t}`,
  },
};

const pl: CompileTemplates = {
  statementPrompt: (t) => `Które stwierdzenie występuje w artykule „${t}”?`,
  passagePrompt: (s) => `Który artykuł zawiera ten fragment: „${s}”?`,
  untitled: 'Bez tytułu',
  distractors: [
    'To przepis na domowy chleb.',
    'Wymienia zasady otwarcia szachowego.',
    'Opisuje, jak zrobić na drutach wełniany szalik.',
    'To rozkład jazdy nocnego pociągu.',
    'Wyjaśnia, jak przesadzić kaktusa.',
    'To prognoza pogody na jutro.',
    'Wskazuje drogę do latarni morskiej na wybrzeżu.',
    'To lista zakupów na piknik.',
  ],
  roomDescriptions: [
    (t) => `Pochodnie oświetlają salę, w której spoczywa artykuł „${t}”.`,
    (t) => `Zakurzone półki uginają się od zwojów o „${t}”.`,
    (t) => `Rzeźbiona tablica na ścianie głosi „${t}” wyblakłymi złotymi literami.`,
    (t) => `Twoje kroki odbijają się echem w komnacie poświęconej „${t}”.`,
    (t) => `Zimny przeciąg niesie szept „${t}” między kamieniami.`,
    (t) => `Z sufitu zwisają chorągwie wyszyte słowami „${t}”.`,
  ],
  entrance: (d) => `Wejście: ${d}`,
  throne: (d) => `Sala tronowa: ${d}`,
  hall: (t) => `Sala: ${t}`,
  keep: (d) => `Twierdza: ${d}`,
  diagram: {
    github: (t) => `Plan architektury: ${t}`,
    webpage: (t) => `Mapa witryny: ${t}`,
    markdown: (t) => `Zarys: ${t}`,
    topic: (t) => `Mapa pojęć: ${t}`,
  },
};

const ja: CompileTemplates = {
  statementPrompt: (t) => `記事「${t}」に書かれている内容はどれですか？`,
  passagePrompt: (s) => `次の一節を含む記事はどれですか：「${s}」`,
  untitled: 'タイトルなし',
  distractors: [
    'パンの焼き方のレシピです。',
    'チェスの序盤の定跡を並べたものです。',
    '毛糸のマフラーの編み方の説明です。',
    '夜行列車の時刻表です。',
    'サボテンの植え替え方の説明です。',
    '明日の天気予報です。',
    '海辺の灯台への道案内です。',
    'ピクニックの買い物リストです。',
  ],
  roomDescriptions: [
    (t) => `たいまつが記事「${t}」を収めた部屋を照らしている。`,
    (t) => `ほこりをかぶった棚に「${t}」の巻物が積まれている。`,
    (t) => `壁の彫刻板に、色あせた金文字で「${t}」と刻まれている。`,
    (t) => `「${t}」にささげられた部屋に足音が響く。`,
    (t) => `冷たいすきま風が石の間から「${t}」とささやく。`,
    (t) => `天井から下がる旗には、どれも「${t}」の文字が刺しゅうされている。`,
  ],
  entrance: (d) => `入口：${d}`,
  throne: (d) => `玉座の間：${d}`,
  hall: (t) => `広間：${t}`,
  keep: (d) => `${d}の城塞`,
  diagram: {
    github: (t) => `${t}の設計図`,
    webpage: (t) => `${t}のサイトマップ`,
    markdown: (t) => `${t}のアウトライン`,
    topic: (t) => `${t}の概念図`,
  },
};

const ko: CompileTemplates = {
  statementPrompt: (t) => `‘${t}’ 문서에 나오는 설명은 무엇입니까?`,
  passagePrompt: (s) => `다음 구절이 들어 있는 문서는 무엇입니까: “${s}”?`,
  untitled: '제목 없음',
  distractors: [
    '빵 굽는 요리법이다.',
    '체스 오프닝 규칙을 나열한다.',
    '털실 목도리 뜨는 법을 설명한다.',
    '야간열차 시간표이다.',
    '선인장 분갈이 방법을 설명한다.',
    '내일 날씨 예보이다.',
    '해안 등대로 가는 길을 안내한다.',
    '소풍 장보기 목록이다.',
  ],
  roomDescriptions: [
    (t) => `횃불이 ‘${t}’ 문서를 간직한 방을 비춘다.`,
    (t) => `먼지 쌓인 선반에 ‘${t}’에 관한 두루마리가 쌓여 있다.`,
    (t) => `벽의 조각 명판에 바랜 금빛 글씨로 ‘${t}’라고 새겨져 있다.`,
    (t) => `‘${t}’에 바쳐진 방에 발소리가 울린다.`,
    (t) => `차가운 바람이 돌 사이로 ‘${t}’라고 속삭인다.`,
    (t) => `천장에 걸린 깃발마다 ‘${t}’라는 글자가 수놓여 있다.`,
  ],
  entrance: (d) => `입구: ${d}`,
  throne: (d) => `왕좌의 방: ${d}`,
  hall: (t) => `전당: ${t}`,
  keep: (d) => `${d} 성채`,
  diagram: {
    github: (t) => `${t} 설계도`,
    webpage: (t) => `${t} 사이트맵`,
    markdown: (t) => `${t} 개요`,
    topic: (t) => `${t} 개념도`,
  },
};

const zh: CompileTemplates = {
  statementPrompt: (t) => `哪项陈述出现在条目“${t}”中？`,
  passagePrompt: (s) => `哪个条目包含这段文字：“${s}”？`,
  untitled: '无标题',
  distractors: [
    '这是一份烤面包的食谱。',
    '它列出了一种国际象棋开局的规则。',
    '它介绍了如何编织羊毛围巾。',
    '这是一列夜车的时刻表。',
    '它说明了如何给仙人掌换盆。',
    '这是明天的天气预报。',
    '它指明了去海边灯塔的路。',
    '这是一份野餐购物清单。',
  ],
  roomDescriptions: [
    (t) => `火把照亮了一间收藏着条目“${t}”的房间。`,
    (t) => `积满灰尘的书架上堆满了关于“${t}”的卷轴。`,
    (t) => `墙上的雕刻铭牌用褪色的金字写着“${t}”。`,
    (t) => `你的脚步声在一间献给“${t}”的厅室里回响。`,
    (t) => `一阵寒风在石缝间低语着“${t}”。`,
    (t) => `天花板上垂下的旗帜都绣着“${t}”几个字。`,
  ],
  entrance: (d) => `入口：${d}`,
  throne: (d) => `王座厅：${d}`,
  hall: (t) => `厅堂：${t}`,
  keep: (d) => `${d}城堡`,
  diagram: {
    github: (t) => `${t}架构蓝图`,
    webpage: (t) => `${t}网站地图`,
    markdown: (t) => `${t}大纲`,
    topic: (t) => `${t}概念图`,
  },
};

const ar: CompileTemplates = {
  statementPrompt: (t) => `أي عبارة وردت في مقالة «${t}»؟`,
  passagePrompt: (s) => `أي مقالة تحتوي على هذا المقطع: «${s}»؟`,
  untitled: 'بلا عنوان',
  distractors: [
    'إنها وصفة لخبز الخبز.',
    'تسرد قواعد افتتاحية في الشطرنج.',
    'تشرح كيفية حياكة وشاح من الصوف.',
    'إنها جدول مواعيد قطار ليلي.',
    'تشرح كيفية نقل صبار إلى أصيص جديد.',
    'إنها نشرة الطقس للغد.',
    'تصف الطريق إلى منارة على الساحل.',
    'إنها قائمة مشتريات لنزهة.',
  ],
  roomDescriptions: [
    (t) => `تضيء المشاعل غرفة تحفظ مقالة «${t}».`,
    (t) => `رفوف مغبرة مكدسة بلفائف عن «${t}».`,
    (t) => `لوحة منقوشة على الجدار تحمل «${t}» بحروف ذهبية باهتة.`,
    (t) => `تتردد خطواتك في قاعة مخصصة لـ«${t}».`,
    (t) => `تيار بارد يحمل همسًا عن «${t}» بين الحجارة.`,
    (t) => `رايات تتدلى من السقف، كل منها مطرّز بالكلمات «${t}».`,
  ],
  entrance: (d) => `المدخل: ${d}`,
  throne: (d) => `قاعة العرش: ${d}`,
  hall: (t) => `قاعة: ${t}`,
  keep: (d) => `حصن ${d}`,
  diagram: {
    github: (t) => `مخطط معماري لـ${t}`,
    webpage: (t) => `خريطة موقع ${t}`,
    markdown: (t) => `مخطط ${t}`,
    topic: (t) => `خريطة مفاهيم ${t}`,
  },
};

const sv: CompileTemplates = {
  statementPrompt: (t) => `Vilket påstående finns i artikeln ”${t}”?`,
  passagePrompt: (s) => `Vilken artikel innehåller det här stycket: ”${s}”?`,
  untitled: 'Utan titel',
  distractors: [
    'Det är ett recept på hembakat bröd.',
    'Det räknar upp reglerna för en schacköppning.',
    'Det beskriver hur man stickar en ullhalsduk.',
    'Det är en tidtabell för ett nattåg.',
    'Det förklarar hur man planterar om en kaktus.',
    'Det är väderprognosen för i morgon.',
    'Det visar vägen till en fyr vid kusten.',
    'Det är en inköpslista för en picknick.',
  ],
  roomDescriptions: [
    (t) => `Facklor lyser upp ett rum som rymmer artikeln ”${t}”.`,
    (t) => `Dammiga hyllor är fulla av rullar om ”${t}”.`,
    (t) => `En snidad skylt på väggen bär orden ”${t}” i blekt guld.`,
    (t) => `Dina steg ekar i en kammare tillägnad ”${t}”.`,
    (t) => `Ett kallt drag bär en viskning om ”${t}” genom stenarna.`,
    (t) => `Fanor hänger från taket, var och en broderad med orden ”${t}”.`,
  ],
  entrance: (d) => `Ingång: ${d}`,
  throne: (d) => `Tronsal: ${d}`,
  hall: (t) => `Sal: ${t}`,
  keep: (d) => `Borgen ${d}`,
  diagram: {
    github: (t) => `Arkitekturritning: ${t}`,
    webpage: (t) => `Webbplatskarta: ${t}`,
    markdown: (t) => `Disposition: ${t}`,
    topic: (t) => `Begreppskarta: ${t}`,
  },
};

const tr: CompileTemplates = {
  statementPrompt: (t) => `“${t}” maddesinde hangi ifade geçiyor?`,
  passagePrompt: (s) => `Hangi madde şu bölümü içeriyor: “${s}”?`,
  untitled: 'Başlıksız',
  distractors: [
    'Ekmek yapımı için bir tariftir.',
    'Bir satranç açılışının kurallarını sıralar.',
    'Yün bir atkının nasıl örüleceğini anlatır.',
    'Bir gece treninin sefer çizelgesidir.',
    'Bir kaktüsün saksısının nasıl değiştirileceğini anlatır.',
    'Yarının hava durumu tahminidir.',
    'Kıyıdaki bir deniz fenerine yol tarifidir.',
    'Bir piknik için alışveriş listesidir.',
  ],
  roomDescriptions: [
    (t) => `Meşaleler, “${t}” maddesini barındıran bir odayı aydınlatıyor.`,
    (t) => `Tozlu raflar “${t}” hakkındaki tomarlarla dolu.`,
    (t) => `Duvardaki oymalı levhada soluk altın harflerle “${t}” yazıyor.`,
    (t) => `Ayak sesleriniz “${t}” konusuna ayrılmış bir odada yankılanıyor.`,
    (t) => `Soğuk bir esinti taşların arasından “${t}” diye fısıldıyor.`,
    (t) => `Tavandan sarkan sancakların her birine “${t}” sözcükleri işlenmiş.`,
  ],
  entrance: (d) => `Giriş: ${d}`,
  throne: (d) => `Taht odası: ${d}`,
  hall: (t) => `Salon: ${t}`,
  keep: (d) => `${d} Kalesi`,
  diagram: {
    github: (t) => `${t} mimari planı`,
    webpage: (t) => `${t} site haritası`,
    markdown: (t) => `${t} taslağı`,
    topic: (t) => `${t} kavram haritası`,
  },
};

export const COMPILE_TEMPLATES: Readonly<Record<WikiLanguage, CompileTemplates>> = { en, fr, de, es, it, pt, nl, pl, ja, ko, zh, ar, sv, tr };

/**
 * The generated article wording in `sections.ts`: the filler section titles, the source-kind labels,
 * the Quick Facts, the attribution and introduction paragraphs, the reading-order timeline, and the
 * tagline. English is the original wording, character for character.
 */
export interface SectionTemplates {
  /** Eight filler section titles, used in order when a source has fewer than five headings. */
  pool: readonly string[];
  /** How each source kind is named inside a sentence. */
  kindLabels: Readonly<Record<SourceKind, string>>;
  /** Shown in the attribution when the source has no label. */
  unknownSource: string;
  untitledDisc: string;
  /** Joins the programming languages in the Languages fact. */
  listSeparator: string;
  languages: (list: string) => string;
  author: (name: string) => string;
  /** The fallback Quick Fact of a section with no text. */
  articleOf: (i: number, n: number, discTitle: string) => string;
  /** The paragraph of a section with no text of its own. */
  intro: (sectionTitle: string, discTitle: string, kindLabel: string) => string;
  /** The last paragraph of the first section. */
  attribution: (kindLabel: string, label: string) => string;
  part: (i: number, n: number) => string;
  inDisc: (sectionTitle: string, discTitle: string) => string;
  before: string;
  after: string;
  previous: (title: string) => string;
  next: (title: string) => string;
  tagline: (kindLabel: string, label: string) => string;
  taglineFallback: string;
}

const enSections: SectionTemplates = {
  pool: ['Overview', 'Key Ideas', 'Background', 'How It Works', 'In Practice', 'Terms to Know', 'Going Further', 'Summary'],
  kindLabels: { github: 'GitHub repository', webpage: 'Web page', markdown: 'Markdown text', topic: 'Topic' },
  unknownSource: 'unknown source',
  untitledDisc: 'Untitled Disc',
  listSeparator: ', ',
  languages: (l) => `Languages: ${l}`,
  author: (a) => `By: ${a}`,
  articleOf: (i, n, d) => `Article ${i} of ${n} in "${d}".`,
  intro: (s, d, k) =>
    `This article introduces "${s}" as part of "${d}". It was generated from ${k} content, so treat it as a starting point and check the source for details.`,
  attribution: (k, l) => `Source (${k}): ${l}`,
  part: (i, n) => `Part ${i} of ${n}`,
  inDisc: (s, d) => `${s} in ${d}`,
  before: 'Before',
  after: 'After',
  previous: (t) => `Previous article: ${t}`,
  next: (t) => `Next article: ${t}`,
  tagline: (k, l) => `A ${k} Expansion Pack compiled from ${l}.`,
  taglineFallback: 'A compiled Expansion Pack.',
};

const frSections: SectionTemplates = {
  pool: ['Vue d’ensemble', 'Idées clés', 'Contexte', 'Fonctionnement', 'En pratique', 'Vocabulaire', 'Pour aller plus loin', 'Résumé'],
  kindLabels: { github: 'dépôt GitHub', webpage: 'page Web', markdown: 'texte Markdown', topic: 'sujet' },
  unknownSource: 'source inconnue',
  untitledDisc: 'Disque sans titre',
  listSeparator: ', ',
  languages: (l) => `Langages : ${l}`,
  author: (a) => `Par : ${a}`,
  articleOf: (i, n, d) => `Article ${i} sur ${n} de « ${d} ».`,
  intro: (s, d, k) =>
    `Cet article présente « ${s} » dans « ${d} ». Il a été généré à partir d’une source de type ${k}, alors prenez-le comme point de départ et consultez la source pour les détails.`,
  attribution: (k, l) => `Source (${k}) : ${l}`,
  part: (i, n) => `Partie ${i} sur ${n}`,
  inDisc: (s, d) => `${s} dans ${d}`,
  before: 'Avant',
  after: 'Après',
  previous: (t) => `Article précédent : ${t}`,
  next: (t) => `Article suivant : ${t}`,
  tagline: (k, l) => `Un pack d’extension (${k}) compilé à partir de ${l}.`,
  taglineFallback: 'Un pack d’extension compilé.',
};

const deSections: SectionTemplates = {
  pool: ['Überblick', 'Kerngedanken', 'Hintergrund', 'Funktionsweise', 'In der Praxis', 'Wichtige Begriffe', 'Weiterführendes', 'Zusammenfassung'],
  kindLabels: { github: 'GitHub-Repository', webpage: 'Webseite', markdown: 'Markdown-Text', topic: 'Thema' },
  unknownSource: 'unbekannte Quelle',
  untitledDisc: 'Unbenannte Disc',
  listSeparator: ', ',
  languages: (l) => `Sprachen: ${l}`,
  author: (a) => `Von: ${a}`,
  articleOf: (i, n, d) => `Artikel ${i} von ${n} in „${d}“.`,
  intro: (s, d, k) =>
    `Dieser Artikel stellt „${s}“ als Teil von „${d}“ vor. Er wurde aus Inhalten der Quelle ${k} erzeugt, also nimm ihn als Ausgangspunkt und prüfe die Quelle für Einzelheiten.`,
  attribution: (k, l) => `Quelle (${k}): ${l}`,
  part: (i, n) => `Teil ${i} von ${n}`,
  inDisc: (s, d) => `${s} in ${d}`,
  before: 'Davor',
  after: 'Danach',
  previous: (t) => `Vorheriger Artikel: ${t}`,
  next: (t) => `Nächster Artikel: ${t}`,
  tagline: (k, l) => `Ein Erweiterungspaket (${k}), erstellt aus ${l}.`,
  taglineFallback: 'Ein erstelltes Erweiterungspaket.',
};

const esSections: SectionTemplates = {
  pool: ['Panorama', 'Ideas clave', 'Antecedentes', 'Cómo funciona', 'En la práctica', 'Términos clave', 'Para saber más', 'Resumen'],
  kindLabels: { github: 'repositorio de GitHub', webpage: 'página web', markdown: 'texto Markdown', topic: 'tema' },
  unknownSource: 'fuente desconocida',
  untitledDisc: 'Disco sin título',
  listSeparator: ', ',
  languages: (l) => `Lenguajes: ${l}`,
  author: (a) => `Por: ${a}`,
  articleOf: (i, n, d) => `Artículo ${i} de ${n} en «${d}».`,
  intro: (s, d, k) =>
    `Este artículo presenta «${s}» como parte de «${d}». Se generó a partir de contenido de tipo ${k}, así que tómalo como punto de partida y consulta la fuente para los detalles.`,
  attribution: (k, l) => `Fuente (${k}): ${l}`,
  part: (i, n) => `Parte ${i} de ${n}`,
  inDisc: (s, d) => `${s} en ${d}`,
  before: 'Antes',
  after: 'Después',
  previous: (t) => `Artículo anterior: ${t}`,
  next: (t) => `Artículo siguiente: ${t}`,
  tagline: (k, l) => `Un paquete de expansión (${k}) compilado a partir de ${l}.`,
  taglineFallback: 'Un paquete de expansión compilado.',
};

const itSections: SectionTemplates = {
  pool: ['Panoramica', 'Idee chiave', 'Contesto', 'Come funziona', 'In pratica', 'Termini da sapere', 'Per approfondire', 'Riepilogo'],
  kindLabels: { github: 'repository GitHub', webpage: 'pagina web', markdown: 'testo Markdown', topic: 'argomento' },
  unknownSource: 'fonte sconosciuta',
  untitledDisc: 'Disco senza titolo',
  listSeparator: ', ',
  languages: (l) => `Linguaggi: ${l}`,
  author: (a) => `Di: ${a}`,
  articleOf: (i, n, d) => `Voce ${i} di ${n} in «${d}».`,
  intro: (s, d, k) =>
    `Questa voce presenta «${s}» come parte di «${d}». È stata generata da contenuti di tipo ${k}, quindi considerala un punto di partenza e controlla la fonte per i dettagli.`,
  attribution: (k, l) => `Fonte (${k}): ${l}`,
  part: (i, n) => `Parte ${i} di ${n}`,
  inDisc: (s, d) => `${s} in ${d}`,
  before: 'Prima',
  after: 'Dopo',
  previous: (t) => `Voce precedente: ${t}`,
  next: (t) => `Voce successiva: ${t}`,
  tagline: (k, l) => `Un pacchetto di espansione (${k}) compilato da ${l}.`,
  taglineFallback: 'Un pacchetto di espansione compilato.',
};

const ptSections: SectionTemplates = {
  pool: ['Visão geral', 'Ideias-chave', 'Contexto', 'Como funciona', 'Na prática', 'Termos importantes', 'Para saber mais', 'Resumo'],
  kindLabels: { github: 'repositório do GitHub', webpage: 'página da Web', markdown: 'texto Markdown', topic: 'tema' },
  unknownSource: 'fonte desconhecida',
  untitledDisc: 'Disco sem título',
  listSeparator: ', ',
  languages: (l) => `Linguagens: ${l}`,
  author: (a) => `Por: ${a}`,
  articleOf: (i, n, d) => `Artigo ${i} de ${n} em «${d}».`,
  intro: (s, d, k) =>
    `Este artigo apresenta «${s}» como parte de «${d}». Ele foi gerado a partir de conteúdo do tipo ${k}, então use-o como ponto de partida e consulte a fonte para os detalhes.`,
  attribution: (k, l) => `Fonte (${k}): ${l}`,
  part: (i, n) => `Parte ${i} de ${n}`,
  inDisc: (s, d) => `${s} em ${d}`,
  before: 'Antes',
  after: 'Depois',
  previous: (t) => `Artigo anterior: ${t}`,
  next: (t) => `Próximo artigo: ${t}`,
  tagline: (k, l) => `Um pacote de expansão (${k}) compilado a partir de ${l}.`,
  taglineFallback: 'Um pacote de expansão compilado.',
};

const nlSections: SectionTemplates = {
  pool: ['Overzicht', 'Kernideeën', 'Achtergrond', 'Zo werkt het', 'In de praktijk', 'Begrippen', 'Verder lezen', 'Samenvatting'],
  kindLabels: { github: 'GitHub-repository', webpage: 'webpagina', markdown: 'Markdown-tekst', topic: 'onderwerp' },
  unknownSource: 'onbekende bron',
  untitledDisc: 'Naamloze schijf',
  listSeparator: ', ',
  languages: (l) => `Talen: ${l}`,
  author: (a) => `Door: ${a}`,
  articleOf: (i, n, d) => `Artikel ${i} van ${n} in ‘${d}’.`,
  intro: (s, d, k) =>
    `Dit artikel introduceert ‘${s}’ als onderdeel van ‘${d}’. Het is gemaakt uit inhoud van het type ${k}, dus zie het als een beginpunt en raadpleeg de bron voor details.`,
  attribution: (k, l) => `Bron (${k}): ${l}`,
  part: (i, n) => `Deel ${i} van ${n}`,
  inDisc: (s, d) => `${s} in ${d}`,
  before: 'Ervoor',
  after: 'Erna',
  previous: (t) => `Vorig artikel: ${t}`,
  next: (t) => `Volgend artikel: ${t}`,
  tagline: (k, l) => `Een uitbreidingspakket (${k}) samengesteld uit ${l}.`,
  taglineFallback: 'Een samengesteld uitbreidingspakket.',
};

const plSections: SectionTemplates = {
  pool: ['Przegląd', 'Główne idee', 'Tło', 'Jak to działa', 'W praktyce', 'Ważne pojęcia', 'Więcej informacji', 'Podsumowanie'],
  kindLabels: { github: 'repozytorium GitHub', webpage: 'strona WWW', markdown: 'tekst Markdown', topic: 'temat' },
  unknownSource: 'nieznane źródło',
  untitledDisc: 'Płyta bez tytułu',
  listSeparator: ', ',
  languages: (l) => `Języki: ${l}`,
  author: (a) => `Autor: ${a}`,
  articleOf: (i, n, d) => `Artykuł ${i} z ${n} w „${d}”.`,
  intro: (s, d, k) =>
    `Ten artykuł przedstawia „${s}” jako część „${d}”. Powstał z treści typu ${k}, więc traktuj go jako punkt wyjścia i sprawdź szczegóły w źródle.`,
  attribution: (k, l) => `Źródło (${k}): ${l}`,
  part: (i, n) => `Część ${i} z ${n}`,
  inDisc: (s, d) => `${s} w: ${d}`,
  before: 'Wcześniej',
  after: 'Później',
  previous: (t) => `Poprzedni artykuł: ${t}`,
  next: (t) => `Następny artykuł: ${t}`,
  tagline: (k, l) => `Pakiet rozszerzeń (${k}) skompilowany z: ${l}.`,
  taglineFallback: 'Skompilowany pakiet rozszerzeń.',
};

const jaSections: SectionTemplates = {
  pool: ['概要', '主な考え方', '背景', 'しくみ', '実践', '用語', 'さらに詳しく', 'まとめ'],
  kindLabels: { github: 'GitHub リポジトリ', webpage: 'Web ページ', markdown: 'Markdown テキスト', topic: 'トピック' },
  unknownSource: '不明なソース',
  untitledDisc: '無題のディスク',
  listSeparator: '、',
  languages: (l) => `言語：${l}`,
  author: (a) => `作者：${a}`,
  articleOf: (i, n, d) => `「${d}」の記事 ${i}/${n}。`,
  intro: (s, d, k) =>
    `この記事は「${d}」の一部として「${s}」を紹介します。${k}の内容から自動生成されたものなので、出発点として使い、詳しくはソースを確認してください。`,
  attribution: (k, l) => `ソース（${k}）：${l}`,
  part: (i, n) => `第${i}部（全${n}部）`,
  inDisc: (s, d) => `${d}の${s}`,
  before: '前',
  after: '次',
  previous: (t) => `前の記事：${t}`,
  next: (t) => `次の記事：${t}`,
  tagline: (k, l) => `${l}から作成した${k}の拡張パック。`,
  taglineFallback: '作成済みの拡張パック。',
};

const koSections: SectionTemplates = {
  pool: ['개요', '핵심 개념', '배경', '작동 방식', '실제 활용', '알아 둘 용어', '더 알아보기', '요약'],
  kindLabels: { github: 'GitHub 저장소', webpage: '웹 페이지', markdown: 'Markdown 텍스트', topic: '주제' },
  unknownSource: '알 수 없는 출처',
  untitledDisc: '제목 없는 디스크',
  listSeparator: ', ',
  languages: (l) => `언어: ${l}`,
  author: (a) => `작성자: ${a}`,
  articleOf: (i, n, d) => `‘${d}’의 문서 ${i}/${n}.`,
  intro: (s, d, k) =>
    `이 문서는 ‘${d}’의 일부로 ‘${s}’을(를) 소개합니다. ${k} 내용에서 생성되었으므로 출발점으로 삼고 자세한 내용은 출처를 확인하세요.`,
  attribution: (k, l) => `출처(${k}): ${l}`,
  part: (i, n) => `${n}부 중 ${i}부`,
  inDisc: (s, d) => `${d}: ${s}`,
  before: '이전',
  after: '다음',
  previous: (t) => `이전 문서: ${t}`,
  next: (t) => `다음 문서: ${t}`,
  tagline: (k, l) => `${l}에서 만든 ${k} 확장 팩.`,
  taglineFallback: '컴파일된 확장 팩.',
};

const zhSections: SectionTemplates = {
  pool: ['概述', '核心概念', '背景', '工作原理', '实际应用', '术语', '延伸阅读', '小结'],
  kindLabels: { github: 'GitHub 仓库', webpage: '网页', markdown: 'Markdown 文本', topic: '主题' },
  unknownSource: '未知来源',
  untitledDisc: '无标题光盘',
  listSeparator: '、',
  languages: (l) => `语言：${l}`,
  author: (a) => `作者：${a}`,
  articleOf: (i, n, d) => `“${d}”的第 ${i} 篇，共 ${n} 篇。`,
  intro: (s, d, k) =>
    `本条目介绍“${d}”中的“${s}”。它由${k}内容自动生成，请把它当作起点，并查看来源了解详情。`,
  attribution: (k, l) => `来源（${k}）：${l}`,
  part: (i, n) => `第 ${i} 部分，共 ${n} 部分`,
  inDisc: (s, d) => `${d}中的${s}`,
  before: '之前',
  after: '之后',
  previous: (t) => `上一条目：${t}`,
  next: (t) => `下一条目：${t}`,
  tagline: (k, l) => `由${l}编译的${k}扩展包。`,
  taglineFallback: '一个编译好的扩展包。',
};

const arSections: SectionTemplates = {
  pool: ['نظرة عامة', 'أفكار رئيسية', 'خلفية', 'آلية العمل', 'في التطبيق', 'مصطلحات مهمة', 'للاستزادة', 'ملخص'],
  kindLabels: { github: 'مستودع GitHub', webpage: 'صفحة ويب', markdown: 'نص Markdown', topic: 'موضوع' },
  unknownSource: 'مصدر غير معروف',
  untitledDisc: 'قرص بلا عنوان',
  listSeparator: '، ',
  languages: (l) => `اللغات: ${l}`,
  author: (a) => `بقلم: ${a}`,
  articleOf: (i, n, d) => `المقالة ${i} من ${n} في «${d}».`,
  intro: (s, d, k) =>
    `تقدم هذه المقالة «${s}» بوصفها جزءًا من «${d}». أُنشئت من محتوى ${k}، فاعتبرها نقطة بداية وراجع المصدر للتفاصيل.`,
  attribution: (k, l) => `المصدر (${k}): ${l}`,
  part: (i, n) => `الجزء ${i} من ${n}`,
  inDisc: (s, d) => `${s} في ${d}`,
  before: 'قبل',
  after: 'بعد',
  previous: (t) => `المقالة السابقة: ${t}`,
  next: (t) => `المقالة التالية: ${t}`,
  tagline: (k, l) => `حزمة توسعة (${k}) مجمّعة من ${l}.`,
  taglineFallback: 'حزمة توسعة مجمّعة.',
};

const svSections: SectionTemplates = {
  pool: ['Översikt', 'Huvudtankar', 'Bakgrund', 'Så fungerar det', 'I praktiken', 'Viktiga begrepp', 'Läs vidare', 'Sammanfattning'],
  kindLabels: { github: 'GitHub-förråd', webpage: 'webbsida', markdown: 'Markdown-text', topic: 'ämne' },
  unknownSource: 'okänd källa',
  untitledDisc: 'Namnlös skiva',
  listSeparator: ', ',
  languages: (l) => `Språk: ${l}`,
  author: (a) => `Av: ${a}`,
  articleOf: (i, n, d) => `Artikel ${i} av ${n} i ”${d}”.`,
  intro: (s, d, k) =>
    `Den här artikeln presenterar ”${s}” som en del av ”${d}”. Den skapades från innehåll av typen ${k}, så se den som en startpunkt och kontrollera källan för detaljer.`,
  attribution: (k, l) => `Källa (${k}): ${l}`,
  part: (i, n) => `Del ${i} av ${n}`,
  inDisc: (s, d) => `${s} i ${d}`,
  before: 'Före',
  after: 'Efter',
  previous: (t) => `Föregående artikel: ${t}`,
  next: (t) => `Nästa artikel: ${t}`,
  tagline: (k, l) => `Ett expansionspaket (${k}) sammanställt från ${l}.`,
  taglineFallback: 'Ett sammanställt expansionspaket.',
};

const trSections: SectionTemplates = {
  pool: ['Genel bakış', 'Temel fikirler', 'Arka plan', 'Nasıl çalışır', 'Uygulamada', 'Bilinmesi gereken terimler', 'Daha fazlası', 'Özet'],
  kindLabels: { github: 'GitHub deposu', webpage: 'web sayfası', markdown: 'Markdown metni', topic: 'konu' },
  unknownSource: 'bilinmeyen kaynak',
  untitledDisc: 'Adsız Disk',
  listSeparator: ', ',
  languages: (l) => `Diller: ${l}`,
  author: (a) => `Yazar: ${a}`,
  articleOf: (i, n, d) => `“${d}” içinde ${n} maddeden ${i}. madde.`,
  intro: (s, d, k) =>
    `Bu madde “${d}” kapsamında “${s}” konusunu tanıtır. ${k} içeriğinden üretildi, bu yüzden bir başlangıç noktası olarak görün ve ayrıntılar için kaynağa bakın.`,
  attribution: (k, l) => `Kaynak (${k}): ${l}`,
  part: (i, n) => `Bölüm ${i}/${n}`,
  inDisc: (s, d) => `${d}: ${s}`,
  before: 'Önce',
  after: 'Sonra',
  previous: (t) => `Önceki madde: ${t}`,
  next: (t) => `Sonraki madde: ${t}`,
  tagline: (k, l) => `${l} kaynağından derlenen bir genişleme paketi (${k}).`,
  taglineFallback: 'Derlenmiş bir genişleme paketi.',
};

export const SECTION_TEMPLATES: Readonly<Record<WikiLanguage, SectionTemplates>> = {
  en: enSections,
  fr: frSections,
  de: deSections,
  es: esSections,
  it: itSections,
  pt: ptSections,
  nl: nlSections,
  pl: plSections,
  ja: jaSections,
  ko: koSections,
  zh: zhSections,
  ar: arSections,
  sv: svSections,
  tr: trSections,
};
