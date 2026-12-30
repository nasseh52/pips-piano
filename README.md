# Pip's Piano

A web app that teaches piano note reading, from middle C to simple versions of Für Elise and the Minuet in G.
It installs on an iPad from Safari, works offline, and needs no server, account or App Store.

## Put it online with GitHub Pages

1. On GitHub, open **Settings > Pages**. Under **Build and deployment**, choose **Deploy from a branch**, then `main` and `/ (root)`, and save.
2. After a minute or two the app is at <https://nasseh52.github.io/pips-piano/>.

The microphone only works on an `https://` address (or `localhost`). Opening `index.html` as a file will not work.

## Install it on the iPad

1. Open the address in **Safari**.
2. Tap **Share > Add to Home Screen**. Leave **Open as Web App** on if you see it.
3. Open the app from the new icon **once while online**, so it can save itself for offline use.
4. Choose **My piano**, allow the microphone, and follow the short set-up: play middle C three times, then stay quiet for eight beeps.

Do the set-up from the Home Screen icon. The icon and the Safari tab keep separate progress.
It is written for iPadOS 16.4 or newer.

## Getting good listening results

- Put the iPad on the music stand or right beside the piano or keyboard speaker.
- Keep the room fairly quiet, and don't wear Bluetooth headphones: they delay the beat.
- Run the set-up again if you change pianos (player badge > Grown-ups > Microphone).

## Update the app

Push changed files. The iPad picks them up the next time the app is opened online. If you add a new file, also add its name to the list at the top of `sw.js`.

## Try it on a computer first

```
python -m http.server 8000
```

Then open `http://localhost:8000`. The keys A S D F G H J K play C D E F G A B C.

## Where things are

| File | What it holds |
| --- | --- |
| `js/songs.js` | All songs, as short text such as `E4q D4q C4h` (note, octave, length: w h q e s, `.` for dotted, `\|` between bars) |
| `js/lessons.js` | The lesson path |
| `js/ear.js` | The listening engine: pitch, timing and chords |
| `js/transcribe.js` | Magic ear: melody to written notes |
| `js/staff.js` | Draws the sheet music |
| `js/stage.js` | The practice screen: listen, step by step, with the beat |
| `js/app.js` | Path, songs, games, flock, magic ear, grown-ups page |

## Privacy

Sound is analysed on the iPad and never stored or sent. Names and progress stay in the app's storage on that iPad.
Save a copy now and then from the Grown-ups page.

## Credits

- Piano sound: [Salamander Grand Piano V3](https://archive.org/details/SalamanderGrandPianoV3) by Alexander Holm, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Shortened and converted for this app.
- Music symbols: Bravura, Steinberg. Lettering: Grandstander and Andika. All under the SIL Open Font License 1.1, see `fonts/`.
- Melodies are traditional or by composers in the public domain. The simple arrangements were written for this app.
