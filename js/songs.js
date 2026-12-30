// Every tune here is traditional or by a composer whose work is in the public domain.
// Arrangements are simplified for beginners and were written for this app.
const A = (...x) => x.join(' | ');
const twinkA = 'C4q C4q G4q G4q | A4q A4q G4h | F4q F4q E4q E4q | D4q D4q C4h', twinkB = 'G4q G4q F4q F4q | E4q E4q D4h';
const odeA = 'E4q E4q F4q G4q | G4q F4q E4q D4q | C4q C4q D4q E4q';
const jing = 'E4q E4q E4h | E4q E4q E4h | E4q G4q C4q D4q | E4w | F4q F4q F4q F4q | F4q E4q E4q E4q';
const saints = 'Rq C4q E4q F4q | G4w | Rq C4q E4q F4q | G4w | Rq C4q E4q F4q | G4h E4h | C4h E4h | D4w | Rq E4q E4q D4q | C4h. C4q | E4h G4q G4q | F4w | Rh E4q F4q | G4h E4h | C4h D4h | C4w';
const silent = 'G4q. A4e G4q | E4h. | G4q. A4e G4q | E4h. | D5h D5q | B4h. | C5h C5q | G4h. | A4h A4q | C5q. B4e A4q | G4q. A4e G4q | E4h. | A4h A4q | C5q. B4e A4q | G4q. A4e G4q | E4h. | D5h D5q | F5q. D5e B4q | C5h. | E5h. | C5q G4q E4q | G4q. F4e D4q | C4h. | C4h.';
const grace = 'D4q | G4h B4e G4e | B4h A4q | G4h E4q | D4h D4q | G4h B4e G4e | B4h A4q | D5h. | D5h B4q | D5h B4e G4e | B4h A4q | G4h E4q | D4h D4q | G4h B4e G4e | B4h A4q | G4h';
const largo = 'E4q. G4e G4h | E4q. D4e C4h | D4q E4q G4q. E4e | D4w | E4q. G4e G4h | E4q. D4e C4h | D4q E4q D4q. C4e | C4w';
const king = 'A4e B4e C5e D5e E5e C5e E5q | D#5e B4e D#5q D5e Bb4e D5q | A4e B4e C5e D5e E5e C5e E5e A5e | G5e E5e C5e E5e G5h';
const elise1 = 'E5e D#5e | E5e D#5e E5e B4e D5e C5e | A4q Re C4e E4e A4e | B4q Re E4e G#4e B4e | C5q Re E4e E5e D#5e | E5e D#5e E5e B4e D5e C5e | A4q Re C4e E4e A4e | B4q Re E4e C5e B4e';
const eliseL = 'Rq | Rh. | A2e E3e A3e Re Rq | E2e E3e G#3e Re Rq | A2e E3e A3e Re Rq | Rh. | A2e E3e A3e Re Rq | E2e E3e G#3e Re Rq';
const greenA = 'C5q D5e E5e. F5s E5e | D5q B4e G4e. A4s B4e | C5q A4e A4e. G#4s A4e | B4q G#4e E4q A4e | C5q D5e E5e. F5s E5e | D5q B4e G4e. A4s B4e | C5e. B4s A4e G#4e. F#4s G#4e | A4q. A4q.';
const greenB = 'G5q. G5e. F#5s E5e | D5q B4e G4e. A4s B4e | C5q A4e A4e. G#4s A4e | B4q G#4e E4q. | G5q. G5e. F#5s E5e | D5q B4e G4e. A4s B4e | C5e. B4s A4e G#4e. F#4s G#4e | A4q. A4q';
const greenLA = 'A3q. C4q. | G3q. B3q. | A3q. C4q. | E3q. G#3q. | A3q. C4q. | G3q. B3q. | A3q. E3q. | A3q. A3q.', greenLB = 'C4q. G3q. | G3q. B3q. | A3q. C4q. | E3q. G#3q. | C4q. G3q. | G3q. B3q. | A3q. E3q. | A3q. A3q';
const can = 'D4e F4e E4e D4e | G4q G4q | G4e A4e E4e F4e | D4q D4q | D4e F4e E4e D4e | C4e C5e B4e A4e | G4e F4e E4e D4e';
// Bach's Prelude in C: one spread-out chord per bar
const prel = [['C4', 'E4', 'G4', 'C5', 'E5'], ['C4', 'D4', 'A4', 'D5', 'F5'], ['B3', 'D4', 'G4', 'D5', 'F5'], ['C4', 'E4', 'G4', 'C5', 'E5'], ['C4', 'E4', 'A4', 'E5', 'A5'], ['C4', 'D4', 'F#4', 'A4', 'D5'], ['B3', 'D4', 'G4', 'D5', 'G5'], ['B3', 'C4', 'E4', 'G4', 'C5'], ['A3', 'C4', 'E4', 'G4', 'C5'], ['D3', 'A3', 'D4', 'F#4', 'C5'], ['G3', 'B3', 'D4', 'G4', 'B4']];
const prelR = prel.map(c => `Rq ${c[2]}e ${c[3]}e ${c[4]}e ${c[2]}e ${c[3]}e ${c[4]}e`).join(' | ') + ' | [E4G4C5]w';
const prelL = prel.map(c => `${c[0]}e ${c[1]}e Rq Rh`).join(' | ') + ' | [C3C4]w';

