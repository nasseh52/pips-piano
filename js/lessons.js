// The learning path. Each world is a list of stops: lessons (made of short steps) and concerts (songs).
// Step kinds: tell (a picture and a sentence), meet (a new note), find (read and play single notes),
// rhythm (clap or tap), tune (mode step = no hurry, mode time = with the beat), echo (copy by ear)
import { SONGS } from './songs.js';
const tell = (say, pic, more = {}) => ({ kind: 'tell', say, pic, ...more });
const meet = (note, say, more = {}) => ({ kind: 'meet', note, say, ...more });
const find = (notes, count = 8, say) => ({ kind: 'find', notes, count, say: say || 'Read each note, then play it.' });
const rhythm = (r, say, bpm = 80, time) => ({ kind: 'rhythm', say, tune: { bpm, time, rh: r.replace(/([whqes]\.?)(?=\s|$)/g, 'B4$1').replace(/RB4/g, 'R') } });
const slow = (t, say) => ({ kind: 'tune', mode: 'step', say: say || 'No hurry. Pip waits for you on every note.', tune: t });
const beat = (t, say) => ({ kind: 'tune', mode: 'time', say: say || 'Now with the beat. Play each note when Pip lands on it.', tune: t });
const fresh = (notes, o = {}, mode = 'step') => ({ kind: 'tune', mode, fresh: { notes, ...o }, say: mode === 'step' ? 'A brand-new tune, made just now. Read it as you go.' : 'Another new tune, this time with the beat.' });
const echo = (notes, len = 3) => ({ kind: 'echo', notes, len, say: 'Listen to Pip, then play the same thing back.' });
const R = (rh, bpm = 76, o = {}) => ({ rh, bpm, posR: 'C4', ...o }), L = (lh, bpm = 76, o = {}) => ({ lh, bpm, posL: 'C3', ...o });
const C5 = ['C4', 'D4', 'E4', 'F4', 'G4'], B5 = ['C3', 'D3', 'E3', 'F3', 'G3'];

