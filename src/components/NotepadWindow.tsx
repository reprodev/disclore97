import { MenuBar } from './MenuBar';
import { Window } from './Window';
import '../styles/shortcuts.css';

export const README_TEXT = `DiscLore '97 - ReadMe

DiscLore '97 brings back the look and focus of the 1990s CD-ROM encyclopedias so you can build your own distraction-free study library: burn discs that hold only the topics, repositories, web pages, and notes you want to learn. The four built-in discs are completely original examples (untick Demo Discs on the Home shelf to hide them), and the app is an unaffiliated tribute to the multimedia reference discs of the 1990s.

QUICK START
You can find DiscLore '97 on the web at disclore97.reprodev.com, and its source code on GitHub at github.com/reprodev/disclore97. For a five-minute look around:
- Type a subject into the Pinpointer on the Home window, for example Lighthouse, and pick the last row, Burn CD-R for your words (Wikipedia)... A new disc is made from the encyclopedia article and opens by itself.
- Press KeepMaze on any disc, then Start, and answer the door questions. The castle changes as you walk: a gate, a passage, a library, a tower, and a hall.
- Press Tour, then Play Show, to have a disc read to you one stop at a time.
- Press Flashcards, and flip the cards with Space.
- Change the Edition with Start > Settings: Classic '97, Haunted Edition, or Christmas Edition.
- Change the language with Start > Settings > Language...: the whole program switches at once.
- Take today's KeepMaze Daily Challenge, then press Copy Challenge Link on the certificate to dare a friend.
It works best in a desktop window of 1280 by 720 or larger. Sound starts after your first click.

DISCS
- Four pre-baked Expansion Packs ship with the app: Ancient Castles and Keeps; Retro Computing and the Dial-Up Era; Folklore, Samhain and Halloween; and Lost Formats and Digital Resurrection.
- The Home window is styled like a 1997 multimedia encyclopedia: a DISCLORE 97 masthead on warm parchment, with faint engraved line art (a ringed planet, an open book, an arch and keep, and orbiting CD rings) behind it. The right-hand column lists Quick Jump Modes and Utilities as plain rows, each with an icon, a title, and a short italic note. A row pops up with a raised button edge when you point at it.
- The Pinpointer searches every disc. Type two or more letters to see matching articles, with the disc and where it came from. The last row of the list always reads Burn CD-R for your words (Wikipedia)..., so a search with no matches can become a new disc: press Enter on it, or click it, and the burn starts at once.
- Home also has a Did You Know? box and Surprise Me!. If you have not burned any discs yet, the Burned CD-Rs tab offers three sample burns. In Classic '97 they are Halloween, Gothic fiction, and CD-ROM, and each edition has its own three.
- Open a disc from the desktop, the Start menu, or the Select a CD-ROM window. Pick a topic in the Contents list, or type in Find in Disc.
- Use Back, Forward and Home on the toolbar to move around.
- The disc window itself never scrolls: its title bar, menus, toolbar, address line, and status bar always stay where they are. When a disc has more topics than fit, only the Contents list scrolls. When an article is long, only the article text scrolls, and its title and the row of article tools stay at the top. Short articles fit on one screen with no scroll bar.

BURN NEW CD-R DISC
Compile your own disc from:
- A public GitHub repository, read straight from your own computer through the GitHub API. GitHub takes about 20 repository burns an hour from each connection. After that, wait up to an hour, or burn an offline outline instead.
- A web page address (the text and pictures are read by a small server function).
- A topic. The topic is looked up on Wikipedia in the language you pick in the Wikipedia Language list, and built into a disc with its text and pictures. There are 14 to choose from: English, French, German, Spanish, Italian, Portuguese, Dutch, Polish, Japanese, Korean, Chinese, Arabic, Swedish, and Turkish. The disc's own wording (its filler articles, trivia questions, room names, and diagram title) is written in that language too. If you are offline, or nothing matches, you get an offline study outline instead, and it says so.
- Starter topics: while the box is empty or holds a topic, a row of starter buttons burns a topic in one click. The buttons follow the Wikipedia Language list, which starts on the language of the program: in English they are Lighthouse, Apollo 11, Alan Turing, Bioluminescence, and Plan 9 from Outer Space (its article carries the whole 1959 film as a video clip, which plays in the Picture Viewer), and every other language has three well-known articles of its own, for example Phare, Apollo 11, and Marie Curie in French.
- Language Starter Packs: under the Wikipedia Language list, pick a language and press Mount Starter Disc to add a short study disc about lighthouses in French, German, Spanish, Italian, Portuguese, Dutch, Polish, Japanese, Korean, Chinese, or Arabic. It is downloaded only when you ask, passes the same safety checks as a disc image, and then stays in your library for offline study.
- Markdown text that you paste in.
Burned discs are checked by the same safety checks as the built-in ones, then kept in this browser (up to 10 discs). They never leave your device unless you save one.
- Refreshing an outline: an offline outline remembers the GitHub address, web page, or topic it stands in for. A yellow strip above the disc offers Refresh Full Disc from Source... (also File > Refresh Disc from Source...). When the source can be read, the full disc replaces the outline in the same place, and your notes, bookmarks, and best score stay with it. If it still cannot be read, the outline stays as it was and a message box says why.

DISC IMAGES
- File > Save Disc Image (.json) writes the open disc to a file on your computer.
- File > Mount Disc Image (.json)..., or the Mount Disc Image card on the Home window, opens a saved file. It runs the same safety checks as a burned disc. If the file is not valid JSON, is not a disc, or holds anything unsafe (for example a picture that is not a public secure image address), a message box says why and nothing is mounted. A valid disc opens and is added to the library.

READING
- Chronology strip: dated entries for the article, laid out along a timeline. In a short article it follows the text straight away, beside the picture, with no empty gap.
- Explore History: the Timeline button on the toolbar gathers every dated event from every article on the open disc into one strip, oldest first, in columns by century. Each event shows the article it came from. Click an event to open that article, and use Back to return to the timeline. The button is dimmed when no article on the disc has dated events.
- Cross-links: when an article mentions the title of another article on the same disc, the words are a link. Each article is linked once per paragraph, and Back and Forward work as usual.
- Bookmark: the Bookmark button in the article tools marks the article. Bookmarks are kept on this computer for each disc, and a Bookmarks list appears in the contents sidebar for one-click jumping. Press Bookmarked to remove one.
- Show in Diagram: jumps to the diagram and highlights the pin for the article you were reading.
- Cite / Print Preview: shows a page-style preview, a Copy Citation button, and a Print... button. Print... opens your browser's print window. Only the citation sheet is printed, in dark ink on ivory paper, and the desktop, taskbar, toolbars, and sidebar are left out.
- Jewel-Case Booklet: the second tab in Cite / Print Preview prints a CD booklet for the disc. The front cover shows the disc, its edition, and its language. The back tray lists every article like a tracklist, with Quick Facts, your KeepMaze Personal Best, and today's Daily Challenge result.
- Read Aloud: your browser's own voice reads the article, one paragraph at a time. The paragraph being read is highlighted, and the button shows how far it has got, for example Stop (2/5). The 1x / 1.2x button next to it sets the speed. Use Stop or the Sound button to silence it. A disc burned in another language is read with a voice for that language, when your browser has one.

LOOKING THINGS UP
- Dictionary: the Dictionary button on the toolbar, View > Dictionary..., and the Dictionary card on the Home window open a word finder. Double-click a single word in an article to open it with that word filled in. As you type, it lists where the word appears on every open disc: article titles, Quick Facts, and sentences. Click a result to open that article. Press Look Up to fetch a short definition, which needs a connection. If the word is not found or you are offline, the matches from your discs are still shown.
- Media Gallery: the Gallery button shows a contact sheet for the open disc. If the disc has pictures, click one to open it in the Picture Viewer. If it has none, each article is shown as an illustration plate, and a click opens that article.
- Read articles: the contents list puts a check mark beside every article you have opened and shows how many you have read, for example 3 / 10 read. This is kept on this computer for each disc.
- Keyboard shortcuts: while an article is open, Ctrl+F (Cmd+F on a Mac) opens the Find in Article bar instead of your browser's own find. While any disc is open, Ctrl+D (Cmd+D) opens the Dictionary instead of bookmarking the page. Help > Shortcuts... lists every shortcut, including the Picture Viewer keys, the Pinpointer keys, and Tab and Esc in dialogs.
- Find in Article: the Find in Article button opens a search bar for the open article. Matches are highlighted, and Previous match, Next match, or Enter and Shift+Enter step through them. Escape closes the bar.

STUDY TOOLS
- Take a Tour: the Tour button (or View > Tour, or the Take a Tour row on the Home window) walks through the open disc one article at a time. Each stop is an index-style card with a Stop X of Y progress bar, the article title, its picture or illustration plate, a spotlight fact, and a badge for its first dated event. Previous and Next move between stops, Read Stop Aloud reads the stop with your browser's voice, and Open Full Article opens the whole article. Back from the article returns to the same stop.
- Media Show: Play Show runs the tour by itself, like a 1990s Look and Listen show. With sound on and a voice available, each stop is read aloud and the tour moves on when the reading ends. With sound muted, or with no voice, each stop stays for 5 seconds. The show stops at the last stop. Pause Show, Mute, Previous, Next, or leaving the tour stops it at once.
- Research Notebook: the Notebook button (or View > Notebook..., the Notebook card on the Home window, or a pinned Notes.txt icon on the desktop) opens an ivory study pad, with a character and line count. The Disc list at the top switches between the notebooks of every open disc without closing the window. The + Note button beside a Quick Fact adds that fact, with its article title, to the pad. The + Quote button in the article tools adds the text you have selected in the article, in quotation marks with the article title, or the article's first sentence when nothing is selected. Whatever you type is kept on this computer for each disc. Clear empties the pad. Export (.txt) saves it as a plain text file, and Export (.md) saves it as a Markdown file headed with the disc title. Print... prints just the notes, on a clean page.
- Pin to Desktop: the Pin to Desktop button in the Notebook puts a Notes.txt icon for that disc on the desktop, for example Ancient Castles Notes.txt. Double-click it, or press Enter on it, to open those notes. Press Pinned to Desktop to take the icon away again.
- Sharing notes: Copy Share Link in the Notebook copies a web address that carries the notes themselves, up to the first 4000 characters. If the clipboard is not available, the address appears in the Notebook for you to copy. Opening such an address shows a Shared Notes window with the disc the notes came from and the notes, read-only. Nothing is saved until you press Save to My Notebook, which adds the notes to the end of that disc's notebook, or of a notebook you choose when that disc is not on your computer. A damaged address shows a short message instead.
- Study Flashcards: the Flashcards button (or View > Flashcards, or the Study Flashcards row on the Home window) turns the disc's trivia questions and Quick Facts into index cards. Flip Card, or press Space, shows the answer. Got It marks the card mastered. Need Review puts it back a few cards later. The top of the page shows Card X of Y and how many cards you have mastered. When every card is mastered, Restart Deck starts again, and Open Source Article jumps to the article a card came from.
- Start menu: the Start button on the taskbar opens a short Windows 95 Start menu with a DiscLore 97 strip down its left side. Three rows open a menu beside it: Discs (every disc you can open, then Burn New CD-R Disc... and Mount Disc Image (.json)...), Study Tools (Dictionary..., Take a Tour, Study Flashcards, Keyboard Shortcuts..., and Export and Import Study Progress), and Settings (Display Properties..., Language..., the three editions, Demo Discs, and the Disc Assistant). Below them are About / ReadMe.txt, Replay Intro Splash, Install DiscLore '97 (shown only while your browser offers to install it), and Close All Windows. Point at a row, or click or tap it, to open its menu. Use the Up and Down keys to move, Right to open a row's menu and Left to close it (the other way round in Arabic), Home and End to jump to the first and last item, Enter to choose, and Esc to close the side menu and then the Start menu. On a narrow phone the side menus open inside the Start menu instead.
- Share links: View > Copy Share Link copies a web address that reopens the disc and page you are on, so you can send it to someone who has the same disc. An address can end in ?disc=<disc id> to open a disc, add &section=<article id> to open an article, or add &view=diagram, timeline, keepmaze, tour, flashcards, or gallery to open that page. An address ending in ?topic=<words> opens the Burn window and starts burning a disc about those words. Add &lang=<code>, for example ?topic=Phare&lang=fr, to burn it from that language's Wikipedia; without it, the topic is looked up in the language the program is set to. An address that names a disc or article that is not on your computer is ignored, and you land on the Home window or the disc's cover instead.
- Editions: DiscLore '97 comes in three editions. Classic '97 is the original look. Haunted Edition is a Kiroween look with midnight indigo, pumpkin amber, deep crimson, and bone-ivory paper. Christmas Edition is a 1997 holiday look with evergreen pine, cranberry and holly crimson, frost-ivory paper, and warm candle gold. View > Edition, the Edition card on the Home window, and Start > Edition Switcher change it, and the choice is kept on this computer. If you chose Winter Solstice in an earlier version, you now get the Christmas Edition. Each edition has its own pictures, lettering, and sounds: the title picture and the faint drawings behind the Home window change (a haunted keep under a crescent moon for Haunted, snowy evergreens, a lit keep and cottage, and a golden star for Christmas), the DISCLORE title uses a different typeface, and a short chime plays when you switch. The edition also changes the line above the DISCLORE 97 title and on the boot screen, starts the Did You Know? box on a disc that suits the edition, and changes the sample burns offered on an empty Burned CD-Rs tab: Halloween, Gothic fiction, and Ghostlore for Haunted, and Christmas, A Christmas Carol, and Christmas tree for Christmas.
- If something goes wrong: should DiscLore '97 ever fail while drawing the screen, it shows a small error window with the problem instead of an empty desktop. Restart DiscLore '97 reloads the program. Restart in Classic '97 also switches back to the original edition first. Your discs, bookmarks, and notes are kept either way.

YOUR DESKTOP AND SETTINGS
- Display Properties: Start > Settings > Display Properties..., or Display Properties / Change Wallpaper... on the desktop's right-click menu, offers six wallpapers: Edition Default, Classic Teal, Midnight Slate, 1997 Crosshatch Tile, Parchment Desk, and Blueprint Grid. Edition Default follows the edition you are using.
- Language: Start > Settings > Language... switches every menu, button, and message between 12 languages: English, French, German, Spanish, Italian, Portuguese, Dutch, Polish, Japanese, Korean, Chinese, and Arabic. Arabic runs from right to left. A disc always keeps its own language and direction, so an English disc still reads left to right in the Arabic program.
- Study Mastery: the strip at the top of the Home window counts the articles you have read, the flashcards you have mastered, and your KeepMaze victories across every disc. Continue Studying reopens the last article you read. Each disc on the shelf shows how many of its articles you have read, and a KeepMaze Cleared stamp once you have won its maze.
- Export and Import Study Progress: Start > Study Tools > Export Study Progress (.json)... saves your read articles, bookmarks, mastered cards, KeepMaze victories, Daily Challenge results, wallpaper, and language to one file. Start > Study Tools > Import Study Progress (.json)... puts them back, on this computer or another one. A file that is damaged or is not a DiscLore '97 progress file is refused, and nothing changes.
- Disc Assistant: a small companion in a graduation mortarboard cap, a smiling CD-ROM in Classic '97, a glowing ghost in Haunted Edition, and a festive elf in Christmas Edition. On the Home window it sits under Did You Know?, and in a disc window it waits in the corner. It gives you one short tip and one button for the next step: burn your first disc, continue studying, burn a search that found nothing, or open the article that a wrong KeepMaze door pointed to. Press its x to close it. Turn it off or back on with Start > Disc Assistant, the Show the Disc Assistant box in Display Properties, or Help > Disc Assistant in any disc window.
- Share: View > Share..., or the Share button on the toolbar, opens Share This Disc. Copy Link copies a link someone else can open: a built-in disc reopens the same page, a Wikipedia disc becomes a ?topic= link (with &lang= for other languages) so they burn the same article, and a disc made from a GitHub repository, a web page, Markdown, or a disc image links to the Home window, because it lives only on your computer. Share... opens your browser's own share sheet when it has one. Share on X, Share on LinkedIn, and Share on Bluesky open a new tab with the text and the link filled in. A Daily Challenge certificate has the same row, with your score in the text.
- Working offline: DiscLore '97 can be installed from your browser like an app. When your browser offers it, Start > Install DiscLore '97 installs it in one click, and the item goes away once DiscLore '97 is installed. After your first visit, the program is kept on your computer, so the built-in discs and the discs you have burned still open with no connection. Burning a GitHub repository or a web page, and Look Up in the Dictionary, need a connection. A topic burn without one gives you the offline outline instead. None of them is ever answered from the saved copy.

PICTURES
- When a disc has pictures, the Multimedia Reel shows them in a picture frame with Prev, Next, Enlarge, and a Frame X / Y counter.
- Click a picture, or press Enlarge, to open the Picture Viewer. This is the only place the slideshow plays: Play and Pause step through the pictures every four seconds, and closing the window pauses it. Space starts and pauses the show, Arrow Left and Arrow Right change picture, the thumbnail strip jumps to a picture, and Escape closes the window.
- A picture that cannot be loaded is replaced by an illustration plate.

DIAGRAMS
Click the numbered pins on a diagram to jump to articles. Point at a pin, or tab to it, to see a small preview card with the article's title and its first Quick Fact before you click.

Under every diagram is a Callout Key, an ivory list of every pin by number, for example [1] The Moat. Click an entry to open that article, just like clicking its pin. Point at an entry, or tab to it, and its pin lights up on the diagram. Point at a pin and its entry lights up in the key.

Burned discs get an illustrated scene that matches their source:
- A topic gets an atlas plate: a celestial globe with a ring and latitude lines, a compass rose, a double border, and twinkling stars.
- A web page gets a 1997 browser window, with a title bar and its three buttons, an address bar, a status bar, and linked pages around a globe. A small light glints in the status bar.
- A GitHub repository gets a computer workstation: an old monitor showing the project plan, a server rack with blinking lights, and circuit lines.
- Markdown gets an open leather-bound book with ruled pages, a bookmark ribbon, and a desk lamp that flickers.

DRIVE D:
The small light beside Drive D: in the taskbar is gold while a disc is in the drive. When a disc opens, finishes burning, or moves to another article or page, the light flashes amber for a moment, like a real CD-ROM drive reading, then goes back to gold. It does not flash if your system asks for reduced motion.

KEEPMAZE
KeepMaze is a trivia dungeon. Choose an exit, answer a question about the disc to unlock the door, and make your way to the throne room. The Welcome card shows your goal, and under the mini-map you can see how many rooms you have explored, with a legend that explains its colours. Peek Hint shows the first sentence of the article that holds the answer. A wrong answer keeps the door locked and points you to that article. Every dungeon is checked with a breadth-first search, so the throne room can always be reached.

Daily Challenge: tick Daily Challenge on the Welcome card before you press Start. Today's date picks the questions and their order, so everyone who plays that disc today gets the same run. The run is timed, the certificate is stamped with the day, and your best result of the day is kept. A challenge link, which ends in ?disc=<disc id>&view=keepmaze&daily=1, opens straight into today's run. Press Copy Challenge Link on a Daily Challenge certificate to copy it. If the clipboard is not available, the link appears in a box for you to copy by hand.

KeepMaze fills its whole window, like a 1990s quiz game, and on a 1280 by 720 screen everything fits without scrolling. The room you are in is drawn as a wide, thin picture across the top. Below it, on the left, are the mini-map, your torches, and your score. On the right is one ivory page that changes as you play: a Welcome page with the Start button, then the room you are in with its exits, and then the question when you try a door. While a question is open, the room shrinks to one line at the top of the page (its name, your moves, your wrong answers, and Restart), so the question and all four answers fit. The room and its exits come back once you have answered.

Rooms come in five kinds, each with its own walls and floor, so the castle changes as you walk through it:
- A gate, open to the night sky with stars above the battlements, with a cobbled courtyard, a great stone arch, iron portcullises, and drawbridge chains.
- A passage, with dark slate walls damp with moss, a slate floor, a vaulted stone ceiling, iron gratings, and chains on the walls.
- A library, with warm oak panelling, a wooden floor with a red carpet, tall shelves of coloured books, scroll holes, and a reading stand.
- A tower, with pale stone walls, a tall pointed window onto a starry night and a crescent moon, a stone stair, and a banner.
- A hall, with warm plaster walls above stone, timber beams, a woven rug, a framed portrait, a tapestry, shields, and two side doors.
Every room has the main door in the middle and two flickering torches. The padlock on the door shows whether it is locked. A room's kind comes from its name, so the same room always looks the same.

When a door asks its question, the question appears on a parchment page with a gold, burgundy, and navy frame and a large decorated Q in the corner, like an illuminated manuscript. Each answer is a strip that starts with its letter, A. to D. Click the strip to give that answer.

Beside the mini-map, a torch rack shows your three torches (gold while lit, grey once spent), and a gold P medallion shows your score in points, your streak, and your Personal Best on this disc.

Your Knowledge Score, Streak, and Torches are beside the mini-map. A right answer is worth 100 points, plus 10 more for each right answer you already have in a row (the bonus stops growing after five). If you used Peek Hint on the question, the answer is worth 50 points with no bonus. A wrong answer ends your streak and dims one of your three torches. Torches are only a tally of mistakes: they never lock a door, and you can always keep going. Reach the throne room to earn a Victory Certificate stamped with your Score, Best Streak, and Scholar Rank: Royal Archivist, Court Scholar, Keep Explorer, or Torchbearer.

Your Personal Best for each disc is kept on this computer. It is replaced when you finish a maze with a higher score, or with the same score and a better rank. Once there is one, the medallion shows it, for example Personal Best: 210 pts (Royal Archivist), and a run that sets a new record is marked New Personal Best! on the certificate.

SOUND
All sound effects are generated live, and no audio files are used: soft chords for clicks and door locks, a projector click when you change pictures, a ding when a disc finishes burning, and a fanfare when you reach the throne room.

The Ambience button in the taskbar is Off until you press it. When it is On, it plays a quiet background atmosphere that suits the open disc: wind and a muffled hearth for castles, a still night for folklore and Halloween, a soft CRT purr for code and lost-format discs, a calm network room for web pages, and a quiet reading-room tone for the rest. It fades in over about a second and a half and drifts a little over time. Each edition adds its own layer: a study-lamp hum and soft rain in Classic '97, an eerie low bell pad and night wind in the Haunted Edition, and a crackling hearth under a warm pad in the Christmas Edition. While a video or audio clip plays in the Picture Viewer, the Ambience fades out, and it comes back when the clip pauses or ends, or the viewer closes. Use the Sound button to mute everything, including Ambience and Read Aloud.

A few pictures move a little: a blinking cursor on the computer screens, flickering torch windows, a glint on the CD, and the twinkling stars, blinking rack lights, and flickering lamp in burned-disc diagrams. They stand still if your system asks for reduced motion.

ATTRIBUTION AND LICENSING
- Built-in discs: original text, artwork and sound, made for this project.
- Topic discs: article text comes from the Wikipedia of the language the disc was burned in, and is available under the Creative Commons Attribution-ShareAlike 4.0 license (CC BY-SA 4.0). Pictures come from Wikimedia Commons and keep their own media licenses, which differ from file to file. The Wikipedia page that a disc was built from is named in the Source line at the end of the first section.
- Web page and GitHub discs: the text and pictures belong to their authors. The Source line in the first section names where they came from. Check the original for its license before you reuse anything.
- Wikipedia and Wikimedia Commons are projects of the Wikimedia Foundation. DiscLore '97 is not affiliated with or endorsed by the Wikimedia Foundation, GitHub, or any other source.
`;

export interface NotepadWindowProps {
  onClose: () => void;
  /** When provided, the title bar has a Minimize button. */
  onMinimize?: () => void;
  /** Hides the window while keeping it open (its taskbar tab stays). */
  minimized?: boolean;
}

/** A small Notepad-style About dialog. Draggable, closable, and minimizable to the taskbar. */
export function NotepadWindow({ onClose, onMinimize, minimized }: NotepadWindowProps) {
  return (
    <Window
      title="ReadMe.txt - Notepad"
      className="notepad-window"
      onClose={onClose}
      onMinimize={onMinimize}
      minimized={minimized}
      draggable
      menuBar={<MenuBar menus={[{ label: 'File', items: [{ label: 'Exit', onSelect: onClose }] }]} />}
    >
      <textarea
        className="notepad-window__text"
        aria-label="ReadMe.txt contents"
        readOnly
        spellCheck={false}
        defaultValue={README_TEXT}
      />
    </Window>
  );
}
