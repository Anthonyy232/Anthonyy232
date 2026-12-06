# Profile media

Sources for the images in the [profile README](https://github.com/Anthonyy232/Anthonyy232): the hero and one card per project, each light and dark, in `.github/readme/` on `main`.

## Rebuild

From a checkout of `main`:

```bash
git worktree add ../profile-media media
cd ../profile-media
npm ci && npx playwright install chromium
node readme/build.cjs ../Anthonyy232
```

That rewrites all 14 PNGs in `../Anthonyy232/.github/readme/`: 1280 CSS px wide at 1.6x (2048 px), cards 560 px tall. Commit the changed ones on `main`. No network is needed after the install: the fonts and every input are on this branch. The ModernLrc code uses Cascadia Code, which comes with Windows; elsewhere the browser falls back to another monospace font.

The script fails rather than writing a card that breaks the layout rules: the stage 28 px from the card on every side it faces, the product at least 40 px clear of the stage, and every card's copy two lines of headline and two lines of text, so the cards line up.

## Layout

- `readme/build.cjs`: draws the hero and the cards in Chromium. Each project's name, headline, line, platforms, accent, stage colours and product are in `projects` at the top.
- `readme/inputs/`: the logos and the screenshots the cards show, copied from each project so the build doesn't need them on disk.
- `fonts/`: Instrument Serif regular and italic (latin subset), under the SIL Open Font License in `fonts/OFL.txt`.

Each card shows one focused view of the product, taken from the project's own captures at their native resolution and only ever shrunk:

| Card | Input | What it shows |
| --- | --- | --- |
| Nagi | `nagi-library-<theme>.png` | The library page of the 1440x880 window (1.25x), cropped to its header, columns and eight rows |
| Hotaru | `hotaru-home.png` | Home captured on the headset (2.25x), cropped to the featured episode and Continue Watching; the app has one theme |
| Koma | `koma-marks-<theme>.png` | The frozen desktop around the marked-up selection and the toolbar |
| Paperize | `paperize-home-<theme>.png`, `paperize-effects-<theme>.png` | Two whole phones, the wallpaper tab and the effects |
| Hare | `hare-popup-<theme>.png` | The toolbar popup (2x), at its real size |
| ModernLrc | `modernlrc-*.txt` | song.lrc and the Program.cs that reads it, drawn as text the way ModernLrc's own images draw them |

## Refresh the inputs

When a project's logo or captures change, copy the new files over the old ones and rebuild. With the project repos cloned side by side (Hotaru's clone may be named `JellyQuest`; set `HOTARU` to its folder name):

```bash
export MSYS_NO_PATHCONV=1   # only for Git Bash on Windows
C=..   # folder holding Hare, Nagi, Paperize, Hotaru, Koma and ModernLrcParser
HOTARU=Hotaru
I=readme/inputs
for r in Hare Nagi Paperize $HOTARU Koma ModernLrcParser; do git -C $C/$r fetch -q origin; done
git -C $C/Hare show origin/main:assets/logo.svg > $I/hare-logo.svg
git -C $C/Nagi show origin/master:assets/logo.svg > $I/nagi-logo.svg
git -C $C/Paperize show origin/master:app/src/main/ic_launcher.svg > $I/paperize-logo.svg
git -C $C/$HOTARU show origin/main:branding/hotaru-symbol-on-light.svg > $I/hotaru-logo-light.svg
git -C $C/$HOTARU show origin/main:branding/hotaru-symbol.svg > $I/hotaru-logo-dark.svg
git -C $C/Koma show origin/main:assets/logo.svg > $I/koma-logo.svg
git -C $C/ModernLrcParser show origin/main:assets/logo.svg > $I/modernlrc-logo.svg
for t in light dark; do
  git -C $C/Nagi show origin/media:readme/inputs/library-$t.png > $I/nagi-library-$t.png
  git -C $C/Koma show origin/media:readme/inputs/marks-$t.png > $I/koma-marks-$t.png
  git -C $C/Hare show origin/media:readme/inputs/popup-$t.png > $I/hare-popup-$t.png
  git -C $C/Paperize show origin/media:readme/inputs/$t-home.png > $I/paperize-home-$t.png
  git -C $C/Paperize show origin/media:readme/inputs/$t-effects.png > $I/paperize-effects-$t.png
done
git -C $C/$HOTARU show origin/media:store/screenshot-1.png > $I/hotaru-home.png
for f in hero.cs.txt hero.out.txt song.lrc.txt; do git -C $C/ModernLrcParser show origin/media:readme/inputs/$f > $I/modernlrc-$f; done
```

The crops in `build.cjs` are in each input's own pixels. If a project re-captures at a different size or layout, adjust that project's crop, rebuild, and look at both themes.
