// Themenfelder für Vokabeln. Zuordnung über Wortart und Schlagwörter in den englischen Bedeutungen.
// Ein Wort kann mehreren Themen angehören. Später können Zuordnungen in themes-overrides.json
// von Hand korrigiert werden.

export const THEMES = [
  { id: 'familie', label: 'Familie & Menschen', icon: '人',
    words: ['mother', 'father', 'mom', 'dad', 'son', 'daughter', 'brother', 'sister', 'family', 'wife', 'husband',
      'child', 'children', 'grandfather', 'grandmother', 'grandson', 'uncle', 'aunt', 'friend', 'person', 'people',
      'man', 'woman', 'boy', 'girl', 'baby', 'parent', 'relative', 'neighbor', 'guest', 'classmate', 'colleague',
      'old man', 'married', 'marry', 'wedding', 'mr', 'mrs', 'miss', 'lady', 'gentleman'] },
  { id: 'essen', label: 'Essen & Trinken', icon: '饭',
    words: ['eat', 'drink', 'food', 'meal', 'rice', 'noodle', 'tea', 'coffee', 'water', 'milk', 'beer', 'wine',
      'fruit', 'apple', 'banana', 'vegetable', 'meat', 'fish', 'egg', 'bread', 'restaurant', 'breakfast', 'lunch',
      'dinner', 'cook', 'delicious', 'tasty', 'hungry', 'thirsty', 'dish', 'soup', 'sugar', 'salt', 'chopsticks',
      'bowl', 'cup', 'watermelon', 'dumpling', 'juice', 'beef', 'chicken', 'pork', 'sweet', 'sour', 'spicy'] },
  { id: 'zeit', label: 'Zeit & Datum', icon: '时',
    words: ['day', 'today', 'tomorrow', 'yesterday', 'year', 'month', 'week', 'hour', 'minute', 'second', 'time',
      'morning', 'afternoon', 'evening', 'night', 'noon', 'now', 'o\'clock', 'monday', 'sunday', 'weekend',
      'date', 'birthday', 'holiday', 'festival', 'early', 'late', 'soon', 'already', 'before', 'after', 'past',
      'future', 'moment', 'when', 'always', 'often', 'sometimes', 'spring', 'summer', 'autumn', 'winter'] },
  { id: 'zahlen', label: 'Zahlen & Mengen', icon: '数',
    words: ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'hundred', 'thousand',
      'ten thousand', 'zero', 'half', 'number', 'many', 'much', 'few', 'little', 'some', 'all', 'every', 'each',
      'percent', 'pair', 'more', 'most', 'amount', 'quantity', 'kilogram', 'meter', 'kilometer'] },
  { id: 'orte', label: 'Orte & Reisen', icon: '路',
    words: ['country', 'city', 'china', 'beijing', 'shanghai', 'place', 'street', 'road', 'travel', 'trip',
      'hotel', 'airport', 'station', 'park', 'village', 'town', 'world', 'map', 'east', 'west', 'south', 'north',
      'left', 'right', 'front', 'behind', 'inside', 'outside', 'near', 'far', 'where', 'here', 'there', 'abroad',
      'passport', 'visit', 'tour', 'mountain', 'river', 'sea', 'island'] },
  { id: 'verkehr', label: 'Verkehr', icon: '车',
    words: ['car', 'bus', 'taxi', 'train', 'plane', 'airplane', 'bicycle', 'bike', 'subway', 'ship', 'boat',
      'drive', 'ride', 'ticket', 'traffic', 'stop', 'get on', 'get off', 'walk', 'go to', 'arrive', 'leave'] },
  { id: 'wohnen', label: 'Wohnen & Alltag', icon: '家',
    words: ['home', 'house', 'room', 'door', 'window', 'table', 'chair', 'bed', 'sleep', 'wash', 'clean', 'kitchen',
      'bathroom', 'clothes', 'shirt', 'shoes', 'hat', 'wear', 'phone', 'computer', 'television', 'tv', 'key', 'light',
      'lamp', 'box', 'bag', 'umbrella', 'get up', 'live', 'apartment', 'floor', 'wall', 'garden'] },
  { id: 'arbeit', label: 'Schule & Arbeit', icon: '学',
    words: ['study', 'learn', 'school', 'student', 'teacher', 'class', 'lesson', 'exam', 'test', 'homework',
      'book', 'pen', 'paper', 'read', 'write', 'university', 'college', 'work', 'job', 'company', 'office',
      'boss', 'meeting', 'business', 'doctor', 'nurse', 'driver', 'worker', 'manager', 'question', 'answer',
      'knowledge', 'practice', 'exercise', 'library', 'dictionary'] },
  { id: 'koerper', label: 'Körper & Gesundheit', icon: '身',
    words: ['body', 'head', 'eye', 'ear', 'mouth', 'nose', 'hand', 'foot', 'leg', 'arm', 'face', 'hair', 'tooth',
      'heart', 'stomach', 'sick', 'ill', 'illness', 'hospital', 'medicine', 'pain', 'hurt', 'healthy', 'health',
      'tired', 'fever', 'cold (illness)', 'cough', 'sport', 'exercise', 'swim', 'run', 'tall', 'fat', 'thin'] },
  { id: 'natur', label: 'Natur & Wetter', icon: '天',
    words: ['weather', 'rain', 'snow', 'wind', 'sun', 'sunny', 'cloud', 'sky', 'hot', 'cold', 'warm', 'cool',
      'tree', 'flower', 'grass', 'animal', 'dog', 'cat', 'bird', 'horse', 'panda', 'nature', 'earth', 'moon',
      'star', 'environment', 'temperature', 'degree', 'forest', 'lake'] },
  { id: 'gefuehle', label: 'Gefühle & Charakter', icon: '心',
    words: ['happy', 'glad', 'sad', 'angry', 'like', 'love', 'hate', 'afraid', 'fear', 'worry', 'hope', 'feel',
      'feeling', 'interest', 'interested', 'kind', 'friendly', 'nice', 'good', 'bad', 'beautiful', 'pretty',
      'satisfied', 'surprised', 'excited', 'nervous', 'lonely', 'patient', 'polite', 'smart', 'clever',
      'serious', 'careful', 'brave', 'smile', 'laugh', 'cry'] },
  { id: 'einkaufen', label: 'Einkaufen & Geld', icon: '钱',
    words: ['buy', 'sell', 'money', 'yuan', 'kuai', 'price', 'cheap', 'expensive', 'shop', 'store', 'market',
      'supermarket', 'pay', 'cost', 'bank', 'card', 'discount', 'customer', 'goods'] },
  { id: 'freizeit', label: 'Freizeit & Hobbys', icon: '玩',
    words: ['play', 'game', 'movie', 'film', 'music', 'song', 'sing', 'dance', 'ball', 'football', 'basketball',
      'tennis', 'party', 'picture', 'photo', 'draw', 'paint', 'hobby', 'fun', 'interesting', 'concert', 'museum',
      'internet', 'online', 'chess', 'novel', 'story'] },
  { id: 'sprache', label: 'Sprechen & Sprache', icon: '说',
    words: ['say', 'speak', 'talk', 'tell', 'ask', 'call', 'language', 'chinese', 'english', 'word', 'character',
      'sentence', 'meaning', 'name', 'letter', 'message', 'news', 'understand', 'know', 'think', 'explain',
      'listen', 'hear', 'thank', 'sorry', 'hello', 'goodbye', 'please', 'welcome', 'introduce'] },
];

