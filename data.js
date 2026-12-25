// Generic international level and tone numbering. Swap in the salon's own brand chart here.
const LEVELS = ['Black', 'Darkest brown', 'Dark brown', 'Brown', 'Light brown', 'Dark blonde', 'Blonde', 'Light blonde', 'Very light blonde', 'Lightest blonde'];
const LV = [.175, .225, .275, .33, .395, .465, .545, .635, .725, .81];
const TONES = [
  { id: 'natural', n: 'Natural', d: '0', c: .05, h: 62, t: 'Neutral' }, { id: 'ash', n: 'Ash', d: '1', c: .014, h: 95, t: 'Cool' },
  { id: 'pearl', n: 'Pearl violet', d: '2', c: .042, h: 345, t: 'Cool' }, { id: 'gold', n: 'Gold', d: '3', c: .08, h: 74, t: 'Warm' },
  { id: 'copper', n: 'Copper', d: '4', c: .092, h: 52, t: 'Warm' }, { id: 'mahogany', n: 'Mahogany', d: '5', c: .085, h: 14, t: 'Cool' },
  { id: 'red', n: 'Red', d: '6', c: .12, h: 27, t: 'Warm' }, { id: 'matt', n: 'Matt', d: '7', c: .04, h: 108, t: 'Neutral' },
  { id: 'mocha', n: 'Mocha', d: '8', c: .062, h: 46, t: 'Neutral' }];
const FASHION = [['Burgundy', '#5e1027', 4, 'Cool'], ['Cherry', '#9c0f26', 5, 'Cool'], ['Plum', '#4f1c4c', 4, 'Cool'], ['Violet', '#5b2f97', 7, 'Cool'], ['Lavender', '#b19ad3', 10, 'Cool'], ['Magenta', '#b01670', 7, 'Cool'], ['Pastel pink', '#eeb0bf', 10, 'Cool'], ['Rose gold', '#d79a8a', 9, 'Warm'], ['Peach', '#f2ab83', 9, 'Warm'], ['Orange', '#dd5a17', 8, 'Warm'], ['Midnight blue', '#17264f', 3, 'Cool'], ['Electric blue', '#1c55c4', 9, 'Cool'], ['Teal', '#0f6f78', 8, 'Cool'], ['Emerald', '#0c6b46', 8, 'Cool'], ['Mint', '#a3d9bf', 10, 'Cool'], ['Silver', '#b4b7bd', 10, 'Cool'], ['Smoky grey', '#6d6f75', 8, 'Cool'], ['Platinum', '#e6dcc8', 10, 'Cool'], ['Honey', '#b9803a', 7, 'Warm'], ['Caramel', '#9a6232', 6, 'Warm']];
const SHADES = [];
TONES.forEach(t => LV.forEach((L, i) => { const f = [.3, .42, .6, .78, .9, 1, 1, .95, .82, .66][i], l = L - (t.id === 'mocha' ? .012 : 0), r = t.h * Math.PI / 180;
  SHADES.push({ id: (i + 1) + '.' + t.d, code: (i + 1) + '.' + t.d, name: t.id === 'natural' ? LEVELS[i] : t.n + ' ' + LEVELS[i].toLowerCase(), fam: t.id, level: i + 1, tone: t.t, hex: okHex([l, t.c * f * Math.cos(r), t.c * f * Math.sin(r)]) }); }));
FASHION.forEach(([n, hex, level, tone]) => SHADES.push({ id: 'f-' + n, code: '', name: n, fam: 'fashion', level, tone, hex }));

const STYLES = [['all', 'All over', 'One colour from root to tip'], ['balayage', 'Balayage', 'Hand painted, brighter towards the ends'], ['highlights', 'Highlights', 'Even streaks from the root'], ['babylights', 'Babylights', 'Very fine, soft streaks'], ['face', 'Face frame', 'Brighter pieces around the face'], ['ombre', 'Ombre', 'Dark roots melting into light ends'], ['chunky', 'Chunky', 'Wide, bold streaks'], ['dip', 'Dip dye', 'Only the ends']];

