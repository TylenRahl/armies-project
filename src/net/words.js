// Safety words for online play: eight plain English words that both players' screens show once they are connected
// (in two rows of four). They are worked out from the two browsers' DTLS fingerprints (the a=fingerprint lines of the
// invite and the reply, net/codes.js) and the session id the invite carries, so if someone in the middle swapped a
// code for one of their own, the fingerprints — and so the words — would differ between the two screens. Eight words
// are 64 bits: far too many for someone in the middle to try fingerprints of their own until the words happen to come
// out the same on both screens (with four, 32 bits, a fast computer could). The session id is in the hash too, so
// work done against one invite is no use against another. The players read the words to each other (voice, in the room) and stop if
// they are not the same. Pure: no browser objects but crypto.subtle (which node has too), tested in node.
//
// Used by net/rtc.js (each side's words once the codes are swapped) and the tests (net/net.test.js).

// 256 short plain words, one for each value of a byte. Fixed: changing the list changes everybody's words, so both
// players need the same version (the hello check in net/channel.js makes sure of that).
export const WORDS = Object.freeze([
  'acorn', 'actor', 'amber', 'anchor', 'angel', 'ankle', 'apple', 'apron', 'arrow', 'attic', 'autumn', 'badge', 'baker', 'bamboo', 'banjo', 'barn',
  'basket', 'beach', 'beard', 'bell', 'berry', 'bike', 'bird', 'blanket', 'boat', 'bone', 'book', 'boot', 'bottle', 'bowl', 'brick', 'bridge',
  'broom', 'bucket', 'bull', 'butter', 'button', 'cabin', 'cake', 'camel', 'candle', 'canoe', 'canyon', 'carpet', 'carrot', 'castle', 'cat', 'cave',
  'cello', 'chair', 'chalk', 'cheese', 'cherry', 'chess', 'circle', 'cliff', 'clock', 'cloud', 'clover', 'coat', 'coffee', 'comet', 'copper', 'coral',
  'corn', 'cotton', 'cow', 'crab', 'crane', 'crow', 'crown', 'cup', 'daisy', 'desert', 'diamond', 'dinner', 'dog', 'dolphin', 'donkey', 'door',
  'dragon', 'drum', 'duck', 'eagle', 'earth', 'egg', 'elbow', 'engine', 'fabric', 'falcon', 'feather', 'fence', 'fern', 'field', 'finger', 'fire',
  'fish', 'flag', 'flute', 'fog', 'forest', 'fork', 'fox', 'frog', 'garden', 'garlic', 'gate', 'ghost', 'giant', 'ginger', 'glass', 'glove',
  'goat', 'gold', 'grape', 'grass', 'guitar', 'hammer', 'harbor', 'harp', 'hat', 'hawk', 'heart', 'helmet', 'hill', 'hive', 'honey', 'horse',
  'house', 'igloo', 'iron', 'island', 'ivory', 'jacket', 'jam', 'jelly', 'jungle', 'kettle', 'key', 'king', 'kite', 'kitten', 'ladder', 'lake',
  'lamp', 'lemon', 'letter', 'lily', 'lion', 'lizard', 'lock', 'magnet', 'mango', 'maple', 'marble', 'meadow', 'melon', 'mirror', 'monkey', 'moon',
  'moose', 'mountain', 'mouse', 'mug', 'nail', 'needle', 'nest', 'night', 'noodle', 'oak', 'ocean', 'olive', 'onion', 'orange', 'otter', 'owl',
  'paddle', 'panda', 'paper', 'parrot', 'peach', 'pear', 'pencil', 'pepper', 'piano', 'pickle', 'pig', 'pillow', 'pine', 'planet', 'plum', 'pocket',
  'pony', 'potato', 'puzzle', 'queen', 'rabbit', 'radio', 'rain', 'raven', 'ribbon', 'river', 'robin', 'rocket', 'rose', 'ruby', 'saddle', 'sail',
  'salmon', 'sand', 'scarf', 'seal', 'shark', 'sheep', 'shell', 'ship', 'shoe', 'silver', 'sky', 'snail', 'snow', 'sock', 'spoon', 'squid',
  'star', 'stone', 'storm', 'sugar', 'sun', 'swan', 'table', 'tent', 'tiger', 'toast', 'tomato', 'tooth', 'tower', 'train', 'tree', 'tulip',
  'turtle', 'umbrella', 'valley', 'violin', 'wagon', 'walnut', 'wave', 'whale', 'wheel', 'willow', 'window', 'wing', 'wolf', 'wool', 'yarn', 'zebra'
])

// The SHA-256 of `text` (UTF-8) as bytes.
export async function sha256 (bytes) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
}
export const sha256Text = text => sha256(new TextEncoder().encode(text))

export const WORD_COUNT = 8

// The eight words (64 bits: one byte of the hash each) for a pair of fingerprints (strings like "sha-256 AB:CD:...")
// and the session id (32 hex digits, net/codes.js). The pair is sorted first, so the host and the guest, which see
// them the other way round, get the same words.
export async function wordsFor (fingerprintA, fingerprintB, sessionId) {
  if (typeof fingerprintA !== 'string' || typeof fingerprintB !== 'string') throw new Error('safety words need two fingerprints')
  if (typeof sessionId !== 'string' || !/^[0-9a-f]{32}$/.test(sessionId)) throw new Error('safety words need the session id')
  const pair = [fingerprintA.toUpperCase(), fingerprintB.toUpperCase()].sort()
  const h = await sha256Text(`WAP safety words v2\n${sessionId}\n${pair[0]}\n${pair[1]}`)
  return Array.from({ length: WORD_COUNT }, (_, i) => WORDS[h[i]])
}