// Wortarten aus der HSK-Liste (ICTCLAS-Kürzel), die ein eigenes Themenfeld ergeben.
const POS_THEMES = {
  m: 'zahlen', // Numerale
  q: 'zahlen', // Zählwörter
  t: 'zeit', // Zeitwörter
  ns: 'orte', // Ortsnamen
  s: 'orte', // Ortsangaben
};
const GRAMMAR_POS = new Set(['r', 'p', 'c', 'u', 'y', 'e', 'o', 'd']);

export const GRAMMAR = { id: 'grammatik', label: 'Kleine Wörter & Grammatik', icon: '的' };
export const OTHER = { id: 'sonstiges', label: 'Weitere Wörter', icon: '字' };

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const matchers = THEMES.map((t) => ({
  id: t.id,
  re: new RegExp(`\\b(${t.words.map(escape).join('|')})s?\\b`, 'i'),
}));

/** Ordnet einem Wort (Bedeutungen + Wortarten) Themen-IDs zu, mindestens eine. */
export function themesFor(meanings, pos) {
  const found = new Set();
  const text = meanings.join('; ');
  for (const m of matchers) if (m.re.test(text)) found.add(m.id);
  for (const p of pos) if (POS_THEMES[p]) found.add(POS_THEMES[p]);
  if (found.size === 0 && pos.some((p) => GRAMMAR_POS.has(p))) found.add(GRAMMAR.id);
  if (found.size === 0) found.add(OTHER.id);
  return [...found];
}