const HAIR = [
  { n: 'Hair spa', f: ['dry', 'dull', 'rough'], look: [.3, .25], see: 'Softer and easier to comb, with a light shine.', last: 'About 2 to 4 weeks', d: 'Massage, mask and steam. The gentlest place to start.' },
  { n: 'Bond repair', f: ['damaged', 'split'], look: [.25, .3], see: 'Stronger feel and less breakage. The look changes only a little.', last: 'About 4 to 6 weeks', d: 'For bleached, coloured or heat-damaged hair. Good before or with lightening.' },
  { n: 'Protein mask', f: ['damaged', 'thin'], look: [.25, .25], see: 'Fuller, firmer strands.', last: 'About 3 to 4 weeks', d: 'For weak, stretchy hair. Too much protein can make dry hair stiff.' },
  { n: 'Gloss or toner', f: ['dull', 'brassy'], look: [.85, .15], see: 'Strong shine and a cleaner tone.', last: 'About 4 to 6 weeks', d: 'Evens out orange or yellow after lightening.' },
  { n: 'Smoothing or keratin', f: ['frizz', 'rough', 'straight'], look: [.6, .9], see: 'Much less frizz and a sleeker fall.', last: 'About 3 to 5 months', no: ['preg', 'scalp', 'bleach', 'allergy'], d: 'Some smoothing products release formaldehyde when heated. Check the label and keep the room well aired.' },
  { n: 'Scalp care for dandruff', f: ['dandruff', 'oily'], look: [.1, 0], see: 'A cleaner, calmer scalp. The lengths look the same.', last: 'Repeat every 2 to 4 weeks', no: ['scalp'], d: 'Exfoliating wash and scalp mask. If flakes keep returning, a doctor should look.' },
  { n: 'Trim and dusting', f: ['split', 'rough'], look: [.1, .3], see: 'Neater ends straight away.', last: 'About 8 to 10 weeks', d: 'Split ends cannot be repaired, only cut.' }];
const SKIN = [
  { n: 'Hydrating facial', f: ['sdry', 'sdull', 'event'], see: 'Plumper, dewy skin the same day.', last: 'About 1 to 2 weeks', d: 'Safe first choice for most skin, and a good pick before an event.' },
  { n: 'De-tan pack', f: ['tan', 'sdull'], see: 'Surface tan and dullness look lighter. It does not change natural skin colour.', last: 'About 2 to 4 weeks with sunscreen', no: ['active', 'peel', 'allergy'], d: 'Avoid strong sun for a few days after.' },
  { n: 'Deep clean-up', f: ['black', 'soily'], see: 'Clearer pores. Some redness for a few hours.', last: 'About 3 to 4 weeks', no: ['active'], d: 'Steam, gentle exfoliation and extraction.' },
  { n: 'Calming facial', f: ['sens', 'redness'], see: 'Less redness and tightness.', last: 'About 1 to 2 weeks', d: 'Fragrance-free, with no scrub or steam.' },
  { n: 'Brightening facial', f: ['sdull', 'marks'], see: 'Fresher, more even glow.', last: 'About 2 to 3 weeks', no: ['active', 'peel', 'allergy', 'preg'], d: 'Often uses vitamin C or mild acids. Marks need weeks of care, not one visit.' },
  { n: 'Glow facial before an event', f: ['event'], see: 'Smooth base for make-up.', last: 'About 3 to 5 days', no: ['active'], d: 'Do it 2 to 3 days before, never a new product on the day.' }];
const ASK = {
  hair: [['frizz', 'Frizz'], ['dry', 'Dryness'], ['dull', 'No shine'], ['damaged', 'Bleach or heat damage'], ['split', 'Split ends'], ['rough', 'Rough texture'], ['brassy', 'Orange or brassy'], ['dandruff', 'Dandruff'], ['oily', 'Oily scalp'], ['thin', 'Weak, thin strands'], ['straight', 'Wants it sleeker']],
  skin: [['sdry', 'Dry'], ['soily', 'Oily'], ['sens', 'Sensitive'], ['tan', 'Sun tan'], ['sdull', 'Dullness'], ['black', 'Blackheads'], ['redness', 'Redness'], ['marks', 'Old marks'], ['event', 'Event this week']],
  safe: [['allergy', 'Past reaction to colour or products'], ['preg', 'Pregnant or breastfeeding'], ['scalp', 'Sore or broken scalp'], ['bleach', 'Bleached in last 2 weeks'], ['active', 'Active acne, rash or broken skin'], ['peel', 'Recent peel, or using retinoids'], ['loss', 'Sudden hair loss or patches']] };
