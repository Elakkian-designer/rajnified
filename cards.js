// Rajinikanth Film Cards (v24). Stats are custom game ratings.
// Film row: [title, power, mass, style, rarity 0-4, wikiTitle, year, taWiki, altWiki, optionalPosterUrl]
const R = ["Common", "Rare", "Epic", "Legendary", "Superstar"];
const TYPES = ["film"];
const rankFor = c => {
  const a = (c.power + c.mass + c.style + c.punch) / 4;
  return a >= 85 ? "S" : a >= 75 ? "A" : a >= 65 ? "B" : a >= 50 ? "C" : "D";
};
const hash = t => [...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

const PUNCH = {
  "Baashha": 99, "Padayappa": 97, "Annamalai": 93, "Muthu": 88, "Sivaji: The Boss": 92,
  "Kabali": 94, "Jailer": 94, "Chandramukhi": 90, "Petta": 90, "Thalapathi": 82,
  "Enthiran": 85, "2.0": 80, "Kaala": 84, "Darbar": 86, "Coolie": 90,
  "Vettaiyan": 86, "Arunachalam": 84, "Billa": 88, "Mannan": 80, "Veera": 78,
  "Baba": 82, "Moondru Mugam": 85, "Nallavanukku Nallavan": 78, "Siva": 76,
  "Murattu Kaalai": 75, "Lingaa": 76
};

const AB = {
  "Baashha": { k: "tie" },
  "Padayappa": { k: "boost", s: "punch", v: 12 },
  "Enthiran": { k: "boost", s: "power", v: 15 },
  "Jailer": { k: "steal" },
  "Thalapathi": { k: "shield" },
  "Annamalai": { k: "boost", s: "mass", v: 12 },
  "Sivaji: The Boss": { k: "boost", s: "style", v: 12 },
  "2.0": { k: "boost", s: "power", v: 12 },
  "Petta": { k: "boost", s: "mass", v: 10 },
  "Coolie": { k: "steal" },
  "Vettaiyan": { k: "shield" },
  "Muthu": { k: "boost", s: "style", v: 10 },
  "Kabali": { k: "boost", s: "punch", v: 12 },
  "Chandramukhi": { k: "boost", s: "punch", v: 10 },
  "Billa": { k: "boost", s: "style", v: 12 },
  "Kaala": { k: "boost", s: "punch", v: 10 },
  "Darbar": { k: "boost", s: "mass", v: 8 },
  "Moondru Mugam": { k: "boost", s: "power", v: 10 },
  "Yejaman": { k: "boost", s: "mass", v: 8 },
  "Arunachalam": { k: "boost", s: "style", v: 8 }
};

const FILMS = [
  ["Apoorva Raagangal", 40, 35, 55, 0, "Apoorva Raagangal", 1975, "அபூர்வ ராகங்கள்"],
  ["Moondru Mudichu", 60, 55, 75, 1, "Moondru Mudichu", 1976, "மூன்று முடிச்சு"],
  ["16 Vayathinile", 50, 45, 60, 0, "16 Vayathinile", 1977, "16 வயதினிலே"],
  ["Bhuvana Oru Kelvikkuri", 45, 40, 50, 0, "Bhuvana Oru Kelvi Kuri", 1977, "புவனா ஒரு கேள்விக்குறி", "Bhuvana Oru Kelvikkuri"],
  ["Aval Appadithan", 35, 30, 55, 0, "Aval Appadithan", 1978, "அவள் அப்படித்தான்", "Aval Appadithan (soundtrack)"],
  ["Bhairavi", 55, 60, 50, 0, "Bairavi", 1978, "பைரவி (திரைப்படம்)"],
  ["Mullum Malarum", 70, 60, 65, 1, "Mullum Malarum", 1978, "முள்ளும் மலரும்"],
  ["Ilamai Oonjalaadukirathu", 45, 40, 60, 0, "Ilamai Oonjal Aadukirathu", 1978, "இளமை ஊஞ்சலாடுகிறது"],
  ["Thappu Thalangal", 40, 45, 50, 0, "Thappida Thala", 1978, "தப்புத் தாளங்கள்", "Thappu Thalangal"],
  ["Aarilirunthu Arubathu Varai", 65, 55, 50, 0, "Aarilirunthu Arubathu Varai", 1979, "ஆறிலிருந்து அறுபது வரை"],
  ["Dharma Yuddham", 65, 70, 55, 0, "Dharma Yuddham", 1979, "தர்மயுத்தம் (1979 திரைப்படம்)"],
  ["Annai Oru Aalayam", 50, 55, 45, 0, "Annai Oru Aalayam", 1979, "அன்னை ஓர் ஆலயம்"],
  ["Billa", 80, 75, 95, 3, "Billa (1980 film)", 1980, "பில்லா (1980 திரைப்படம்)"],
  ["Murattu Kaalai", 75, 85, 65, 1, "Murattu Kaalai (1980 film)", 1980, "முரட்டுக்காளை (1980 திரைப்படம்)"],
  ["Johnny", 60, 55, 80, 1, "Johnny (1980 film)", 1980, "ஜானி (1980 திரைப்படம்)"],
  ["Thillu Mullu", 35, 50, 85, 0, "Thillu Mullu (1981 film)", 1981, "தில்லு முல்லு"],
  ["Netrikkan", 70, 70, 60, 1, "Netrikkan (1981 film)", 1981, "நெற்றிக்கண் (திரைப்படம்)"],
  ["Pokkiri Raja", 70, 75, 65, 0, "Pokkiri Raja (1982 film)", 1982, "போக்கிரி ராஜா (1982 திரைப்படம்)"],
  ["Moondru Mugam", 85, 80, 75, 2, "Moondru Mugam", 1982, "மூன்று முகம்"],
  ["Thanga Magan", 65, 70, 60, 0, "Thanga Magan (1983 film)", 1983, "தங்க மகன் (1983 திரைப்படம்)"],
  ["Thanikattu Raja", 65, 70, 55, 0, "Thanikattu Raja", 1982, "தனிக்காட்டு ராஜா"],
  ["Thambikku Entha Ooru", 60, 65, 60, 0, "Thambikku Entha Ooru", 1984, "தம்பிக்கு எந்த ஊரு"],
  ["Nallavanukku Nallavan", 72, 78, 75, 1, "Nallavanukku Nallavan", 1984, "நல்லவனுக்கு நல்லவன்"],
  ["Naan Sigappu Manithan", 70, 75, 60, 1, "Naan Sigappu Manithan (1985 film)", 1985, "நான் சிகப்பு மனிதன் (1985 திரைப்படம்)"],
  ["Padikkadavan", 62, 68, 60, 0, "Padikkadavan (1985 film)", 1985, "படிக்காதவன் (1985 திரைப்படம்)"],
  ["Sri Raghavendrar", 50, 55, 60, 1, "Sri Raghavendrar", 1985, "ஸ்ரீ ராகவேந்திரர் (திரைப்படம்)"],
  ["Mr. Bharath", 55, 65, 70, 0, "Mr. Bharath (1986 film)", 1986, "மிஸ்டர் பாரத்"],
  ["Maaveeran", 68, 72, 65, 0, "Maaveeran (1986 film)", 1986, "மாவீரன் (1986 திரைப்படம்)"],
  ["Velaikaran", 60, 75, 65, 0, "Velaikaran (1987 film)", 1987, "வேலைக்காரன் (1987 திரைப்படம்)", "Velaikkaran (1987 film)"],
  ["Manithan", 66, 70, 62, 0, "Manithan (1987 film)", 1987, "மனிதன் (1987 திரைப்படம்)"],
  ["Guru Sishyan", 55, 60, 65, 0, "Guru Sishyan (1988 film)", 1988, "குரு சிஷ்யன் (1988 திரைப்படம்)"],
  ["Mappillai", 60, 70, 65, 0, "Mappillai (1989 film)", 1989, "மாப்பிள்ளை (1989 திரைப்படம்)"],
  ["Siva", 78, 80, 72, 1, "Siva (1989 Tamil film)", 1989, "சிவா (1989 திரைப்படம்)"],
  ["Raja Chinna Roja", 55, 60, 70, 0, "Raja Chinna Roja", 1989, "ராஜா சின்ன ரோஜா"],
  ["Panakkaran", 64, 70, 66, 0, "Panakkaran", 1990, "பணக்காரன்"],
  ["Athisaya Piravi", 58, 60, 62, 0, "Athisaya Piravi", 1990, "அதிசயப் பிறவி"],
  ["Dharmadurai", 70, 75, 65, 1, "Dharmadurai (1991 film)", 1991, "தர்மதுரை (1991 திரைப்படம்)"],
  ["Thalapathi", 88, 85, 80, 3, "Thalapathi", 1991, "தளபதி (திரைப்படம்)"],
  ["Pandian", 70, 74, 68, 0, "Pandian (film)", 1992, "பாண்டியன் (திரைப்படம்)"],
  ["Annamalai", 80, 90, 85, 3, "Annamalai (1992 film)", 1992, "அண்ணாமலை (திரைப்படம்)", "Annaamalai"],
  ["Mannan", 55, 65, 70, 1, "Mannan (film)", 1992, "மன்னன் (திரைப்படம்)"],
  ["Yejaman", 76, 86, 80, 2, "Yejaman", 1993, "எஜமான்"],
  ["Veera", 60, 70, 80, 1, "Veera (1994 film)", 1994, "வீரா (1994 திரைப்படம்)"],
  ["Uzhaippali", 65, 75, 60, 0, "Uzhaippali", 1993, "உழைப்பாளி (திரைப்படம்)"],
  ["Baashha", 92, 98, 90, 4, "Baashha", 1995, "பாட்ஷா"],
  ["Muthu", 75, 85, 88, 2, "Muthu (1995 film)", 1995, "முத்து (திரைப்படம்)"],
  ["Arunachalam", 78, 85, 75, 2, "Arunachalam (film)", 1997, "அருணாச்சலம் (திரைப்படம்)"],
  ["Padayappa", 90, 92, 88, 4, "Padayappa", 1999, "படையப்பா"],
  ["Baba", 70, 80, 85, 1, "Baba (2002 film)", 2002, "பாபா (திரைப்படம்)"],
  ["Chandramukhi", 82, 88, 90, 3, "Chandramukhi", 2005, "சந்திரமுகி (திரைப்படம்)"],
  ["Sivaji: The Boss", 85, 88, 95, 3, "Sivaji: The Boss", 2007, "சிவாஜி (திரைப்படம்)"],
  ["Enthiran", 95, 85, 95, 4, "Enthiran", 2010, "எந்திரன் (திரைப்படம்)"],
  ["Kochadaiiyaan", 75, 70, 80, 1, "Kochadaiiyaan", 2014, "கோச்சடையான் (திரைப்படம்)"],
  ["Lingaa", 78, 82, 80, 1, "Lingaa", 2014, "லிங்கா (திரைப்படம்)"],
  ["Kabali", 82, 88, 85, 2, "Kabali", 2016, "கபாலி", "Kabali (film)"],
  ["2.0", 92, 82, 88, 3, "2.0 (film)", 2018, "2.0 (திரைப்படம்)"],
  ["Kaala", 84, 90, 80, 2, "Kaala (2018 film)", 2018, "காலா (2018 திரைப்படம்)"],
  ["Petta", 88, 90, 95, 3, "Petta (film)", 2019, "பேட்ட (திரைப்படம்)"],
  ["Darbar", 80, 85, 82, 2, "Darbar (film)", 2020, "தர்பார் (திரைப்படம்)"],
  ["Annaatthe", 72, 85, 65, 1, "Annaatthe", 2021, "அண்ணாத்த"],
  ["Jailer", 90, 95, 95, 4, "Jailer (2023 Tamil film)", 2023, "ஜெயிலர் (2023 திரைப்படம்)"],
  ["Vettaiyan", 85, 85, 88, 3, "Vettaiyan", 2024, "வேட்டையன் (திரைப்படம்)"],
  ["Coolie", 88, 92, 90, 3, "Coolie (2025 film)", 2025, "கூலி (2025 திரைப்படம்)"]
];

const slugT = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const CARDS = FILMS.map(([title, power, mass, style, rarity, wiki, year, taWiki, altWiki, poster]) => {
  const punch = PUNCH[title] || Math.max(30, Math.min(90, Math.round(mass * 0.45 + style * 0.45 + (hash(title) % 13) - 3)));
  return {
    type: "film",
    title,
    power,
    mass,
    style,
    punch,
    rarity,
    year: year || "",
    wiki: wiki || title,
    taWiki: taWiki || "",
    altWiki: altWiki || "",
    poster: poster || ""
  };
}).map(c => {
  c.id = "film-" + slugT(c.title);
  c.ab = AB[c.title] || null;
  c.rank = rankFor(c);
  return c;
});

const CARD_IDX = {};
CARDS.forEach((c, i) => { CARD_IDX[c.id] = i; });

// Winning-moment lines. Cards not listed here get the fallback if they are Legendary or Superstar.
const PUNCH_LINES = {
  "Baashha": { en: "Once I say it, it's as good as a hundred times.", ta: "நான் ஒரு தடவை சொன்னா நூறு தடவை சொன்ன மாதிரி" },
  "Padayappa": { en: "My way is a way of its own.", ta: "என் வழி தனி வழி" },
  "Sivaji: The Boss": { en: "It's shaking the place, isn't it?", ta: "சும்மா அதிருதுல்ல" },
  "Jailer": { en: "Tiger ka Hukum.", ta: "டைகர் கா ஹுகும்" },
  "Kabali": { en: "Kabali da!", ta: "கபாலி டா!" },
  "Chandramukhi": { en: "Lakka lakka lakka!", ta: "லக்க லக்க லக்க" },
  "Enthiran": { en: "Speed 1 terahertz, memory 1 zettabyte.", ta: "வேகம் 1 டெராஹெர்ட்ஸ், நினைவகம் 1 ஜெட்டாபைட்" }
};
const PUNCH_FALLBACK = { en: "THALAIVAR STYLE!", ta: "தலைவர் ஸ்டைல்!" };
