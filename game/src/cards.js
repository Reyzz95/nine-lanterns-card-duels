// Card pool, suits and the three Keeper decks for Nine Lanterns.
// Every card belongs to one of four suits, told apart by colour AND shape:
// Tide is a blue wave, Ember a red flame, Thorn a green leaf, Star a gold spark.

export const SUITS = {
  tide:  { name: 'Tide',  color: '#2e9be6', deep: '#155e96', pale: '#bfe6ff', glyph: 'wave' },
  ember: { name: 'Ember', color: '#ef5d3a', deep: '#9c2b12', pale: '#ffd9c4', glyph: 'flame' },
  thorn: { name: 'Thorn', color: '#4fbb5a', deep: '#256b31', pale: '#d2f4d2', glyph: 'leaf' },
  star:  { name: 'Star',  color: '#f2b63c', deep: '#9a6a10', pale: '#ffeec2', glyph: 'spark' },
};

// kind: 'creature' sits on the board and attacks; 'spell' resolves at once.
// Keywords: guard (must be attacked first), swift (attacks the turn it lands),
// leech (heals its hero for the damage it deals), spark N (pings on arrival).
export const CARDS = {
  // ---- Tide: draw, bounce, patient value ---------------------------------
  tidepool:  { name: 'Tidepool Sprite', suit: 'tide', kind: 'creature', cost: 1, atk: 2, hp: 1, art: 'sprite',
               text: 'A quick splash with opinions.' },
  brine:     { name: 'Brine Serpent', suit: 'tide', kind: 'creature', cost: 3, atk: 3, hp: 4, art: 'serpent',
               text: 'It counts your lanterns. Slowly.' },
  undertow:  { name: 'Undertow', suit: 'tide', kind: 'spell', cost: 2, spell: 'bounce', target: 'enemyCreature',
               text: 'Return an enemy creature to its hand.' },
  deepcall:  { name: 'Deep Call', suit: 'tide', kind: 'spell', cost: 3, spell: 'draw', amount: 2,
               text: 'Draw 2 cards.' },
  leviathan: { name: 'Lantern Leviathan', suit: 'tide', kind: 'creature', cost: 7, atk: 7, hp: 8, art: 'whale',
               keywords: ['guard'], text: 'Guard. Nine lights ride its back.' },
  // ---- Ember: burst, swift attackers, sparks ------------------------------
  cinder:    { name: 'Cinder Imp', suit: 'ember', kind: 'creature', cost: 1, atk: 2, hp: 1, art: 'imp',
               keywords: ['swift'], text: 'Swift. Already running.' },
  ashfox:    { name: 'Ash Fox', suit: 'ember', kind: 'creature', cost: 2, atk: 3, hp: 2, art: 'fox',
               text: 'It steals warmth, never fire.' },
  flare:     { name: 'Flare Bolt', suit: 'ember', kind: 'spell', cost: 2, spell: 'damage', amount: 3, target: 'any',
               text: 'Deal 3 damage to any target.' },
  pyre:      { name: 'Pyre Herald', suit: 'ember', kind: 'creature', cost: 4, atk: 4, hp: 3, art: 'herald',
               keywords: ['spark2'], text: 'Spark 2: deal 2 damage to the enemy hero when played.' },
  phoenix:   { name: 'Ninth Phoenix', suit: 'ember', kind: 'creature', cost: 6, atk: 6, hp: 5, art: 'phoenix',
               keywords: ['swift'], text: 'Swift. The ninth lantern is hers.' },
  // ---- Thorn: guards, growth, healing -------------------------------------
  sprout:    { name: 'Sprout Warden', suit: 'thorn', kind: 'creature', cost: 2, atk: 1, hp: 4, art: 'sprout',
               keywords: ['guard'], text: 'Guard. Small fence, big feelings.' },
  briar:     { name: 'Briar Stag', suit: 'thorn', kind: 'creature', cost: 4, atk: 4, hp: 5, art: 'stag',
               text: 'Antlers full of unlit lanterns.' },
  bloom:     { name: 'Bloom', suit: 'thorn', kind: 'spell', cost: 2, spell: 'buff', amount: 2, target: 'friendlyCreature',
               text: 'Give a friendly creature +2/+2.' },
  rain:      { name: 'Kind Rain', suit: 'thorn', kind: 'spell', cost: 3, spell: 'heal', amount: 6,
               text: 'Restore 6 life to your hero.' },
  elder:     { name: 'Elder of Roots', suit: 'thorn', kind: 'creature', cost: 6, atk: 5, hp: 9, art: 'elder',
               keywords: ['guard', 'leech'], text: 'Guard, Leech. Older than the tide.' },
  // ---- Star: shields, tricks, finishers -----------------------------------
  moth:      { name: 'Star Moth', suit: 'star', kind: 'creature', cost: 2, atk: 2, hp: 3, art: 'moth',
               keywords: ['leech'], text: 'Leech. Drinks lamplight, returns it.' },
  comet:     { name: 'Comet Knight', suit: 'star', kind: 'creature', cost: 4, atk: 5, hp: 4, art: 'knight',
               keywords: ['swift'], text: 'Swift. Arrives before its shadow.' },
  nova:      { name: 'Nova', suit: 'star', kind: 'spell', cost: 4, spell: 'sweep', amount: 2,
               text: 'Deal 2 damage to all enemy creatures.' },
  eclipse:   { name: 'Eclipse', suit: 'star', kind: 'spell', cost: 5, spell: 'destroy', target: 'enemyCreature',
               text: 'Destroy an enemy creature.' },
  oracle:    { name: 'Oracle of Nine', suit: 'star', kind: 'creature', cost: 5, atk: 4, hp: 6, art: 'oracle',
               text: 'She has seen this duel. Twice.' },
  // ---- Neutral harbour folk ------------------------------------------------
  gull:      { name: 'Harbour Gull', suit: 'star', kind: 'creature', cost: 1, atk: 1, hp: 2, art: 'gull',
               text: 'Owns the pier. Charges rent in chips.' },
  keeper:    { name: 'Lamp Keeper', suit: 'thorn', kind: 'creature', cost: 3, atk: 2, hp: 5, art: 'keeper',
               keywords: ['guard'], text: 'Guard. Trims every wick at dusk.' },
  crab:      { name: 'Lantern Crab', suit: 'tide', kind: 'creature', cost: 2, atk: 2, hp: 4, art: 'crab',
               text: 'Carries its own light, sideways.' },
  duelist:   { name: 'Pier Duelist', suit: 'ember', kind: 'creature', cost: 3, atk: 4, hp: 3, art: 'duelist',
               text: 'Fences for lantern oil and applause.' },
};

