/**
 * Common Pakistani first names: English spelling, Urdu spelling, gender.
 * Lets the assistant read names typed in lower case or in Urdu script, give
 * the other spelling, and tell which name is the bride's and which the groom's.
 * A name not listed still works; it just isn't converted between scripts.
 */
export type Gender = "f" | "m";
type Entry = [en: string, ur: string, g: Gender, ...alt: string[]];

const NAMES: Entry[] = [
  // Women
  ["Aisha", "عائشہ", "f", "ayesha", "aysha", "ayesh"], ["Amal", "امل", "f", "عمل"], ["Amna", "آمنہ", "f", "aamna"], ["Anam", "انعم", "f"], ["Aleena", "علینہ", "f", "alina"],
  ["Alishba", "علیشبہ", "f"], ["Anaya", "انایا", "f"], ["Aqsa", "اقصیٰ", "f", "اقصی"], ["Areeba", "عریبہ", "f", "areba"], ["Arooj", "عروج", "f"], ["Asma", "اسماء", "f", "اسما"],
  ["Bisma", "بسمہ", "f"], ["Daniya", "دانیہ", "f", "dania"], ["Eman", "ایمان", "f", "iman"], ["Esha", "ایشا", "f"],
  ["Fatima", "فاطمہ", "f", "fatma"], ["Fiza", "فضا", "f"], ["Hafsa", "حفصہ", "f"], ["Hania", "ہانیہ", "f", "haniya"], ["Hareem", "حریم", "f"], ["Hiba", "ہبہ", "f"],
  ["Hira", "حرا", "f"], ["Hoorain", "حورین", "f"], ["Iqra", "اقرا", "f", "اقراء"], ["Irha", "ارحا", "f"], ["Javeria", "جویریہ", "f", "javeriya"], ["Khadija", "خدیجہ", "f"],
  ["Komal", "کومل", "f"], ["Laiba", "لائبہ", "f"], ["Maham", "ماہم", "f"], ["Mahnoor", "ماہ نور", "f", "mahnur", "ماہنور"], ["Maira", "مائرہ", "f", "myra"],
  ["Maryam", "مریم", "f", "mariam"], ["Mehwish", "مہوش", "f"], ["Minahil", "مناہل", "f"], ["Mishal", "مشعل", "f"], ["Nabiha", "نبیہہ", "f"], ["Natasha", "نتاشا", "f"],
  ["Nimra", "نمرہ", "f"], ["Noor", "نور", "f", "nur"], ["Rabia", "رابعہ", "f"], ["Rida", "ردا", "f"], ["Rimsha", "رمشا", "f"], ["Rubab", "رباب", "f"], ["Saba", "صبا", "f"],
  ["Sadia", "سعدیہ", "f"], ["Sana", "ثنا", "f", "ثناء"], ["Sara", "سارہ", "f", "sarah"], ["Sehar", "سحر", "f", "sahar"], ["Sidra", "سدرہ", "f"], ["Sumaira", "سمیرا", "f"],
  ["Tooba", "طوبیٰ", "f", "tuba", "طوبی"], ["Urooj", "عروج", "f"], ["Warda", "وردہ", "f"], ["Zainab", "زینب", "f"], ["Zara", "زارا", "f", "zarah", "zahra", "زارہ"],
  ["Zoya", "زویا", "f"], ["Zunaira", "زنیرہ", "f"], ["Mehreen", "مہرین", "f"], ["Shiza", "شیزہ", "f"], ["Anum", "انعم", "f"], ["Areej", "اریج", "f"], ["Ramsha", "رمشا", "f"],
  // Men
  ["Abdullah", "عبداللہ", "m"], ["Adeel", "عدیل", "m"], ["Ahmed", "احمد", "m", "ahmad"], ["Ali", "علی", "m"], ["Arham", "ارحم", "m"], ["Arsalan", "ارسلان", "m"],
  ["Asad", "اسد", "m"], ["Ayaan", "ایان", "m", "ayan"], ["Bilal", "بلال", "m"], ["Danish", "دانش", "m"], ["Ehsan", "احسان", "m"], ["Faisal", "فیصل", "m"],
  ["Faraz", "فراز", "m"], ["Fahad", "فہد", "m", "fahd"], ["Farhan", "فرحان", "m"], ["Hadi", "ہادی", "m", "haadi"], ["Haider", "حیدر", "m"], ["Hamza", "حمزہ", "m"],
  ["Haris", "حارث", "m"], ["Hassan", "حسن", "m", "hasan"], ["Husnain", "حسنین", "m"], ["Ibrahim", "ابراہیم", "m"], ["Imran", "عمران", "m"], ["Junaid", "جنید", "m"],
  ["Kashif", "کاشف", "m"], ["Mustafa", "مصطفیٰ", "m", "مصطفی"], ["Muhammad", "محمد", "m", "mohammad", "muhammed"], ["Murtaza", "مرتضیٰ", "m"], ["Noman", "نعمان", "m"],
  ["Omar", "عمر", "m", "umar"], ["Osama", "اسامہ", "m", "usama"], ["Rayan", "ریان", "m", "rayyan"], ["Rehan", "ریحان", "m", "rayhan"], ["Saad", "سعد", "m"],
  ["Saim", "صائم", "m"], ["Salman", "سلمان", "m"], ["Shahzaib", "شاہ زیب", "m", "شاہزیب"], ["Shayan", "شایان", "m"], ["Sheheryar", "شہریار", "m", "shehryar", "sheharyar"],
  ["Taimur", "تیمور", "m", "taimoor", "timur"], ["Talha", "طلحہ", "m"], ["Usman", "عثمان", "m", "uthman"], ["Waleed", "ولید", "m"], ["Waqas", "وقاص", "m"],
  ["Yahya", "یحییٰ", "m"], ["Yousuf", "یوسف", "m", "yusuf", "yousaf"], ["Zain", "زین", "m"], ["Zaid", "زید", "m"], ["Zeeshan", "ذیشان", "m"], ["Zohaib", "زوہیب", "m"],
  ["Hamid", "حامد", "m"], ["Kamran", "کامران", "m"], ["Mohsin", "محسن", "m"], ["Nabeel", "نبیل", "m"], ["Rizwan", "رضوان", "m"], ["Sameer", "سمیر", "m"], ["Wahab", "وہاب", "m"],
];

