<p align="center">
  <a href="https://davidyen1124.github.io/minibar-panic/"><img src="docs/showcase.jpg" width="900" alt="Seven phone screenshots of Minibar Panic in a row: the title door with a panicking guest in a bathrobe hugging stolen snacks; a beer bottle dragged out mid-sip with its sensor ring counting down; a red laser SENSOR SWEEP; a FRIDGE TANTRUM throwing the whisky and the nuts off their shelves; a furious housekeeper peeking in under FREEZE!; a black raccoon paw reaching in for the champagne under RACCOON!; and the folio, $200 charged, stamped CARD DECLINED" /></a>
</p>

<h1 align="center">Minibar Panic</h1>

<p align="center">
  <b>Sip it. Slip it back. Don't get charged.</b><br />
  A hotel minibar game for people who have looked at a $12 bottle of water and felt something snap.
</p>

<p align="center">
  <a href="https://davidyen1124.github.io/minibar-panic/"><b>🍾 Check in → davidyen1124.github.io/minibar-panic</b></a>
</p>

---

It's 10 PM in Room 714. You're hungry, you're thirsty, and the only food within 40 feet is a glowing fridge that
charges $16 for a chocolate bar. You read the little card on top: *"This minibar is sensory activated."* Anything
lifted for more than a few seconds goes straight onto your room bill. **Even if you put it back.**

So you do what any reasonable adult does. You lift a mini whisky out, take a sip, and slam it back onto its glowing
spot before the sensor notices. Then you do it again. And again. Until 11 AM checkout, or until your card declines,
whichever comes first. (It's the second one. It's always the second one.)

Real minibars actually work like this: weight and infrared sensors bill the room when an item leaves its spot for
more than 30 to 60 seconds. The game gives you about three, because the hotel would like a word.

## How to freeload

| Do this | And this happens |
| --- | --- |
| **Drag** an item off the shelf | Its sensor wakes up and a ring starts counting down over it. The hotel's accountant sits up in bed. |
| **Hold** it | You sip. Sipping is your score. That's the whole economy. |
| **Slip it back** on its glowing spot | Banked. Every clean return builds your combo. The sensor squints, but it can't prove anything. |
| **Put it back with almost no ring left** | **CLOSE CALL! ×2.** Your heart rate is not part of the scoring, but it should be. |
| **Sip the yellow chip's item** | **CRAVING CRUSHED! ×2.** You didn't even want gummy bears. Now you need them. |
| **Drink a bottle dry** and put it back | *"Topped up with tap water 💧"*. Nobody will ever know. Housekeeping will know. |
| **Leave it out too long** | Charged to Room 714. The folio prints it in a font that feels personal. |
| **Go over $150** | Card declined. You are escorted from the game by your own sense of shame. |

The champagne split is $68 and its sensor is the least patient thing in the building. Expensive means twitchy. Just
like you after the third mini gin.

## The night gets worse

Every so often the hotel tries something. New tricks unlock as the night goes on, like a boss rush, but the boss is
hospitality.

- **🚨 SENSOR SWEEP!** The eye on the ceiling fires a red laser down the fridge. Anything not on its spot when the
  beam passes is billed on the spot. Hide the evidence. Hide it *now*.
- **🧊 FRIDGE TANTRUM!** The fridge throws a fit and flings your items off their shelves. Every one of them is now
  "lifted". The fridge does not care whose fault that was.
- **🛎️ KNOCK KNOCK!** Housekeeping peeks in. **FREEZE.** Move too much while she's watching and it's a $25
  restocking fee. Stand very still. Become furniture. You are a lamp.
- **🌑 BLACKOUT!** The lights go out. The sensors don't.
- **🦝 RACCOON!** A paw comes in from the side, drags something off its spot and drops it, sensor still counting.
  Snatch it back mid-heist (**SNATCHED BACK!**) or get it home yourself, or the raccoon's snack goes on your bill.
  Nobody knows how it got to the 7th floor. Nobody asks.

<table>
  <tr>
    <td width="33%"><img src="docs/housekeeping.jpg" alt="A housekeeper with a feather duster leans in from the right edge of the screen, glaring sideways at a whisky bottle the player is holding" /></td>
    <td width="33%"><img src="docs/raccoon.jpg" alt="A black raccoon paw reaches in from the left and grabs the champagne split off the middle shelf, under the banner RACCOON!" /></td>
    <td width="33%"><img src="docs/declined.jpg" alt="The hotel folio for Room 714: two champagne splits, two restocking fees, whisky, vodka and fancy nuts, $200 charged, $187 freeloaded, rank Sticky fingers, stamped CARD DECLINED" /></td>
  </tr>
  <tr>
    <td align="center"><sub>She has seen things. She will see this.</sub></td>
    <td align="center"><sub>The $68 champagne, mid-heist. The raccoon is not on the room. You are.</sub></td>
    <td align="center"><sub>$187 freeloaded, $200 charged. Technically a loss. Spiritually a win.</sub></td>
  </tr>