const PATH = [
  [ // the garden
    { id: 'g1', title: 'Middle C', steps: [
      tell('Look at the black keys. They come in twos and threes, all the way along.', 'black'),
      meet('C4', 'This is middle C. It sits just left of two black keys, near the middle of the piano. Use your right thumb.'),
      find(['C4'], 4, 'When you see middle C on its own little line, play it.') ] },
    { id: 'g2', title: 'Feel the beat', steps: [
      tell('Music has a heartbeat. A black note with a stem lasts one beat.', 'q'),
      rhythm('q q q q | q q q q', 'Clap or tap every time Pip lands.', 72),
      beat(R('C4q C4q C4q C4q | C4q C4q C4q C4q', 72), 'Play middle C each time Pip lands on a note.') ] },
    { id: 'g3', title: 'Hello, D', steps: [
      meet('D4', 'D is the next white key to the right. It hangs just under the lines. Use finger 2.'),
      find(['C4', 'D4'], 8), slow(R('C4q C4q D4q D4q | C4q D4q C4q C4q')), beat(R('C4q C4q D4q D4q | C4q D4q C4q C4q')) ] },
    { id: 'g4', title: 'Long notes', steps: [
      tell('A hollow note with a stem lasts two beats. A hollow note with no stem lasts four.', 'hw'),
      rhythm('q q h | q q h | h h | w', 'Tap once for each note, then let the long ones ring.', 76),
      slow(R('C4q D4q C4h | D4q C4q D4h | C4h D4h | C4w')), beat(R('C4q D4q C4h | D4q C4q D4h | C4h D4h | C4w')) ] },
    { id: 'g5', title: 'Hello, E', steps: [
      meet('E4', 'E sits on the bottom line, like a bird on a wire. Use finger 3.'),
      find(['C4', 'D4', 'E4'], 10), slow(R('C4q D4q E4h | E4q D4q C4h | C4q E4q D4q E4q | C4w')), beat(R('C4q D4q E4h | E4q D4q C4h | C4q E4q D4q E4q | C4w')) ] },
    { song: 'buns' },
    { id: 'g6', title: 'Steps and skips', steps: [
      tell('Line to space is a step. Line to line is a skip: you jump over a key.', 'skip'),
      echo(['C4', 'D4', 'E4'], 3), fresh(['C4', 'D4', 'E4']), fresh(['C4', 'D4', 'E4'], {}, 'time') ] },
    { song: 'clair' }, { song: 'mary' },
  ],
  [ // the meadow
    { id: 'm1', title: 'Hello, F', steps: [ meet('F4', 'F lives in the first space, between two wires. Use finger 4.'), find(['D4', 'E4', 'F4'], 9), slow(R('C4q D4q E4q F4q | F4q E4q D4h | E4q F4q E4q D4q | C4w')), beat(R('C4q D4q E4q F4q | F4q E4q D4h | E4q F4q E4q D4q | C4w')) ] },
    { id: 'm2', title: 'Hello, G', steps: [ meet('G4', 'G sits on the second line. The curly clef wraps around this very line. Use your little finger, 5.'), find(C5, 10), slow(R('C4q E4q G4h | G4q F4q E4h | D4q F4q E4q D4q | C4w')), beat(R('C4q E4q G4h | G4q F4q E4h | D4q F4q E4q D4q | C4w')) ] },
    { song: 'rhody' },
    { id: 'm3', title: 'Shh, a rest', steps: [ tell('This squiggle is a rest. Stay quiet for one beat.', 'rest'), rhythm('q q q Rq | q Rq q Rq | h q Rq | w', 'Tap the notes. Do nothing on the rests.', 80), slow(R('C4q E4q G4q Rq | G4q Rq E4q Rq | D4h F4q Rq | C4w')), beat(R('C4q E4q G4q Rq | G4q Rq E4q Rq | D4h F4q Rq | C4w')) ] },
    { song: 'ode' },
    { id: 'm4', title: 'Surprise tunes', steps: [ echo(C5, 4), find(C5, 12, 'Quick eyes! Read and play.'), fresh(C5), fresh(C5, {}, 'time') ] },
    { song: 'row' }, { song: 'jingle' },
  ],
  [ // the river
    { id: 'r1', title: 'The left hand', steps: [ tell('Low notes get their own set of wires, with a different clef. The left hand usually plays here.', 'bass'), meet('C3', 'This is low C, one whole set of keys below middle C. Use the little finger of your left hand.'), meet('D3', 'D is the next one up. It sits on the middle line. Use finger 4.'), find(['C3', 'D3'], 8), slow(L('C3q C3q D3q D3q | C3h D3h | D3q C3q D3q C3q | C3w')) ] },
    { id: 'r2', title: 'Low E', steps: [ meet('E3', 'E is in the space just above the middle line. Use finger 3.'), find(['C3', 'D3', 'E3'], 9), slow(L('C3q D3q E3h | E3q D3q C3h | E3q C3q D3q E3q | C3w')), beat(L('C3q D3q E3h | E3q D3q C3h | E3q C3q D3q E3q | C3w', 72)) ] },
    { song: 'bunsL' },
    { id: 'r3', title: 'Low F and G', steps: [ meet('F3', 'The two dots of this clef hug the F line. Use finger 2.'), meet('G3', 'G is in the top space. Use your thumb.'), find(B5, 10), slow(L('C3q E3q G3h | F3q D3q E3h | G3q F3q E3q D3q | C3w')), beat(L('C3q E3q G3h | F3q D3q E3h | G3q F3q E3q D3q | C3w', 72)) ] },
    { song: 'rhodyL' },
    { id: 'r4', title: 'Taking turns', steps: [ tell('Now both sets of wires are joined. Top wires for the right hand, bottom wires for the left.', 'grand'), find([...C5.slice(0, 3), ...B5.slice(0, 3)], 10), slow({ rh: 'C4q D4q E4h | Rw | E4q D4q C4h | Rw', lh: 'Rw | C3q D3q E3h | Rw | E3q D3q C3h', bpm: 76, posR: 'C4', posL: 'C3' }), beat({ rh: 'C4q D4q E4h | Rw | E4q D4q C4h | Rw', lh: 'Rw | C3q D3q E3h | Rw | E3q D3q C3h', bpm: 76, posR: 'C4', posL: 'C3' }) ] },
    { song: 'relay' },
  ],
  [ // the town
    { id: 't1', title: 'Reach for A', steps: [ meet('A4', 'A is one step above G. Stretch your little finger up to reach it.'), find(['E4', 'F4', 'G4', 'A4'], 10), slow(R('G4q A4q G4h | E4q G4q A4h | A4q G4q F4q E4q | C4w', 80, { posR: null })), beat(R('G4q A4q G4h | E4q G4q A4h | A4q G4q F4q E4q | C4w', 80, { posR: null })) ] },
    { song: 'twinkle' },
    { id: 't2', title: 'The whole ladder', steps: [ meet('B4', 'B sits on the middle line. It is just left of high C.'), meet('C5', 'High C! The same name as middle C, one ladder higher.'), tell('To climb the ladder with one hand, play C D E with fingers 1 2 3, then tuck your thumb under for F.', 'scale'), slow(R('C4q/1 D4q/2 E4q/3 F4q/1 | G4q/2 A4q/3 B4q/4 C5q/5 | C5q/5 B4q/4 A4q/3 G4q/2 | F4q/1 E4q/3 D4q/2 C4q/1', 80, { posR: null })), beat(R('C4q/1 D4q/2 E4q/3 F4q/1 | G4q/2 A4q/3 B4q/4 C5q/5 | C5q/5 B4q/4 A4q/3 G4q/2 | F4q/1 E4q/3 D4q/2 C4q/1', 80, { posR: null })) ] },
    { song: 'oldman' },
    { id: 't3', title: 'One, two, three', steps: [ tell('Some music counts to three, like a swing: one, two, three. A dot adds half again, so this note lasts three beats.', 'three'), rhythm('q q q | h q | q q q | h.', 'Feel the swing. The first beat is the strong one.', 96, [3, 4]), slow({ rh: 'C4q E4q G4q | A4h G4q | F4q E4q D4q | C4h.', time: [3, 4], bpm: 92 }), beat({ rh: 'C4q E4q G4q | A4h G4q | F4q E4q D4q | C4h.', time: [3, 4], bpm: 92 }), fresh(['C4', 'D4', 'E4', 'F4', 'G4', 'A4'], { time: [3, 4], rhythms: ['qqq', 'hq', 'qqq'] }) ] },
    { song: 'saints' },
  ],
  [ // the harbour
    { id: 'h1', title: 'Quick notes', steps: [ tell('Two notes holding hands share one beat. Say: ti-ti, ta.', 'ee'), rhythm('q q e e q | e e e e q q | e e q e e q | h h', 'Ti-ti is twice as quick as ta.', 76), slow(R('C4q D4q E4e F4e G4q | G4e F4e E4e D4e C4q C4q | E4e E4e G4q F4e E4e D4q | C4h C4h')), beat(R('C4q D4q E4e F4e G4q | G4e F4e E4e D4e C4q C4q | E4e E4e G4q F4e E4e D4q | C4h C4h', 72)) ] },
    { id: 'h2', title: 'Below middle C', steps: [ meet('B3', 'B is one step below middle C. It hangs underneath.'), meet('G3', 'This low G has two little wires of its own. Reach your thumb down for it.', { hand: 'R' }), find(['G3', 'B3', 'C4', 'D4'], 8), slow(R('C4q B3q C4h | C4q G3q C4h | E4q D4q C4q B3q | C4w', 76, { posR: null })) ] },
    { song: 'frere' },
    { id: 'h3', title: 'Long, short', steps: [ tell('A dot makes a note half as long again. Long, short: like skipping.', 'dot'), rhythm('q. e q q | q. e h | q. e q. e | w', 'Lo-ong, short. Lo-ong, short.', 76), slow(R('E4q. D4e C4q D4q | E4q. F4e G4h | G4q. F4e E4q. D4e | C4w')), beat(R('E4q. D4e C4q D4q | E4q. F4e G4h | G4q. F4e E4q. D4e | C4w', 72)) ] },
    { song: 'bridge' }, { song: 'largo' },
    { id: 'h4', title: 'A running start', steps: [ tell('Some songs begin before the first strong beat, like a run-up before a jump.', 'pickup'), slow({ rh: 'C4e D4e | E4q G4q G4q. A4e | G4q E4q C4h | D4q E4q D4q C4q | C4h.', bpm: 88 }), beat({ rh: 'C4e D4e | E4q G4q G4q. A4e | G4q E4q C4h | D4q E4q D4q C4q | C4h.', bpm: 88 }) ] },
    { song: 'susanna' },
    { id: 'h5', title: 'Rolling along', steps: [ tell('Here the beat splits into three: rol-ling-a, long-ing-a. Two big beats in every bar.', 'six'), rhythm('q. q. | e e e q. | q e q e | q. q.', 'Two big beats, each with three little ones inside.', 84, [6, 8]), beat({ rh: 'C4q. E4q. | G4e F4e E4e D4q. | E4q D4e C4q D4e | C4q. C4q.', time: [6, 8], bpm: 84, posR: 'C4' }) ] },
    { song: 'boat' },
  ],
  [ // the mountain
    { id: 'k1', title: 'F sharp', steps: [ tell('A sharp sign means: play the very next key to the right. Usually that is a black one.', 'sharp'), meet('F#4', 'F sharp is the black key just right of F.'), find(['F4', 'F#4', 'G4'], 9), slow({ rh: 'D4q E4q F#4h | G4q F#4q E4h | F#4q G4q A4q F#4q | G4w', bpm: 80 }) ] },
    { id: 'k2', title: 'The key of G', steps: [ tell('One sharp at the start of the line means every F is F sharp, all the way through.', 'keyG'), slow({ rh: 'G4q A4q B4q G4q | F#4q G4q A4h | B4q C5q B4q A4q | G4w', key: 'G', bpm: 84 }), beat({ rh: 'G4q A4q B4q G4q | F#4q G4q A4h | B4q C5q B4q A4q | G4w', key: 'G', bpm: 84 }) ] },
    { song: 'yankee' },
    { id: 'k3', title: 'B flat', steps: [ tell('A flat sign means: play the very next key to the left.', 'flat'), meet('Bb4', 'B flat is the black key just left of B.'), find(['A4', 'Bb4', 'B4', 'C5'], 9), tell('One flat at the start means every B is B flat. This is the key of F.', 'keyF'), slow({ rh: 'F4q G4q A4q Bb4q | C5q Bb4q A4h | Bb4q A4q G4q A4q | F4w', key: 'F', bpm: 84 }), beat({ rh: 'F4q G4q A4q Bb4q | C5q Bb4q A4h | Bb4q A4q G4q A4q | F4w', key: 'F', bpm: 84 }) ] },
    { song: 'macdonald' }, { song: 'aura' }, { song: 'birthday' },
    { id: 'k4', title: 'Higher still', steps: [ meet('D5', 'D sits on the fourth line.'), meet('E5', 'E is in the top space.'), meet('F5', 'F sits on the top line.'), find(['B4', 'C5', 'D5', 'E5', 'F5'], 10), slow({ rh: 'G4q B4q D5h | E5q D5q C5h | B4q D5q C5q A4q | G4w', key: 'G', bpm: 84 }), echo(['G4', 'A4', 'B4', 'C5', 'D5'], 4) ] },
    { song: 'grace' }, { song: 'deck' }, { song: 'joy' },
  ],
  [ // the forest
    { id: 'f1', title: 'Two at once', steps: [ tell('When notes line up, one above the other, both hands play together.', 'both'), slow({ rh: 'C4h D4h | E4h D4h | E4h F4h | E4w', lh: 'C3h C3h | C3h G3h | C3h D3h | C3w', bpm: 72, posR: 'C4', posL: 'C3' }), beat({ rh: 'C4h D4h | E4h D4h | E4h F4h | E4w', lh: 'C3h C3h | C3h G3h | C3h D3h | C3w', bpm: 72, posR: 'C4', posL: 'C3' }) ] },
    { id: 'f2', title: 'Hold and sing', steps: [ tell('The left hand holds a long note while the right hand sings the tune.', 'hold'), slow({ rh: 'C4q D4q E4q C4q | E4q F4q G4h | G4q F4q E4q D4q | C4w', lh: 'C3w | C3h G3h | G3w | C3w', bpm: 72, posR: 'C4', posL: 'C3' }), beat({ rh: 'C4q D4q E4q C4q | E4q F4q G4h | G4q F4q E4q D4q | C4w', lh: 'C3w | C3h G3h | G3w | C3w', bpm: 72, posR: 'C4', posL: 'C3' }) ] },
    { song: 'maryH' }, { song: 'odeH' }, { song: 'twinkleH' },
    { id: 'f3', title: 'Chords', steps: [ tell('Three notes stacked like a snowman make a chord. Press them all together.', 'chord'), slow(L('[C3E3G3]w | [C3F3A3]w | [B2F3G3]w | [C3E3G3]w', 72, { posL: null }), 'Find each chord. Pip waits until all three notes ring.'), beat(L('[C3E3G3]h [C3E3G3]h | [C3F3A3]h [C3F3A3]h | [B2F3G3]h [B2F3G3]h | [C3E3G3]w', 72, { posL: null })) ] },
    { song: 'saintsH' }, { song: 'silent' }, { song: 'lullaby' },
  ],
  [ // the night sky
    { id: 'n1', title: 'Up on tiptoe', steps: [ meet('G5', 'G perches on top of all the lines.'), meet('A5', 'A has its own little wire, just above.'), find(['E5', 'F5', 'G5', 'A5'], 10), slow({ rh: 'D5q G4e A4e B4e C5e | D5q G4q G4q | E5q C5e D5e E5e F#5e | G5q G4q G4q', key: 'G', time: [3, 4], bpm: 88 }) ] },
    { song: 'cancan' }, { song: 'king' }, { song: 'canon' }, { song: 'swan' },
    { id: 'n2', title: 'Four to a beat', steps: [ tell('Two beams means very quick: four of these fit in one beat.', 'ss'), rhythm('q s s s s q e e | e. s e. s q q | s s s s q s s s s q | w', 'Say: ti-ka-ti-ka, ta.', 66), beat(R('C4q E4s F4s G4s F4s E4q D4e C4e | C4e. D4s E4e. F4s G4h | C4w', 60)) ] },
    { song: 'green' }, { song: 'minuet' }, { song: 'elise' }, { song: 'prelude' },
  ],
];
export const STOPS = PATH.flatMap((w, wi) => w.map(s => s.song ? { ...s, id: 's:' + s.song, world: wi, title: SONGS.find(x => x.id === s.song).title } : { ...s, world: wi }));
// notes a player has met by a given stop
export function notesUpTo(doneIds) { const set = new Set(); for (const s of STOPS) if (doneIds.has(s.id) && s.steps) for (const st of s.steps) if (st.kind === 'meet') set.add(st.note); return [...set]; }
