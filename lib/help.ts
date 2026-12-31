// Help text for every setting on the Appearance page (the ⓘ buttons), plus what each "Preview" shows.
// preview: a link on the public site; "?demo=key" scrolls to the feature and shows it in action (see components/site/Demo.tsx).

export type Help = { title: string; what: string; how: string[]; preview?: string };

export const HELP: Record<string, Help> = {
  // ----- themes & personality -----
  defaultTheme: {
    title: "Theme visitors see first",
    what: "Sets the look of the whole site for anyone who hasn't picked a theme themselves. There are 10 themes (20 more are under maintenance), plus Auto (Day calm by day, Night neon after 6 PM in your time zone) and Random (a different theme on every visit).",
    how: ["Pick a theme from the list.", "Press Save appearance.", "Visitors who already chose a theme in the menu keep their own choice."],
    preview: "/?demo=themes",
  },
  themeSwitch: {
    title: "Theme button for visitors",
    what: "Shows a theme button in the menu bar. Visitors open it to pick any theme, Auto, or Random. Their choice is remembered in their own browser. Switch it off and every visitor sees the theme you picked above (the 🔀 shuffle button is hidden too).",
    how: ["Switch it on and save.", "On the site, click the theme icon at the top right (it shows the current theme's emoji)."],
    preview: "/?demo=themes",
  },
  shuffle: {
    title: "🔀 Shuffle-theme button",
    what: "A 🔀 button in the menu bar that jumps to a random theme every time it's clicked. Fun for visitors who want to see all the looks. Only shows while the Theme button is on.",
    how: ["Switch it on and save.", "On the site, click 🔀 next to the theme button. Each click picks a different theme."],
    preview: "/?demo=shuffle",
  },
  themefx: {
    title: "Each theme's own effects",
    what: "Every theme gets its own living background and touches. Ocean: rolling waves, bubbles, light shafts. Techy: falling code, a fake break-in typing in the corner, glitching titles. Retro: neon grid, scanlines, flickering titles. Paper: paper grain, drifting scraps, a paper plane, ink splats. Sunset: a sun that climbs as you scroll, embers, birds. Forest: falling leaves, fireflies. Candy: bubbles, sprinkles. Playful: tumbling shapes. Night: stars, shooting stars. Day: warm light, dust. Clicking anywhere makes a burst in that theme's style.",
    how: ["Switch on and save.", "Preview shows all ten without saving anything.", "To see one theme, add ?theme=ocean to your site's address (or retro, paper, techy…)."],
    preview: "/?demo=themefx",
  },
  mood: {
    title: "Mood of the day",
    what: "Changes the accent colour (buttons, highlights, glows) on the Day calm, Night neon, Playful and Techy themes: bright = yellow, electric = mint, calm = blue, quiet = purple, heavy = grey-blue. The other themes keep their own colours.",
    how: ["Pick a mood (or “no mood” to keep mint).", "Press Save appearance. Change it whenever your mood changes."],
    preview: "/?demo=mood",
  },
  showMood: {
    title: "Mood pill",
    what: "Shows “Today I'm feeling ⚡ electric” (with your current mood) at the top of the homepage.",
    how: ["Pick a mood above, switch this on, and save."],
    preview: "/?demo=mood",
  },
  nowStatus: {
    title: "“Right now” status",
    what: "A short line under your role chips, like “📖 Reading: Atomic Habits · 🎧 Lo-fi beats”. Great for what you're reading, building or listening to this week.",
    how: ["Type a short line (emojis welcome).", "Save. Leave it empty to hide it."],
    preview: "/?demo=now",
  },
  partyWord: {
    title: "Secret party word",
    what: "If a visitor types this word anywhere on your site (not inside a text box), party mode starts: disco colours, raining emojis and confetti for 6 seconds. The Konami code (↑ ↑ ↓ ↓ ← → ← → B A) works too.",
    how: ["Type a word using letters only (for example: shou).", "Save, then share the secret with friends."],
    preview: "/?demo=party",
  },

  // ----- hero -----
  decode: {
    title: "Decoding headline",
    what: "When the homepage loads, the big headline scrambles like data, then settles into your real words. Search engines and screen readers always get the real text.",
    how: ["Switch on and save.", "Edit the headline itself on the G0 · Hero page."],
    preview: "/?demo=decode",
  },
  aurora: {
    title: "Aurora background",
    what: "Slow, soft colour waves drifting behind the hero section. Switched off, the hero uses three gently moving glows instead.",
    how: ["Switch on and save.", "Its colours follow the theme and mood."],
    preview: "/?demo=aurora",
  },
  tilt: {
    title: "3D photo (tilt, wave, confetti)",
    what: "Your profile photo tilts in 3D toward the mouse, a 👋 waves when hovered, and clicking it bursts confetti.",
    how: ["Switch on and save.", "Upload your photo on the G0 · Hero page.", "On the site, move your mouse over the photo, then click it."],
    preview: "/?demo=tilt",
  },
  sticker: {
    title: "Photo hanging from the menu bar",
    what: "Your hero photo hangs from the menu bar, taped on, with a white border. It drops in when the page loads, sways gently and swings as you scroll. Résumé and Say Hello sit beside it as paper cut-outs. With a transparent PNG, the border follows your outline like a real cut-out. Off, you get the round photo with the spinning ring beside your words.",
    how: ["Switch on and save.", "For the cut-out look, upload a PNG with a transparent background on the G0 · Hero page (remove.bg makes one for free)."],
    preview: "/?demo=sticker",
  },
  magnetic: {
    title: "Magnetic buttons",
    what: "Buttons all over the site (Résumé, Say hello, See all, your social links) lean toward the mouse when it gets close and spring back when it leaves (mouse only, not phones).",
    how: ["Switch on and save.", "On the site, slowly move your mouse toward the buttons next to your photo."],
    preview: "/?demo=magnetic",
  },
  greeting: {
    title: "Time greeting",
    what: "Under the clock: “Good evening! It's 9:41 PM here in Dhaka 🌙”, plus the visitor's own time if they're somewhere else.",
    how: ["Switch on and save.", "It uses your Location and Clock time zone from the G0 · Hero page."],
    preview: "/?demo=greeting",
  },
  typewriter: {
    title: "Typewriter text",
    what: "Your name phrases type themselves in the top-left corner, and the hero subtitle types out letter by letter.",
    how: ["Switch on and save.", "Edit the phrases and subtitle on the G0 · Hero page."],
    preview: "/?demo=typewriter",
  },
  emojis: {
    title: "Floating draggable emojis",
    what: "A few emojis float around each section. Visitors can drag them, and they spring back when let go.",
    how: ["Switch on and save.", "Pick the hero emojis on G0 · Hero, and each section's emojis in its Section settings."],
    preview: "/?demo=emojis",
  },
  cursor: {
    title: "Cursor + connecting dots",
    what: "On computers, the mouse pointer gets an accent-coloured dot and ring, with little dots that connect to it as it moves. Phones don't show it.",
    how: ["Switch on and save.", "On the site, move your mouse around."],
    preview: "/?demo=cursor",
  },

  // ----- motion -----
  smooth: {
    title: "Links glide to their section",
    what: "Menu links and the back to top button slide to their place instead of jumping. The mouse wheel itself is always smooth: the browser scrolls the page, apart from the site's effects.",
    how: ["Switch on and save.", "On the site, click a menu link."],
    preview: "/?demo=smooth",
  },
  autolite: {
    title: "Lighter version on slow devices",
    what: "If someone's phone or computer stays under about 25 frames per second while scrolling, for several seconds, the site quietly switches off its heaviest effects for that visit: the 3D sculpture, theme backgrounds, chapter motion, giant marks, floating emojis and things falling from the banner. It also switches to the browser's own scrolling. Your content, themes, ribbons, hover effects and everything else stay. Fast devices never see this.",
    how: ["Leave it on so nobody gets a laggy site.", "Switched off, every visitor gets every effect, however slow their device.", "It resets on the next visit, so a device gets another chance."],
    preview: "/?demo=autolite",
  },
  countup: {
    title: "Count-up numbers",
    what: "The “by the numbers” tiles in the hero count up from 0 to the real numbers when they appear.",
    how: ["Switch on and save.", "The numbers are your real entry counts per section (and the reactions total)."],
    preview: "/?demo=countup",
  },
  stagger: {
    title: "Cards drop in one by one",
    what: "When a section scrolls into view, its cards drop in one after another instead of all at once.",
    how: ["Switch on and save.", "On the site, scroll down slowly to any section with cards."],
    preview: "/?demo=stagger",
  },
  sideways: {
    title: "Rows that don't fit slide by themselves",
    what: "On the homepage, cards never wrap onto a new line. When a row doesn't fit the screen it glides slowly by itself while it's on screen, and turns back at each end. It waits while the mouse moves over it, a finger is on it, or the page is scrolling. Arrows above the row send it either way, and phones can swipe too. The mouse wheel only moves the page. With this off, the row moves only with its arrows and swipes.",
    how: ["Switch on and save.", "Add enough entries to a section that they don't all fit across the screen.", "On the site, scroll to that section and watch it, or press its arrows."],
    preview: "/?demo=sideways",
  },
  timeline: {
    title: "Timeline draws itself",
    what: "In timeline sections (like Growth), the line grows as you scroll and each milestone lights up when the line reaches it.",
    how: ["Switch on and save.", "On the site, scroll slowly through the timeline section."],
    preview: "/?demo=timeline",
  },
  morph: {
    title: "Photo morph into entry pages",
    what: "Clicking a card with a photo makes that photo smoothly grow into the big photo on the entry page (in Chrome and Edge; other browsers simply open the page).",
    how: ["Switch on and save.", "On the site, click any card that has a photo."],
    preview: "/?demo=morph",
  },

  // ----- transitions -----
  intro: {
    title: "Opening curtain",
    what: "The first time someone opens your homepage in a visit, your name rises on a curtain that then sweeps up in columns to reveal the site. It takes under 2 seconds, plays once per visit, and never blocks clicks.",
    how: ["Switch on and save.", "To see it again, open your site in a new private window."],
    preview: "/?demo=intro",
  },
  pagefx: {
    title: "Opening a card: it grows into the page",
    what: "When someone clicks a card, it answers at once with a press and a glow, a thin bar shows the page is coming, then the card grows to fill the screen and becomes the page. Back reverses it. Other links: the old page sinks back while the new one rises over it, instead of flashing white. Works in Chrome, Edge and Safari; other browsers simply open the page.",
    how: ["Switch on and save.", "On the site, click any entry or a “See all” link."],
    preview: "/?demo=pagefx",
  },
  themewipe: {
    title: "New theme spreads from the click",
    what: "Changing the theme spreads the new look out in a growing circle from the button that was pressed.",
    how: ["Switch on and save.", "On the site, press 🔀 or pick a theme from the menu."],
    preview: "/?demo=themewipe",
  },

  // ----- 3D -----
  hero3d: {
    title: "3D particle sculpture",
    what: "Thousands of glowing particles behind your hero form a sphere, a knot, a DNA helix, a galaxy, a cube and a wave, melting from one to the next. They part around the mouse, explode outward as visitors scroll away, and take the colours of the theme. Clicking an empty spot sends a shock wave and changes the shape.",
    how: ["Switch on and save.", "On the site, move your mouse over the hero and click an empty spot.", "It turns itself off for data-saver mode, reduced-motion settings and very old devices (the aurora stays). Slow computers automatically get a lighter version."],
    preview: "/?demo=hero3d",
  },
  cardtilt: {
    title: "Cards tilt in 3D",
    what: "Cards, trips, notes and photos lean toward the mouse in 3D and catch a soft glare of light, then spring back when the mouse leaves. Mouse only.",
    how: ["Switch on and save.", "On the site, move your mouse slowly across a card."],
    preview: "/?demo=cardtilt",
  },
  milemap: {
    title: "Timeline sections become a lively map",
    what: "Sections laid out as a timeline, like your milestones, become a journey: each entry is a stop on a winding trail, with a medal chosen from its subsection's name and a colour per subsection. The trail lights up as the row travels, and a pin marks where it has got to. It stays one screen tall however many entries you add. Photos on an entry, like a certificate, show on its stop. With this off, you get the plain vertical timeline.",
    how: ["Switch on and save.", "Give entries subsections with words like Certifications, Career or Wins to choose their medals.", "Add a certificate as the entry's photo."],
    preview: "/?demo=milemap",
  },
  rowcount: {
    title: "Counter on sideways rows",
    what: "A small number such as 3 / 12, on the line above a sideways row, shows which card it has reached.",
    how: ["Switch on and save.", "On the site, go to a row that doesn't fit on screen."],
    preview: "/?demo=rowcount",
  },

  // ----- text -----
  kinetic: {
    title: "Headline letters react",
    what: "Each letter of the big headline rises, grows and leans away as the mouse passes near it. Letters also catch a slow wave of light from time to time.",
    how: ["Switch on and save.", "Edit the headline itself on the G0 · Hero page. Headlines in scripts with joined letters (like Bangla) keep their shape and skip this effect."],
    preview: "/?demo=kinetic",
  },
  splittext: {
    title: "Titles rise letter by letter",
    what: "Chapter titles rise out of a mask letter by letter as they scroll into view, and ripple when hovered. The small label above each title decodes like data. The first screen's pieces also arrive one after another.",
    how: ["Switch on and save.", "On the site, scroll to any chapter, then hover its title."],
    preview: "/?demo=splittext",
  },
  wordscrub: {
    title: "Subtitles light up word by word",
    what: "The sentence under each chapter title starts faint and fills in word by word as you scroll, as if it's being read to you.",
    how: ["Switch on and save.", "On the site, scroll slowly past a chapter title."],
    preview: "/?demo=wordscrub",
  },
  footername: {
    title: "Giant name at the end",
    what: "At the very end of every page, your nickname rises from the floor in huge letters that light up under the mouse.",
    how: ["Switch on and save.", "It uses your nickname (or your full name if there's no nickname)."],
    preview: "/?demo=footername",
  },

  // ----- scrolling -----
  sheets: {
    title: "Chapters as stacked sheets",
    what: "Each chapter gets rounded top corners and a soft shadow, and slides over the previous one like a stack of sheets. Techy and Paper keep their straight edges.",
    how: ["Switch on and save.", "On the site, scroll between any two chapters."],
    preview: "/?demo=sheets",
  },
  ghost: {
    title: "Giant chapter marks",
    what: "A huge outlined chapter code (like G3) sits behind each chapter and drifts sideways as you scroll.",
    how: ["Switch on and save.", "It shows each section's code, set in its Section settings. Without a code it shows the chapter's number."],
    preview: "/?demo=ghost",
  },
  ribbons: {
    title: "Sliding headlines",
    what: "A slanted band runs across the page before each chapter, repeating that chapter's name. It takes on the look of your theme: wavy on Ocean, a terminal on Techy, neon on Retro, torn newsprint on Paper.",
    how: ["Switch on and save. This switch turns them all on or off.", "To hide one, untick that section under “Sliding headlines” lower on this page, or in that section's own settings. “Belt size” there makes all of them thicker or thinner.", "The text comes from each section's emoji and title."],
    preview: "/?demo=ribbons",
  },
  velocity: {
    title: "Ribbons react to scroll speed",
    what: "The skills strip and the ribbons speed up and lean while visitors scroll fast, and run backwards when they scroll up.",
    how: ["Switch on and save.", "On the site, scroll quickly past the bottom of the hero or a ribbon, then back up."],
    preview: "/?demo=velocity",
  },
  imgreveal: {
    title: "Photos wipe in, grids drift",
    what: "Photos further down the page wipe into view with a slow zoom the first time they appear, and photo-grid columns move at slightly different speeds on computers.",
    how: ["Switch on and save.", "On the site, scroll down to any section with photos."],
    preview: "/?demo=imgreveal",
  },
  totop: {
    title: "Progress ring",
    what: "A small round button at the bottom right fills up as visitors move down the page. Clicking it flies back to the top.",
    how: ["Switch on and save.", "It appears after scrolling down a little."],
    preview: "/?demo=totop",
  },
  scrollhint: {
    title: "Scroll-down hint",
    what: "A small button at the bottom of the screen tells visitors the page goes on. On the homepage it names the next section (Next: Adventures) and goes there when clicked; on longer pages it says More below. It hides while the page moves and at the very end. Computers show a mouse with a rolling wheel, phones show arrows running down.",
    how: ["Switch on and save.", "The hero has its own hint: its words (Scroll to begin) are under Hero, Scroll hint."],
    preview: "/?demo=scrollhint",
  },

  // ----- hover -----
  smartcursor: {
    title: "Smart cursor",
    what: "The ring that follows the mouse grows and says what a click will do on everything: Open on a project, Explore on a trip, View on a photo, Read on a post, React on an emoji, Vote on a poll, Drag on a floating emoji, Jump in the menu, Visit on your links, Send, Download, and more. It stretches along its path when moving fast. Needs “Mint cursor + connecting dots” on.",
    how: ["Switch on and save.", "On the site, move your mouse over cards, photos and floating emojis."],
    preview: "/?demo=smartcursor",
  },
  spotlight: {
    title: "Lit-up borders",
    what: "The borders of cards near the mouse light up in your accent colour, including the neighbouring cards. The Say hello box also gets a slowly turning edge of light.",
    how: ["Switch on and save.", "On the site, move your mouse across a group of cards."],
    preview: "/?demo=spotlight",
  },
  ambient: {
    title: "Chapter background glow",
    what: "A soft glow follows the mouse over each chapter's background, and a dim patch of colour drifts behind it on every device.",
    how: ["Switch on and save.", "On the site, move your mouse over the empty space in a chapter."],
    preview: "/?demo=ambient",
  },
  liquid: {
    title: "Colour pours into buttons",
    what: "When the mouse enters a button, its colour spreads out from exactly where the mouse came in, and drains away when it leaves.",
    how: ["Switch on and save.", "On the site, hover “See all”, your social links or the role chips."],
    preview: "/?demo=liquid",
  },
  navpill: {
    title: "Sliding menu highlight",
    what: "A highlight slides between menu links as the mouse moves and rests on the current section; labels roll over on hover. The menu bar also gets slimmer once visitors scroll.",
    how: ["Switch on and save.", "On the site, move your mouse along the top menu."],
    preview: "/?demo=navpill",
  },

  // ----- fun -----
  bannerfall: {
    title: "Things fall from the banner",
    what: "When the hanging banner is pulled down, things pour out from under it in the style of your theme. Ocean: water drops that splash. Paper: sheets of paper fluttering down. Techy: falling code. Retro: neon pixels. Sunset: embers. Forest: leaves. Candy: sweets and sprinkles. Playful: bouncing shapes. Night: stars. Day: petals.",
    how: ["Switch on and save.", "Write a banner under Dashboard → Hanging banner, or use Preview to see a sample.", "To see another theme, add it to the address: /?demo=banner&theme=ocean"],
    preview: "/?demo=banner",
  },
  reactfx: {
    title: "Reaction emojis come alive",
    what: "A soft wave runs through the reaction bars on screen every few seconds. With a mouse, the emoji under it jumps up and grows while its neighbours lean away, and each one moves its own way: the heart beats, the fire flickers, the laughing face shakes, the mind-blown face pops and the hands clap. Clicking sends out a bigger burst of that emoji.",
    how: ["Switch on and save (“Emoji reactions on entries” must be on too).", "On the site, move your mouse along any reaction bar."],
    preview: "/?demo=reactfx",
  },
  reactions: {
    title: "Emoji reactions",
    what: "Every entry gets ❤️ 🔥 😂 🤯 👏 buttons. A reaction carries the name and avatar of the visitor's pass (from the Terms box). New ones show up in your bell and Inbox → Reactions, and go by on the card's LIVE strip. Someone without a pass types a name once, and only you see that one.",
    how: ["Switch on and save.", "On the site, tap an emoji under any card or entry.", "See who reacted to what in Inbox → Reactions."],
    preview: "/?demo=reactions",
  },
  confetti: {
    title: "Confetti on poll votes",
    what: "A burst of confetti when a visitor votes in a poll.",
    how: ["Switch on and save.", "Add a poll: in a section, type a title, choose “Poll” and press Add.", "On the site, vote in it."],
    preview: "/?demo=confetti",
  },
  plane: {
    title: "Paper plane on “Say hello”, and the chat's sending animation",
    what: "After a visitor sends the Say hello form, their message flies away as a ✈️ paper plane. In a Connect section laid out as Chat window, it's the sending animation instead: the message lifts out of the box into the chat, a paper plane takes off from the send button, the ticks turn blue and a tag pops up saying whether it waits for your approval to go on the wall. Off, the message still appears in the chat with its ticks, without the movement.",
    how: ["Switch on and save.", "On the site, send a message from the Connect section (it arrives in your Inbox)."],
    preview: "/?demo=plane",
  },
  surprise: {
    title: "🎲 Surprise me",
    what: "A 🎲 button in the menu bar (and in the footer) that opens a random entry from your site.",
    how: ["Switch on and save.", "On the site, click 🎲."],
    preview: "/?demo=surprise",
  },
  explorer: {
    title: "Explorer badge",
    what: "When a visitor has scrolled through every section of the homepage, they get a “🏆 Achievement unlocked: Explorer!” message with confetti (once per browser).",
    how: ["Switch on and save.", "On the site, scroll all the way through the homepage."],
    preview: "/?demo=explorer",
  },
  party: {
    title: "Secret party mode",
    what: "Typing your secret party word (or the Konami code) starts 6 seconds of disco colours, raining emojis and confetti.",
    how: ["Switch on and save.", "Set the word above under “Secret party word”.", "On the site, type the word anywhere (not inside a text box)."],
    preview: "/?demo=party",
  },
  sparkles: {
    title: "Click sparkles",
    what: "Your hero emojis burst out wherever someone clicks on the site.",
    how: ["Switch on and save.", "On the site, click anywhere. The emojis come from “Floating emojis” on G0 · Hero."],
    preview: "/?demo=sparkles",
  },
  visitors: {
    title: "“People here now” counter",
    what: "Shows “3 people here right now 👀” at the top of the homepage. You also see the number on your dashboard Overview. No names or addresses are stored.",
    how: ["Switch on and save.", "Open your site on two devices to see it count."],
    preview: "/?demo=visitors",
  },
  game404: {
    title: "404 mini game",
    what: "When someone opens a page that doesn't exist, they can play “catch the runaway compass” (3 catches) before heading home.",
    how: ["Switch on and save.", "Visit any made-up address on your site, like /abc."],
    preview: "/oops-this-page-wandered-off",
  },

  // ----- layout -----
  tripfx: {
    title: "Boarding passes: a vehicle travels the route, stamps thump",
    what: "A section laid out as Boarding passes (like Adventures) shows each entry on a dashed route, in a frame chosen by its Subsection: a quest gets a camera, a bucket list a note with ticks, “Through my eyes” a polaroid, “Moments” a postcard, and anything else a boarding pass. With this on, a small vehicle travels along the route to the entry you're on, frames slide in as they arrive, stamps thump down, a pass's barcode gets scanned, a camera's shutter flashes, a note's tick pops on and its little bucket's handle swings. With it off, the frames and the route stay, without the movement. What a pass says, the vehicle and a note's tick lines are all on the entry's page in the dashboard, and the stamp comes from its Status.",
    how: ["Switch on and save.", "To use it on another section, choose “Boarding passes” as its layout, under Section settings."],
    preview: "/?demo=tripfx",
  },
  awardfx: {
    title: "Achievement wall: a spotlight travels along and each card comes alive",
    what: "A section laid out as Achievement wall (like Growth) hangs each entry on a wall, and the whole card looks like the thing itself. Its Subsection picks the card: hall of fame gets a star on the red carpet; skills, certificates, courses or degrees a certificate; career, jobs or milestones an RFID staff card, bright if you still work there and faded if not; anything else a newspaper front page, or a card mended in gold if its Mood is heavy. A museum spotlight travels along the wall and wakes each one: a staff card taps a reader and says Access granted, a certificate signs itself and its seal thumps down, a front page spins in, a mended card cracks apart and heals, and a star spins down as cameras flash. Off, the cards stay and only the movement and the spotlight go.",
    how: ["Switch on and save.", "To use it on another section, choose “Achievement wall” as its layout, under Section settings."],
    preview: "/?demo=awardfx",
  },
  notefx: {
    title: "Notes: the toy, the lantern, the magnet, the CD player and the other cards come alive",
    what: "A section laid out as Notes (like Me) shows each entry as the card its Subsection names: the unfiltered manual (or about, bio, who) gets an instruction manual with your photo on the cover and the text as numbered steps; beliefs or values a hand-painted protest sign; currently obsessed with (or now, playing, watching, reading) a story with its picture filling the card; random facts a shiny collectible card with its number. Anything else stays a plain note. With this on, the cards move as they arrive and when you point at them: the manual opens and its warning sticker slaps on, the sign waves, the story's bars run and its sticker pops, the card tilts and light sweeps across it. The drawn cards, chosen under Looks like, each play a short show of their own as they come on screen: the toy talks, the lantern wanders, the magnet turns, the disc spins, the book looks around and opens, the TV changes channel, the pen writes and the bottle sprays. Off, all of them stay, standing still, and their buttons still work.",
    how: ["Switch on and save.", "To use it on another section, choose “Notes” as its layout, under Section settings."],
    preview: "/?demo=notefx",
  },
  fullfx: {
    title: "Full view: an opened note arrives piece by piece",
    what: "When a visitor opens a card in a section laid out as Notes (like Me), its full view is a page built from parts: the picture, the title, its details as little stamped cards, a pull quote, the story, more pictures, tags, buttons and reactions. With this on, the parts arrive one after another, the way that entry's dashboard page says (unfolding, rising or zooming in), the detail cards sit a little crooked and straighten when pointed at, and the picture lifts under the mouse. Off, the page is the same, standing still. The layout, the background, the opening and where each part sits are set per card in the dashboard, under Full view.",
    how: ["Switch on and save.", "Open a card in Me with its Full view button to see it.", "To change one card's full view, open that section in the dashboard, pick the card and use the Full view side."],
    preview: "/?demo=fullfx",
  },
  scrapfx: {
    title: "Scrapbook pages: a marker travels along and each page comes alive",
    what: "A section laid out as Scrapbook pages (like Life) shows each entry as a page torn from a scrapbook, chosen by its Subsection: a photo diary gets a diary page with a taped photo and the date in the corner; where you've lived a scrap of map with a pin and the place on a red label; rituals a habit tracker with its days ticked; random snapshots a pile of photos under a paperclip. Tags are stickers, and the tape takes the colour of the entry's Mood. Under Looks like, an entry can also be a card that goes through its pictures, one a press, with its story on the back: a tin trunk, a signed school shirt, a campus lift, a concert, a penalty kick, a tea stall or a gym. With this on, a marker travels along the bottom of the row, and the page it reaches comes alive: it lifts, its tape gets pressed down, the pin drops onto the map, the ticks pop on one by one and the photos fan out, and a card with a trunk, a lift or a stage brings out its next picture. With it off, the pages stay, without the marker or the movement, and pressing a card still brings the next picture. Which page an entry gets, and a ritual's ticked days, are on the entry's page in the dashboard.",
    how: ["Switch on and save.", "To use it on another section, choose “Scrapbook pages” as its layout, under Section settings."],
    preview: "/?demo=scrapfx",
  },
  chatfx: {
    title: "Chat window comes alive: messages pop in, typing dots, hearts, a moving wallpaper",
    what: "A Connect section laid out as Chat window (like Connect) shows your links, the wall and the Say hello box as one messenger window. With this on, it moves like a real chat: when someone scrolls to it the notes pop in one by one, you show typing dots and your greeting bubbles arrive one after another; your photo has a turning ring and your availability dot pulses; links slide in and their logos bounce when pointed at; while a visitor types, their own typing bubble shows; a double-tap on any bubble pops a heart; sending sets off a little burst; and the wallpaper drifts. With it off, the chat is the same, standing still. Everything in the window (photo, name, availability, links and their logos, greeting, automatic reply, quick starters, wallpaper, bubbles, pieces) is set in Connect's live editor in the dashboard.",
    how: ["Switch on and save.", "To change what the chat says or how it looks, open Connect (G8) in the dashboard."],
    preview: "/?demo=chatfx",
  },
  comicfx: {
    title: "Comic strip: a brain flies along and pops each panel",
    what: "A section laid out as Comic strip (like Feed) shows each entry as a comic panel. Its Subsection picks the panel: hot takes get a jagged shout with flames, poems a night sky, sayings a fridge door with magnets, on repeat a spinning record, vibing waves in the Mood's colour, a brain dump a bin of thoughts, chaos words on scraps with paint flying, quick fire a quiz show, and anything else a speech bubble. Polls are voted on by tapping the art: overrated or underrated gets a balance scale that tips, quick fire gets buzzers, and any other poll goes by its options: 2 a face-off, 3 slashes, 4 small panels, 5 or more big buttons. With this on, a small brain flies along the row, and the panel it reaches comes alive. With it off, the panels stay and votes still work, without the brain or the movement. What each panel shows, and its sound effect, are on the entry's page in the dashboard.",
    how: ["Switch on and save.", "To use it on another section, choose “Comic strip” as its layout, under Section settings."],
    preview: "/?demo=comicfx",
  },
  studyfx: {
    title: "Study shelf: a lamp travels along, and what it reaches comes alive (TVs, books, phones, experiments)",
    what: "A section laid out as Study shelf (like Influences) shows each entry as the object its Subsection names, standing on a shelf: a book, a TV player, a framed portrait, a phone or a note. With this on, a small lamp travels along the shelf. Whatever it reaches wakes up: a TV powers on and its screen comes alive, a book lifts off the shelf as the light crosses its cover and letters drift up from it, a phone wakes, connects, loads its page, refreshes, pings and gets a double-tap with hearts, and a portrait straightens. A card drawn as an experiment (a shredded page, a water tank, a seeing stone…) plays a short show of what it does, then waits to be touched. A picture added to a book becomes its whole cover, whatever its shape, with the writing on it. With it off, the objects and the shelf stay, without the lamp or the movement. Sound and video you add still play when you press Play. What each object shows is on the entry's page in the dashboard.",
    how: ["Switch on and save.", "To use it on another section, choose “Study shelf” as its layout, under Section settings."],
    preview: "/?demo=studyfx",
  },
  windowfx: {
    title: "App windows pop open, with a bouncing dock",
    what: "A section laid out as App windows (like Made) shows each project as a small app window on a desktop, with a dock of icons below. With this on, windows pop open as they arrive, their address bar fills like a page loading, and the dock's icons grow under the mouse and bounce when clicked. Projects drawn as the thing they are (a spacecraft panel, an app on a phone, a small game) play a short show as they come on screen. With it off they look the same but stay still; their buttons, lens and game still work.",
    how: ["Switch on and save.", "To use it on another section, choose “App windows” as its layout, under Section settings."],
    preview: "/?demo=windowfx",
  },
  bento: {
    title: "Bento grid for card sections",
    what: "Card sections (like Made) with 3 or more entries get mixed tile sizes: the first (featured) entry gets a big tile, every 4th a wide one.",
    how: ["Switch on and save.", "Pin an entry (“Pin / feature at the top”) to put it in the big tile."],
    preview: "/?demo=bento",
  },
  flip: {
    title: "Flip cards for list sections",
    what: "List sections (like Influences) become cards that flip over on hover: the front shows the title, the back shows why it matters (from the story text).",
    how: ["Switch on and save.", "Write a short story for each entry: that's what the back of the card shows."],
    preview: "/?demo=flip",
  },
  lightbox: {
    title: "Photo viewer for photo sections",
    what: "In photo-grid sections (like Life), clicking a photo opens it full screen. Arrows, swipe and Esc work, and videos play. It steps through every photo and video in the section.",
    how: ["Switch on and save.", "On the site, click any photo in the Life section."],
    preview: "/?demo=lightbox",
  },
  bottombar: {
    title: "App-style menu on phones",
    what: "On phones, a bar with each section's emoji sits at the bottom of the screen, like an app. The current section is highlighted.",
    how: ["Switch on and save.", "Open your site on a phone, or make your browser window very narrow."],
    preview: "/?demo=bottombar",
  },
};
