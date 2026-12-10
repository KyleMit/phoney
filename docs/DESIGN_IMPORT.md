# Design import guide

The designer's entry point for the next design round. Phoney was ported from
the v1 HTML prototypes (`*.dc.html`). After the port, **this repo is the only
source of truth**; the prototypes are not kept.

## Bringing in the next design round

1. Work out what changed between the old and new prototype (keep the last
   round's files on the design side; this repo doesn't).
2. Find the code with the map below. Styles live in each area's CSS modules
   with the prototype's literal values; text and content live in `data/`.
3. Copy values as they are. The box model matches the prototypes
   (`content-box`), and the idiom table further down covers the rest.
4. Before changing something back to match the prototype, check that app's
   deviations below. Most differences are deliberate fixes.
5. A new icon name goes in that area's `icons.ts`.
6. Run `npm run check`, then `npm run test:e2e` (it builds and checks the app
   offline), and look at the screen at 412px wide and at 360px.

## Map: design file -> code

| Design file        | Code                    |
| ------------------ | ----------------------- |
| `Phoney.dc.html`   | `src/shell/`            |
| `Keyboard.dc.html` | `src/shell/keyboard/`   |
| `AppIcon.dc.html`  | `src/shell/AppIcon.tsx` |
| `<App>.dc.html`    | `src/apps/<app>/`       |

### Inside the shell

| Part of the design                                       | Code                                                     |
| -------------------------------------------------------- | -------------------------------------------------------- |
| Wallpaper, search pill, weather/clock widget, grid, dock | `src/shell/launcher/Launcher.tsx`, `wallpapers.ts`       |
| App drawer                                               | `src/shell/launcher/AppDrawer.tsx`                       |
| Search screen and its pictures                           | `src/shell/launcher/SearchScreen.tsx`, `searchData.ts`   |
| Status bar / nav bar                                     | `src/shell/chrome/StatusBar.tsx`, `NavBar.tsx`           |
| Quick settings shade and notification list               | `src/shell/chrome/QuickSettings.tsx`                     |
| Heads-up notification, toast, flashlight/eye filters     | `src/shell/chrome/Overlays.tsx`                          |
| Recents, app open/close animation                        | `src/shell/layers/Recents.tsx`, `placement.ts`           |
| Call screen                                              | `src/shell/call/CallScreen.tsx`, `callState.ts`          |
| Sound effects, nursery tunes                             | `src/shell/phone/sound.ts`, `tunes.ts`                   |
| What Back does, in which order                           | `src/shell/nav/navReducer.ts` (`backStep`)               |
| App names, colours, nav bar colours, launcher order      | `src/apps/registry.ts`                                   |
| App icon colours and glyphs                              | `src/shell/AppIcon.tsx`                                  |
| Status bar, nav bar and keyboard heights; desktop frame  | `src/shell/layout.ts`                                    |
| Keyboard layout, long-press digits                       | `src/shell/keyboard/keys.ts`, `Keyboard.tsx`             |
| Emoji, GIFs, stickers, text faces                        | `src/shell/keyboard/data/emoji.ts`, `KeyboardPanel.tsx`  |
| Keyboard themes                                          | `src/shell/keyboard/data/themes.ts`                      |
| Swipe-typing words, mic phrases                          | `src/shell/keyboard/data/dictionary.ts`, `swipeMatch.ts` |
| Wiring it all together, the services apps receive        | `src/shell/PhoneShell.tsx`, `src/shell/phone/types.ts`   |

### Tokens

Shell colours, radii, shadows, easing and font stacks are CSS custom
properties in `src/styles/tokens.css`. Each app keeps its own small palette in
its CSS module, as literal values copied from its prototype. Keyframes used
across areas (the GIF animations Chatter shows) are in
`src/styles/animations.css`.

## Icons

Material Symbols Rounded, weight 400, rendered by `<Icon name size fill />`
(`src/shell/Icon.tsx`). Prototype span -> code:

```html
<span
  style="font-family:'Material Symbols Rounded'; font-size:28px; font-variation-settings:'FILL' 1"
  >call</span
>
```

```tsx
<Icon name="call" size={28} fill />
```

Each area lists the names it uses in an `icons.ts` file; the build inlines
exactly those glyphs as SVG. Using a name that isn't listed is a type error;
listing one that doesn't exist fails the build.

## How an app is laid out

`src/apps/calculator/` is the reference port; every app follows it.