const byKey = new Map<string, { en: string; ur: string; g: Gender }>();
for (const [en, ur, g, ...alt] of NAMES) {
  const v = { en, ur, g };
  for (const k of [en.toLowerCase(), ur, ...alt.map((a) => (/[؀-ۿ]/.test(a) ? a : a.toLowerCase()))]) if (!byKey.has(k)) byKey.set(k, v);
}
/** Urdu spellings, longest first (so "ماہ نور" wins over "نور"). */
const urduKeys = [...byKey.keys()].filter((k) => /[؀-ۿ]/.test(k)).sort((a, b) => b.length - a.length);

export function lookupName(word: string): { en: string; ur: string; g: Gender } | null {
  const w = word.trim();
  return byKey.get(/[؀-ۿ]/.test(w) ? w : w.toLowerCase()) ?? null;
}

/** Known names in a text, in the order they appear (English or Urdu script). */
export function knownNames(text: string): { en: string; ur: string; g: Gender; at: number; len: number }[] {
  const found: { en: string; ur: string; g: Gender; at: number; len: number }[] = [];
  const taken: [number, number][] = [];
  const add = (at: number, len: number, v: { en: string; ur: string; g: Gender }) => {
    if (taken.some(([a, b]) => at < b && at + len > a)) return;
    taken.push([at, at + len]);
    found.push({ ...v, at, len });
  };
  for (const k of urduKeys) {
    let i = text.indexOf(k);
    while (i >= 0) {
      const before = text[i - 1];
      const after = text[i + k.length];
      if ((!before || !/[؀-ۿ]/.test(before)) && (!after || !/[؀-ۿ]/.test(after))) add(i, k.length, byKey.get(k)!);
      i = text.indexOf(k, i + 1);
    }
  }
  for (const m of text.matchAll(/\p{L}[\p{L}'-]*/gu)) {
    if (/[؀-ۿ]/.test(m[0])) continue;
    const v = byKey.get(m[0].replace(/['’]s$/i, "").toLowerCase());
    if (v) add(m.index!, m[0].length, v);
  }
  return found.sort((a, b) => a.at - b.at).filter((v, i, a) => a.findIndex((x) => x.en === v.en) === i);
}

export const genderOf = (name: string): Gender | null => lookupName(name)?.g ?? null;