export const KEEPERS = [
  {
    id: 'mira', name: 'Mira of the Shallows', title: 'First Keeper', hp: 22, skill: 0.35,
    suit: 'tide', face: 'mira', taunt: 'The shallows are kind. I am learning.',
    deck: ['tidepool', 'tidepool', 'crab', 'crab', 'gull', 'sprout', 'brine', 'brine', 'undertow',
           'keeper', 'ashfox', 'deepcall', 'moth', 'briar', 'flare', 'bloom', 'rain', 'oracle',
           'tidepool', 'crab', 'gull', 'sprout', 'brine', 'keeper', 'moth', 'deepcall', 'briar',
           'undertow', 'bloom', 'leviathan'],
  },
  {
    id: 'cass', name: 'Cass Emberhand', title: 'Second Keeper', hp: 26, skill: 0.65,
    suit: 'ember', face: 'cass', taunt: 'Count your lanterns while they burn.',
    deck: ['cinder', 'cinder', 'ashfox', 'ashfox', 'gull', 'duelist', 'duelist', 'flare', 'flare',
           'pyre', 'pyre', 'comet', 'sprout', 'keeper', 'moth', 'briar', 'nova', 'bloom',
           'cinder', 'ashfox', 'duelist', 'flare', 'pyre', 'comet', 'keeper', 'briar', 'eclipse',
           'deepcall', 'phoenix', 'phoenix'],
  },
  {
    id: 'ninth', name: 'The Ninth Keeper', title: 'Keeper of the Last Light', hp: 30, skill: 0.92,
    suit: 'star', face: 'ninth', taunt: 'Nine lanterns. You may borrow none.',
    deck: ['moth', 'moth', 'crab', 'sprout', 'comet', 'comet', 'oracle', 'oracle', 'nova', 'nova',
           'eclipse', 'eclipse', 'elder', 'leviathan', 'phoenix', 'flare', 'deepcall', 'rain',
           'keeper', 'keeper', 'briar', 'pyre', 'duelist', 'ashfox', 'undertow', 'bloom',
           'comet', 'oracle', 'elder', 'leviathan'],
  },
];

// The player's harbour deck: a little of every suit, built to combine.
export const PLAYER_DECK = [
  'tidepool', 'tidepool', 'cinder', 'cinder', 'crab', 'crab', 'sprout', 'sprout', 'gull', 'moth',
  'ashfox', 'ashfox', 'keeper', 'keeper', 'duelist', 'flare', 'flare', 'undertow', 'bloom', 'deepcall',
  'brine', 'brine', 'briar', 'briar', 'pyre', 'comet', 'rain', 'oracle', 'nova', 'phoenix',
];

export function cardDef(id) { return CARDS[id]; }
export function hasKeyword(def, word) { return (def.keywords || []).includes(word); }
export function sparkAmount(def) {
  const hit = (def.keywords || []).find((k) => k.startsWith('spark'));
  return hit ? Number(hit.slice(5)) : 0;
}