| File               | Holds                                                                                           |
| ------------------ | ----------------------------------------------------------------------------------------------- |
| `index.tsx`        | The app root: `export default memo(App)`, receiving `AppProps` (`phone`, `sb`, `intent`).       |
| `<App>.module.css` | Styles, with the prototype's literal values. Keyframes keep the prototype's names (`ca-shake`). |
| `engine.ts` etc.   | Logic with no React in it (rules, parsing, data). This is where unit tests go.                  |
| `data/*.ts`        | Content as typed data: contacts, chats, posts, puzzles, tunes. Re-skin here.                    |
| `components/`      | Screens and parts, once `index.tsx` gets big. Keep files reasonably small.                      |
| `*.test.ts(x)`     | Logic tests, plus a few component tests through `renderApp()` from `src/test/renderApp.tsx`.    |
| `icons.ts`         | The Material Symbols names the app uses.                                                        |

Fonts are self-hosted, latin subset only, one file per family in
`src/styles/fonts/`. An app imports the ones it uses
(`import '@/styles/fonts/nunito.css'`) and sets `font-family` from the
tokens (`var(--font-nunito)`), so a font only loads when its app opens.

Mapping prototype idioms to code:

| Prototype                                    | Code                                                                                          |
| -------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `style="..."` with fixed values              | a class in the CSS module                                                                     |
| `style="... {{ value }}"`                    | inline `style={{ ... }}` for that property only                                               |
| `style-active="..."`                         | a `:active` rule                                                                              |
| `<sc-if>` / `<sc-for>`                       | `&&` / `.map()`                                                                               |
| `applyIntent` in `componentDidMount/Update`  | `useIntent(intent, apply)`                                                                    |
| `this.ph.registerBack(id, fn)`               | `useBackHandler(id, fn)`                                                                      |
| `this.ph.*` (sound, toast, vibrate, ...)     | `phone.*` from props, or `usePhone()` in child components                                     |
| `componentDidMount` timers                   | `useInterval` / `useTimeouts` (`src/lib/timers.ts`), paused when hidden via `useAppVisible()` |
| state that should survive a reload           | `createStore` + `usePersistentState` (`src/lib/`)                                             |
| `{ x: 'kb-bounce .8s ...' }` style animation | the same string; global keyframes live in `src/styles/animations.css`                         |
| `vw` / `vh` in effects (snow, rain, videos)  | `cqw` / `cqh`: the phone's size, so effects stay inside the desktop frame                     |
| `box-sizing:border-box`                      | the same declaration. The default is `content-box`, as in the prototypes, so sizes copy as-is |

## Deviations from the prototypes

- **Icons are inline SVG, not the Material Symbols web font.** Same glyphs and
  sizing, but no font download, no flash of ligature text before the font
  loads, and only the glyphs in use ship. Three names the npm SVG set lacks
  (`auto_awesome`, `battery_saver`, `expand_more`) are vendored in
  `tooling/symbols-extra/`.
- **TypeScript is pinned to 6.0.x** because typescript-eslint does not yet
  support TypeScript 7.
- **Search picks the longest matching word.** "a big fire truck" shows the
  fire truck; the prototype matched "truck" first.
- **Shell options are URL parameters** instead of component props:
  `?wallpaper=Night&statusBar=0&sounds=0`.
- **Android's system Back gesture** works as the phone's Back button when the
  app is installed, so a swipe from the edge doesn't leave the app.
- **Quick settings and keyboard preferences are saved** (theme, recent emoji),
  so a reload doesn't reset them.
- **Updates never interrupt play.** A new version downloads in the background
  and is applied the next time the app is hidden.
- **Phones narrower than 412px show the design scaled down** instead of
  re-flowed. The prototypes are laid out for a 412px-wide phone; on 360-393px
  phones (most iPhones, many Androids) labels wrapped and ran into icons, e.g.
  Files' "Downloads" and Little Log's tiles. The screen still fills the phone
  ("full-bleed"), laid out at 412px and scaled with the same transform as the
  desktop frame (`fitPhone` in `src/shell/layout.ts`). Wider phones use their
  real width.
- **Full-screen effects measure the phone, not the window.** The phone frame is
  a size container and the prototypes' `vw`/`vh` became `cqw`/`cqh`. On a
  device they're equal; in the desktop frame `vw` measured the browser window,
  so snow, rain and video animations ran outside or off the phone.
- **No parental reset screen yet.** Every saved store falls back to its
  defaults if its data is missing, old or corrupt, and
  `clearAllPhoneyData()` (`src/lib/storage.ts`) is ready for a reset button.

### Calculator