</table>

## Ranks

Your folio rates how much you freeloaded, because the hotel keeps score too.

| Freeloaded | You are |
| --- | --- |
| $0+ | Honest guest (derogatory) |
| $100+ | Sticky fingers |
| $300+ | Minibar bandit |
| $600+ | Sensor whisperer |
| $1,000+ | Legend of Room 714 |

Hit **Share** to tell everyone you freeloaded $507 from a hotel minibar and got your card declined anyway. 🍾🚨

## FAQ

**Is this how real minibars work?**
Yes, and that's the scary part. Many hotel minibars bill on weight or infrared: lift something, the sensor starts a
timer, and if it's not back in time, it's on your bill, even if you never opened it. This game is a documentary with
a shorter timer.

**Why can't I zoom?**
Because a double tap on a bottle should be two grabs, not iOS deciding you'd like a closer look at the cola. iOS
ignores `user-scalable=no`, so the page is `touch-action: none`, swallows stray touchends, Safari's pinch `gesture*`
events, two-finger moves, ctrl/⌘ + wheel and ctrl/⌘ +/−/0. `npm run zoom` checks it all still holds.

**Why is the fridge so tall on my laptop?**
Minibars are tall. The fridge fills a phone and becomes a tall column on a desktop, with Room 714 blurred out behind
it. Turn your phone sideways and it politely asks you to turn it back.

**Can I get my $150 back?**
No. Please see the front desk. The front desk is closed.

## How it was made

- **Research**: about 150 hotel minibar photos from Google Images: open fridges, door shelves, sensor trays,
  *"sensory activated"* warning cards, hotel rooms at night. They became contact sheets in `assets-src/art/ref/`
  (kept local, never committed) and were only ever attached to the art briefs as reference.
- **Art**: every picture was drawn by the image model in Codex CLI (its built-in `image_gen`), one `codex exec` per
  picture, driven by `scripts/gen.mjs` from the briefs in [`assets-src/art/manifest.mjs`](assets-src/art/manifest.mjs).
  A concept picture comes first and sets the look; the other 20 are drawn with it attached, so the vodka and the
  raccoon agree on what kind of game this is. Originals are in `assets-src/art/raw/`, and `scripts/art.mjs` trims
  them, resizes them, turns them into WebP and makes the icons and the social card.
- **Sound**: synthesised live with Web Audio ([`src/audio.js`](src/audio.js)): the knock, the laser, the raccoon's
  chitter, the clink of a well-timed return. There are no audio files. Phones also buzz when you get caught.
- **Code**: plain JavaScript and CSS with Vite. No framework, no backend, no minibar. Layout uses container query
  units, so everything scales with the fridge.

## Run it

```sh
npm install
npm run dev        # http://localhost:5173
npm run build      # static site in dist/
npm run gen        # draw any missing art (needs a logged-in Codex CLI)
npm run art        # assets-src/art/raw -> public/img, src/sprites.json, icons, og.jpg
npm run qa         # Playwright QA (needs the dev server; BASE=https://... for a deployment)
npm run zoom       # check that double taps and pinches cannot zoom the page
node scripts/docs.mjs   # the screenshots in this README
```

`npm run qa` loads 9 screen sizes in Chromium and 3 iPhones in WebKit. It checks every visible piece of text for
clipping or overflow, checks that items stay inside the fridge and clear of the HUD and each other, and drags, sips,
returns and leaves items out for real. It fires every chaos event, records frame strips of every animation in
`qa/anim-*.png`, and has a bot play a whole night at 4× speed. The bot gets its card declined too. It's not you, it's
the minibar.

```sh
BASE=https://davidyen1124.github.io/minibar-panic npm run qa   # against the live site
```

## Where things live

```
index.html             the door, the fridge, the HUD, the folio
src/
  main.js              the whole game: items, sensors, sipping, chaos events, the folio
  audio.js             every sound, synthesised with Web Audio
  style.css            the fridge, the HUD, the door swinging open
  sprites.json         the size of every picture, written by scripts/art.mjs
public/                served as it is: img/ (the art as WebP), icons, og.jpg, the web manifest
scripts/               gen.mjs (Codex art), art.mjs (processing), qa.mjs, zoom.mjs, docs.mjs
assets-src/art/        manifest.mjs (the art briefs) and raw/ (Codex's originals); the site does not ship these
docs/                  the screenshots in this README
```

## Deploying

Pushing to `main` runs [a GitHub Actions workflow](.github/workflows/pages.yml) that builds with Vite and publishes
`dist/` to GitHub Pages. The build uses relative paths (`base: './'`), so it works under `/minibar-panic/` or
anywhere else.

---

<p align="center"><sub>No minibars were robbed in the making of this game. One was looked at very, very hard. Please do not try the tap water trick at a real hotel: they weigh the bottles, and they have your card on file.</sub></p>