export const SONGS = [
  // --- the garden: C D E
  { id: 'buns', world: 0, title: 'Hot Cross Buns', by: 'Traditional, England', bpm: 84, posR: 'C4', rh: 'E4q D4q C4h | E4q D4q C4h | C4q C4q D4q D4q | E4q D4q C4h' },
  { id: 'clair', world: 0, title: 'Au Clair de la Lune', by: 'Traditional, France', bpm: 88, posR: 'C4', rh: 'C4q C4q C4q D4q | E4h D4h | C4q E4q D4q D4q | C4w | C4q C4q C4q D4q | E4h D4h | C4q E4q D4q D4q | C4w' },
  { id: 'mary', world: 0, title: 'Mary Had a Little Lamb', by: 'Traditional, USA', bpm: 92, posR: 'C4', rh: 'E4q D4q C4q D4q | E4q E4q E4h | D4q D4q D4h | E4q E4q E4h | E4q D4q C4q D4q | E4q E4q E4q E4q | D4q D4q E4q D4q | C4w' },
  // --- the meadow: C to G
  { id: 'rhody', world: 1, title: 'Go Tell Aunt Rhody', by: 'Traditional, USA', bpm: 88, posR: 'C4', rh: 'E4h E4q D4q | C4h C4h | D4h D4h | F4q E4q D4q C4q | G4h G4q F4q | E4h E4h | D4q C4q D4q E4q | C4w' },
  { id: 'row', world: 1, title: 'Lightly Row', by: 'Traditional, Germany', bpm: 96, posR: 'C4', rh: 'G4q E4q E4h | F4q D4q D4h | C4q D4q E4q F4q | G4q G4q G4h | G4q E4q E4h | F4q D4q D4h | C4q E4q G4q G4q | C4w | D4q D4q D4q D4q | D4q E4q F4h | E4q E4q E4q E4q | E4q F4q G4h | G4q E4q E4h | F4q D4q D4h | C4q E4q G4q G4q | C4w' },
  { id: 'ode', world: 1, title: 'Ode to Joy', by: 'Ludwig van Beethoven, 1824', bpm: 96, posR: 'C4', rh: A(odeA, 'E4h D4h', odeA, 'D4h C4h') },
  { id: 'jingle', world: 1, title: 'Jingle Bells', by: 'James Lord Pierpont, 1857', bpm: 108, posR: 'C4', rh: A(jing, 'E4q D4q D4q E4q | D4h G4h', jing, 'G4q G4q F4q D4q | C4w') },
  // --- the river: left hand
  { id: 'bunsL', world: 2, title: 'Hot Cross Buns, left hand', by: 'Traditional, England', bpm: 80, posL: 'C3', lh: 'E3q D3q C3h | E3q D3q C3h | C3q C3q D3q D3q | E3q D3q C3h' },
  { id: 'rhodyL', world: 2, title: 'Aunt Rhody, left hand', by: 'Traditional, USA', bpm: 84, posL: 'C3', lh: 'E3h E3q D3q | C3h C3h | D3h D3h | F3q E3q D3q C3q | G3h G3q F3q | E3h E3h | D3q C3q D3q E3q | C3w' },
  { id: 'relay', world: 2, title: 'Ode to Joy relay', by: 'Ludwig van Beethoven, 1824', bpm: 88, posR: 'C4', posL: 'C3', rh: 'E4q E4q F4q G4q | G4q F4q E4q D4q | Rw | Rw | E4q E4q F4q G4q | G4q F4q E4q D4q | Rw | Rw', lh: 'Rw | Rw | C3q C3q D3q E3q | E3h D3h | Rw | Rw | C3q C3q D3q E3q | D3h C3h' },
  // --- the town: the whole octave
  { id: 'twinkle', world: 3, title: 'Twinkle, Twinkle, Little Star', by: 'Traditional, France', bpm: 92, rh: A(twinkA, twinkB, twinkB, twinkA) },
  { id: 'saints', world: 3, title: 'When the Saints Go Marching In', by: 'Traditional, USA', bpm: 112, posR: 'C4', rh: saints },
  { id: 'oldman', world: 3, title: 'This Old Man', by: 'Traditional, England', bpm: 104, rh: 'G4q E4q G4h | G4q E4q G4h | A4q G4q F4q E4q | D4q E4q F4h | G4q C4q C4q C4q | C4q D4q E4q F4q | G4q D4q D4q F4q | E4q D4q C4h' },
  // --- the harbour: quick notes, dots, pickups
  { id: 'frere', world: 4, title: 'Frère Jacques', by: 'Traditional, France', bpm: 96, rh: 'C4q D4q E4q C4q | C4q D4q E4q C4q | E4q F4q G4h | E4q F4q G4h | G4e A4e G4e F4e E4q C4q | G4e A4e G4e F4e E4q C4q | C4q G3q C4h | C4q G3q C4h' },
  { id: 'bridge', world: 4, title: 'London Bridge', by: 'Traditional, England', bpm: 100, rh: 'G4q. A4e G4q F4q | E4q F4q G4h | D4q E4q F4h | E4q F4q G4h | G4q. A4e G4q F4q | E4q F4q G4h | D4h G4h | E4q C4h.' },
  { id: 'largo', world: 4, title: 'New World Largo', by: 'Antonín Dvořák, 1893', bpm: 66, posR: 'C4', rh: largo },
  { id: 'susanna', world: 4, title: 'Oh! Susanna', by: 'Stephen Foster, 1848', bpm: 104, rh: 'C4e D4e | E4q G4q G4q. A4e | G4q E4q C4q. D4e | E4q E4q D4q C4q | D4h. C4e D4e | E4q G4q G4q. A4e | G4q E4q C4q. D4e | E4q E4q D4q D4q | C4w | F4h F4h | A4q A4h A4q | G4q G4q E4q C4q | D4h. C4e D4e | E4q G4q G4q. A4e | G4q E4q C4q. D4e | E4q E4q D4q D4q | C4h.' },
  { id: 'boat', world: 4, title: 'Row, Row, Row Your Boat', by: 'Traditional, USA', bpm: 96, time: [6, 8], rh: 'C4q. C4q. | C4q D4e E4q. | E4q D4e E4q F4e | G4h. | C5e C5e C5e G4e G4e G4e | E4e E4e E4e C4e C4e C4e | G4q F4e E4q D4e | C4h.' },
  // --- the mountain: sharps and flats
  { id: 'yankee', world: 5, title: 'Yankee Doodle', by: 'Traditional, USA', bpm: 112, key: 'G', rh: 'G4q G4q A4q B4q | G4q B4q A4h | G4q G4q A4q B4q | G4h F#4h | G4q G4q A4q B4q | C5q B4q A4q G4q | F#4q D4q E4q F#4q | G4h G4h' },
  { id: 'macdonald', world: 5, title: 'Old MacDonald', by: 'Traditional, USA', bpm: 112, key: 'F', rh: 'F4q F4q F4q C4q | D4q D4q C4h | A4q A4q G4q G4q | F4h. C4q | F4q F4q F4q C4q | D4q D4q C4h | A4q A4q G4q G4q | F4h. C4e C4e | F4q F4q F4q C4e C4e | F4q F4q F4h | F4e F4e F4q F4e F4e F4q | F4e F4e F4e F4e F4q F4q | F4q F4q F4q C4q | D4q D4q C4h | A4q A4q G4q G4q | F4w' },
  { id: 'aura', world: 5, title: 'Aura Lee', by: 'George R. Poulton, 1861', bpm: 80, key: 'F', rh: 'C4q F4q E4q F4q | G4q D4q G4h | F4q E4q D4q E4q | F4w | C4q F4q E4q F4q | G4q D4q G4h | F4q E4q D4q E4q | F4w | A4q A4q A4h | A4q A4q A4h | A4q G4q F4q G4q | A4w | A4q A4q Bb4q A4q | G4q D4q G4h | F4q E4q D4q E4q | F4w' },
  { id: 'birthday', world: 5, title: 'Happy Birthday', by: 'Patty and Mildred Hill, 1893', bpm: 96, key: 'F', time: [3, 4], rh: 'C4e C4e | D4q C4q F4q | E4h C4e C4e | D4q C4q G4q | F4h C4e C4e | C5q A4q F4q | E4q D4q Bb4e Bb4e | A4q F4q G4q | F4h' },
  { id: 'grace', world: 5, title: 'Amazing Grace', by: 'Traditional tune, 1829', bpm: 84, key: 'G', time: [3, 4], rh: grace },
  { id: 'deck', world: 5, title: 'Deck the Halls', by: 'Traditional, Wales', bpm: 112, rh: 'G4q. F4e E4q D4q | C4q D4q E4q C4q | D4e E4e F4e D4e E4q. D4e | C4q B3q C4h | G4q. F4e E4q D4q | C4q D4q E4q C4q | D4e E4e F4e D4e E4q. D4e | C4q B3q C4h | D4q. E4e F4q D4q | E4q. F4e G4q D4q | E4e F#4e G4q A4e B4e C5q | B4q A4q G4h | G4q. F4e E4q D4q | C4q D4q E4q C4q | A4e A4e A4e A4e G4q. F4e | E4q D4q C4h' },
  { id: 'joy', world: 5, title: 'Joy to the World', by: 'Lowell Mason, 1839', bpm: 104, rh: 'C5h B4q. A4e | G4h. F4q | E4h D4h | C4h. G4q | A4h. A4q | B4h. B4q | C5h. C5q | C5q B4q A4q G4q | G4q. F4e E4q C5q | C5q B4q A4q G4q | G4q. F4e E4q E4q | E4q E4q E4q E4e F4e | G4h. F4e E4e | D4q D4q D4q D4e E4e | F4h. E4e D4e | C4q C5h A4q | G4q. F4e E4q F4q | E4h D4h | C4w' },
  // --- the forest: two hands
  { id: 'maryH', world: 6, title: 'Mary, with both hands', by: 'Traditional, USA', bpm: 80, posR: 'C4', posL: 'C3', rh: 'E4q D4q C4q D4q | E4q E4q E4h | D4q D4q D4h | E4q E4q E4h | E4q D4q C4q D4q | E4q E4q E4q E4q | D4q D4q E4q D4q | C4w', lh: 'C3w | C3w | G3w | C3w | C3w | C3w | G3w | C3w' },
  { id: 'odeH', world: 6, title: 'Ode to Joy, with both hands', by: 'Ludwig van Beethoven, 1824', bpm: 88, posR: 'C4', posL: 'C3', rh: A(odeA, 'E4q. D4e D4h', odeA, 'D4q. C4e C4h'), lh: 'C3w | G3w | C3w | C3h G3h | C3w | G3w | C3w | G3h C3h' },
  { id: 'twinkleH', world: 6, title: 'Twinkle, with both hands', by: 'Traditional, France', bpm: 84, rh: A(twinkA, twinkB, twinkB, twinkA), lh: 'C3h E3h | F3h E3h | D3h C3h | G3h C3h | E3h D3h | C3h G3h | E3h D3h | C3h G3h | C3h E3h | F3h E3h | D3h C3h | G3h C3h' },
  { id: 'saintsH', world: 6, title: 'The Saints, with chords', by: 'Traditional, USA', bpm: 104, posR: 'C4', rh: saints, lh: 'Rw | [C3E3G3]w | Rw | [C3E3G3]w | Rw | [C3E3G3]w | [C3E3G3]w | [B2F3G3]w | Rw | [C3E3G3]w | [C3E3G3]w | [C3F3A3]w | Rw | [C3E3G3]w | [B2F3G3]w | [C3E3G3]w' },
  { id: 'silent', world: 6, title: 'Silent Night', by: 'Franz Xaver Gruber, 1818', bpm: 84, time: [3, 4], rh: silent, lh: 'C3h. | C3h. | C3h. | C3h. | G3h. | G3h. | C3h. | C3h. | F3h. | F3h. | C3h. | C3h. | F3h. | F3h. | C3h. | C3h. | G3h. | G3h. | C3h. | C3h. | C3h. | G3h. | C3h. | C3h.' },
  { id: 'lullaby', world: 6, title: 'Lullaby', by: 'Johannes Brahms, 1868', bpm: 80, time: [3, 4], rh: 'E4e E4e | G4h E4e E4e | G4h E4e G4e | C5q B4q. A4e | A4q G4q D4e E4e | F4q D4q D4e E4e | F4h D4e F4e | B4e A4e G4q B4q | C5h C4e C4e | C5h A4e F4e | G4h E4e C4e | F4q G4q A4q | G4h C4e C4e | C5h A4e F4e | G4h E4e C4e | F4q E4q D4q | C4h', lh: 'Rq | C3h. | C3h. | C3h. | C3h. | G3h. | G3h. | G3h. | C3h. | F3h. | C3h. | G3h. | C3h. | F3h. | C3h. | G3h. | C3h' },
  // --- the night sky: classics
  { id: 'cancan', world: 7, title: 'Can-Can', by: 'Jacques Offenbach, 1858', bpm: 112, time: [2, 4], rh: A('C4h', can, 'C4h', can, 'C4h') },
  { id: 'king', world: 7, title: 'In the Hall of the Mountain King', by: 'Edvard Grieg, 1875', bpm: 96, key: 'Am', rh: A(king, king.replace('G5e E5e C5e E5e G5h', 'G5e E5e C5e E5e A4h')), lh: 'A2q E3q A2q E3q | A2q E3q A2q E3q | A2q E3q A2q E3q | C3q G3q C3q G3q | A2q E3q A2q E3q | A2q E3q A2q E3q | A2q E3q A2q E3q | C3q G3q A2h' },
  { id: 'canon', world: 7, title: 'Canon in D', by: 'Johann Pachelbel, about 1680', bpm: 72, key: 'D', rh: 'F#5h E5h | D5h C#5h | B4h A4h | B4h C#5h | D5h C#5h | B4h A4h | G4h F#4h | G4h E4h | D4q F#4q A4q G4q | F#4q D4q F#4q E4q | D4q B3q D4q A4q | G4q B4q A4q G4q | F#4w', lh: 'D3h A3h | B3h F#3h | G3h D3h | G3h A3h | D3h A3h | B3h F#3h | G3h D3h | G3h A3h | D3h A3h | B3h F#3h | G3h D3h | G3h A3h | D3w' },
  { id: 'swan', world: 7, title: 'Swan Lake', by: 'Pyotr Ilyich Tchaikovsky, 1876', bpm: 76, key: 'Am', rh: 'E5h A4e B4e C5e D5e | E5q. C5e E5q. C5e | E5q. A4e C5e A4e F4e C5e | A4h Re D5e C5e B4e | E5h A4e B4e C5e D5e | E5q. C5e E5q. C5e | E5q. A4e C5e A4e F4e C5e | A4w', lh: '[A2E3]w | [A2E3]w | [F2C3]w | [A2E3]w | [A2E3]w | [A2E3]w | [F2C3]w | [A2E3]w' },
  { id: 'green', world: 7, title: 'Greensleeves', by: 'Traditional, England', bpm: 100, key: 'Am', time: [6, 8], rh: A('A4e', greenA, greenB), lh: A('Re', greenLA, greenLB) },
  { id: 'minuet', world: 7, title: 'Minuet in G', by: 'Christian Petzold, about 1725', bpm: 104, key: 'G', time: [3, 4], rh: 'D5q G4e A4e B4e C5e | D5q G4q G4q | E5q C5e D5e E5e F#5e | G5q G4q G4q | C5q D5e C5e B4e A4e | B4q C5e B4e A4e G4e | F#4q G4e A4e B4e G4e | A4h. | D5q G4e A4e B4e C5e | D5q G4q G4q | E5q C5e D5e E5e F#5e | G5q G4q G4q | C5q D5e C5e B4e A4e | B4q C5e B4e A4e G4e | A4q B4e A4e G4e F#4e | G4h.', lh: '[G3B3]h A3q | B3h. | C4h. | B3h. | A3h. | G3h. | D4q B3q G3q | D4q D3e C4e B3e A3e | B3h A3q | G3q B3q G3q | C4h. | B3q C4e B3e A3e G3e | A3h F#3q | G3h B3q | C4q D4q D3q | G3h.' },
  { id: 'elise', world: 7, title: 'Für Elise', by: 'Ludwig van Beethoven, 1810', bpm: 126, key: 'Am', time: [3, 4], rh: A(elise1, 'A4q Rq E5e D#5e', elise1.slice(elise1.indexOf('|') + 2), 'A4h'), lh: A(eliseL, 'A2e E3e A3e Re Rq', eliseL.slice(eliseL.indexOf('|') + 2), '[A2A3]h') },
  { id: 'prelude', world: 7, title: 'Prelude in C', by: 'Johann Sebastian Bach, 1722', bpm: 96, rh: prelR, lh: prelL },
];
export const songById = id => SONGS.find(s => s.id === id);