- **No `eval`.** The prototype rewrote the expression into JavaScript and ran
  it with `Function()`. The port parses it with a small grammar
  (`engine.ts`), which also works under a strict Content Security Policy.
  Results match, and two inputs the prototype rejected now work: `−2^2`
  (= −4) and factorial after a bracket, like `√(9)!`.
- **The shake plays on every rejected key.** The prototype toggled the
  animation on and off, so every second mistake didn't shake.
- **History is saved** (last 30), per the README's "persist light state".
- **Small input fixes:** a lone leading `−` can't become another operator,
  `%` can follow a result, a digit after `²` inserts `×`, and the live
  preview uses the display minus (`−3`, not `-3`).

### Phone

- **The call log comes from `useCallLog()`**, not a `log` prop; Recents
  shows it on top of the pretend history.
- **Added contacts and favorites are saved.** Seed contacts stay in
  `data/contacts.ts`; favorites are saved as overrides on top of them.
- **Message opens Chatter for any contact with a `chat` id** in the data,
  instead of a hard-coded list of names.
- **Calling back from Recents keeps the caller's look and call type** (the
  prototype redialed unknown callers as a grey "#" voice call).
- **Recents times refresh every minute** ("Just now" becomes "1 min ago").
- **Back only clears the contact search while Contacts is showing**, and
  leaving Contacts closes its search keyboard.
- **Phone only stops a ringtone it started**, so leaving a contact doesn't cut
  off music another app is playing.
- **Small fixes:** the Favorites heading hides when empty; a name starting
  with an emoji gets the whole emoji as its section letter.

### Chatter

- **Short bubbles no longer wrap mid-word.** In the prototype the bubble's
  78% max-width was measured against its own shrink-to-fit row, so
  "Bubbles!!" broke as "Bubbl / es!!". Rows now span the thread.
- **Saved:** threads (capped at 100 messages per chat, including per-chat theme
  and quick reaction), muted chats and the Menu toggles. Waves, story
  seen-state, drafts and open sheets stay in memory.
- **Story progress is a CSS animation** (`ch-bar`) that advances on
  `animationend`; voice notes light their bars with CSS delays (`ch-lit`).
  Both pause with the app.
- **Typing dots are per chat**, so a reply pending in one chat never shows
  dots in another.
- **Opening a chat from a notification closes an open story first.**
- **The status bar turns light** while the camera or a story is open.
- **The camera ignores the shutter during its 450 ms flash**, and a pending
  shot is cancelled when the camera closes.
- **Recording auto-sends at 30 seconds** (the prototype's limit) and pauses
  while the app is hidden.
- **The thread resets its sheets, tray, picker and draft when switching
  chats.**
- **The pin icon is `keep`**, Material Symbols' current name for `push_pin`.
- **Kept as designed but worth a look:** the Alerts "new" highlight never
  shows (the prototype's condition is kept), and the Menu toggles are
  cosmetic apart from Vanish mode's placeholder text.

### Mochi

- **A running FOCUS! session is saved** and ends at a fixed clock time, so it
  survives a reload. One that ran out while Mochi was closed pays out when
  Mochi next opens. A saved session can't end more than its own length from
  now (guards against a clock turned back or corrupt data).
- **The reward is for the length the session started with.** The prototype read
  the setting at the end, so switching to 5 minutes mid-session paid 15 socks
  for 30 seconds.
- **Saved:** socks and scarves, bought items, the garden view, colour and hat,
  focus count and socks earned, and Settings (focus length, sounds). The door's
  unlock is worked out from the focus count instead of saved separately.
- **The countdown ticks once per shown second and only while Mochi is on
  screen.** The finish is one timeout that re-checks the clock when the screen
  comes back. The prototype re-rendered every 500 ms.
- **Every pop plays.** The prototype alternated `mo-pop` with an invisible
  animation, so every second change didn't pop. Tapping + on scarves pops the
  scarf, not the sock.
- **Pops keep the element's tilt and centring** (`translate`/`rotate`
  properties instead of `transform`, which `mo-pop` overrode).
- **While focusing, the speech bubble sits above the countdown** instead of
  behind it.
- **A newly bought balloon floats** after popping in; in the prototype it
  waited for the next purchase.
- **Finishing a session closes an open "Give up?" sheet.**
- **The room's fit is measured from its layout size** (ResizeObserver), so the
  shell's zoom and the desktop frame's scale can't skew it.
- **Tapping 🧹 again restarts the sparkles; a new reward restarts the rain.**
- **Kept as designed:** the stats week chart is pretend, scarves have no use
  beyond the counter, and the speaker mutes only Mochi's own sounds.
- **Re-import note:** `mo-pop` is defined in both `Mochi.module.css` and
  `components/Pet.module.css` (CSS Modules scope keyframes per file). Keep them
  equal.

### Clock

- **World clock uses real time zones** (`Intl` with IANA ids), so daylight
  saving is right all year. The prototype's fixed offsets were an hour off for
  half the year in London, Paris, Sydney, Toronto and Cairo. A fixed offset is
  the fallback if the device doesn't know a zone.
- **Timers and the stopwatch run on wall-clock timestamps.** A running timer
  still finishes, rings and notifies while Clock is hidden; the displays only
  tick while Clock is on screen.
- **Displays refresh on their own schedule instead of polling.** The clock face
  ticks on each second boundary (was every 250 ms), the timer ring 4× a second,
  and the stopwatch paints each animation frame without re-rendering React
  (was every 40 ms).
- **+1:00 on a paused timer adds a minute to what was left** instead of
  resetting it to 1:00.
- **Each alarm ring has its own 30-second cutoff**, so an earlier timer's
  cutoff can't silence a later one.
- **Clock only stops tunes it started.** Ringtone previews and Sleep sounds
  share one "now playing" state, so starting one turns the other off (the
  prototype left the other showing "on").
- **Back folds an open alarm only while Alarms is showing.**
- **Grammar:** "Alarm set for 1 hour from now" (no "1 hours" or "0 minutes"),
  and city offsets read "+1 hr".
- **Saved:** alarms, world clock cities and the bedtime schedule. Timers, the
  stopwatch and typed timer digits are lost on reload.
- **The Vibrate icon is `mobile_vibrate`**; the npm icon set has no
  `vibration`.
- **Each tab opens scrolled to the top**, and a new alarm's or city's pop-in
  doesn't replay when you come back to the tab.
- **Kept as designed:** alarms never actually go off, Bedtime mode and Sunrise
  alarm only toggle, and a one-off alarm says "Today" after its time has
  passed.
- **iOS limit:** when iOS freezes the PWA, a timer that ran out rings as soon
  as the app resumes.

### Files

- **Favorites and deleted pictures are saved** (`files.favorites`,
  `files.trash`). Delete only hides a picture: the ⋮ menu's Trash restores
  them, and says "Trash is empty 🗑️" only when it is.
- **After a delete the viewer shows the next picture** (the previous one if it
  was last), not the first.
- **Playing a video ends the song**, since the phone has one tune player, so the
  now-playing bar never shows a song that has stopped.
- **A playing video pauses when Files goes to the background** and stays paused
  on return. Songs keep playing.
- **Video progress can't drift.** The time comes from timestamps and the bar is
  one CSS animation (`fl-progress`), not a 100 ms interval.
- **Files only stops tunes it started**, and the now-playing bar clears at a
  song's expected end if another app's tune replaced it.
- **Status-bar icons turn light** while the picture viewer or video player is
  open.
- **Opening a search result closes the keyboard first.**
- **Counts are pluralized:** "1 item", "1 result".
- **Prototype delays dropped:** a video starts at once (was 80 ms), Next song
  plays at once (was 60 ms), and the search keyboard opens with the screen
  (was 40 ms).
- **Downloads picks by file type**, so deleting pictures never lists a file
  twice.
- **The `smartphone` icon is `mobile`**, its current Material Symbols name.
- **Kept as designed:** the search pill's mic only opens search, and song
  lengths are labels (a video's tune can end before its 12 s).

### Crew

- **Star channel really stars.** The channel moves into Starred and is saved,
  and its switch updates in place.
- **Search finds DMs by name.** The prototype compared a lowercase query
  against "Bear", so DM names never matched. Search lists at most 50 matching
  messages.
- **A reply that lands while you're elsewhere marks its channel unread**, and
  tapping its notification opens Crew Home behind the channel and highlights
  the reply (`intent: { chan, msg }`).
- **You has a persistent Notifications switch.** Turning it off silences
  Crew's notifications while leaving in-app conversations active.
- **The reaction sound only plays while that channel is open.**
- **Messages pop in only when they arrive while the channel is open**, instead
  of every sent message replaying its pop on each visit.
- **The composer keeps its last line and caret in view** past its 110px
  limit.
- **"New message to…" includes channels you created** and skips read-only
  channels.
- **Attachments and keyboard stickers keep the typed draft.** Photos,
  drawings and the playroom location use bundled artwork. Files and message
  cards open the same picture viewer with reactions on the original message.
- **Saved:** sent messages (100 per channel), reactions, created channels,
  starred, muted, collapsed sections, unread counts, Recent and status emoji.
  To-dos, Saved and Activity are persisted too. Drafts and search stay in memory.
- **Collapsing a section keeps its unread conversations visible.** Channel
  and workspace tiles use pictures, and a workspace friend opens their DM.
- **Create a channel from a picture or a typed name.** Created channels can
  be left from their Info sheet. The typed-name keyboard opens on demand.
- **Quick cards show live counts.** Catch up reads one conversation at a time,
  To-dos can be checked off, and Saved opens the original message.
- **Activity records simulated replies and reactions.** The badge clears on
  opening Activity, and exposed rows lose their tint after leaving the tab.
- **Replies run independently in each conversation.** A new send replaces
  the pending reaction and reply for that conversation. Sent messages have
  local-day dividers, and old messages keep their first observed date.

### Hubbub

- **Saved:** votes, awards, saved and hidden posts, joined communities and read
  inbox items (`hubbub.activity`); my posts (last 50) and my comments with
  their replies (last 200).
- **My posts and comments show a live age** ("now", "5m", "2h") instead of a
  permanent "now", since they're saved.
- **Back from a post opened in search returns to the results**, with the query
  kept. Each feed keeps its scroll position when you come back to it.
- **The reply notification opens the post** (`intent: { post }`), and the
  `recv` sound plays only if that post is open.
- **Status-bar icons turn light** over the coloured community and post headers.
- **Seed comment scores on my posts stay small.** The prototype's
  `27 + id*3` with a timestamp id showed billions.
- **Tapping Post doesn't reopen the keyboard** (the click bubbled to the box in
  the prototype).
- **Only newly posted comments pop in, and the upvote bounce plays only on the
  tap**, instead of replaying whenever the screen re-mounted.
- **Contributions = my posts + my comments** (the prototype counted posts I had
  commented on).
- **Create preselects a community only when started from its page.**
- **A new post's upvotes stop growing while Hubbub is hidden.**
- **Worth a design look:** hidden posts can't be unhidden (there's no UI for
  it, and hiding is now saved), saved posts have no list, and three of the
  five trending topics ("puppy", "fire", "cupcakes") find nothing.

### Little Log

- **Timers use wall-clock start times**, so sleep, nursing and bath times stay
  right while the app is hidden, the screen is off, or after a reload. Only
  the display pauses while hidden.
- **The sleep timer is per child.** The prototype's one shared timer saved a
  sleep started for Baby to whoever was selected when it stopped.
- **A nursing or bath timer left on screen reopens its page after a reload.**
  Closing the page still ends it.
- **Timer faces show h:mm:ss from an hour on** (the prototype's mm:ss read
  480:00 after 8 hours).
- **Logged items are saved with timestamps** (newest 200 per child), so tiles
  age: "Just now", "5 min ago", "2 hours ago". The pretend history ("77 days
  ago") shows until something is first logged for that child.
- **Saved:** selected child, log entries, running timers, reminder bells,
  milestones, the bedtime checklist and Settings (Sounds, Reminders, Metric).
- **The emoji burst replays on every tap.**
- **`expand_less` is `expand_more` turned 180°**; the npm icon set has no
  `expand_less`.
- **Kept as designed:** reminders only show a toast, Reports use the pretend
  week, "Naps today" is fixed at 2, Metric and Reminders change nothing, and
  the milk type isn't stored with a bottle.

### Puzzles

- **Crossword letters and solve time are saved per puzzle**
  (`puzzles.crosswords`), with pencil and reveal marks, so opening the other
  crossword no longer wipes the first.
- **The crossword timer counts time spent on the puzzle.** It pauses while the
  puzzle isn't on screen and is saved with the letters; the prototype counted
  wall-clock time from the first open.
- **Reopening a crossword puts the cursor on the first empty square**, with
  pencil off.
- **A wrong but full grid stays editable.** "You filled it in!" still shows,
  and after "Check my answers" the red letters can be fixed for "You solved
  it!". The prototype locked typing once the grid was full.
- **A solved crossword is locked until it's cleared** (no keyboard, backspace or
  ••• reveal), and typing over a full grid celebrates only when it becomes
  correct.
- **Saved:** crossword settings (Show timer, Skip filled squares) and Letter
  Hive's found words.
- **Every Letter Hive mistake shakes and every message floats up afresh**, and
  Shuffle slides the letters to their new spots (the prototype's transition
  never ran because its list was keyed by position).
- **Match Up's refresh cancels a pair still being settled.**
- **Letter Hive's "NEW" badge sits above the hexagons**, which covered it in
  the prototype.
- **Kept as designed:** the solved count, nudges and Me stats are per session,
  and Saturday is "today" in Your week.
