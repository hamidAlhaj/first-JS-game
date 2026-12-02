/**
 * ALL story text lives here (edit freely; docs/STORY.md has the lore). Arabic is the default
 * language; every line has an Arabic and an English version.
 */
export type Language = 'ar' | 'en';

export interface Localized {
  readonly ar: string;
  readonly en: string;
}

export interface StoryLine {
  /** Speaker name shown above the text. */
  readonly speaker: Localized;
  readonly text: Localized;
}

/** The villain behind everything. */
export const PHARAOH: Localized = { ar: 'أميستاب', en: 'Amistab' };

/** Last words, keyed by boss enemy id — shown when that boss dies (the Frost Acolyte when caught). */
export const BOSS_LAST_WORDS: Readonly<Record<string, StoryLine>> = {
  banana_ape: {
    speaker: { ar: 'القرد الموزي', en: 'Banana Ape' },
    text: {
      ar: 'لن تستطيع إيقافه... الفرعون أميستاب منحني الوعي، وهو من سحر الأعشاب والأشجار. أنا أتبع فرعون أفريقيا!',
      en: 'You cannot stop him... Pharaoh Amistab gave me my mind. He enchanted the grass and the trees. I serve the Pharaoh of Africa!',
    },
  },
  frost_acolyte: {
    speaker: { ar: 'تلميذ الصقيع', en: 'Frost Acolyte' },
    text: {
      ar: 'لقد فشلت... لكنك لن تهزم فرعون أفريقيا أميستاب أبداً.',
      en: 'I failed... but you will never defeat the Pharaoh of Africa, Amistab.',
    },
  },
  ashfang: {
    speaker: { ar: 'أشفانغ', en: 'Ashfang' },
    text: {
      ar: 'عوااااء... سيدي غريفماو سيأخذ بثأري!',
      en: 'Aroooo... my master Gravemaw will avenge me!',
    },
  },
  gravemaw: {
    speaker: { ar: 'غريفماو', en: 'Gravemaw' },
    text: {
      ar: 'للفرعون أميستاب خمسة أتباع... وما أنا إلا واحد منهم.',
      en: 'Pharaoh Amistab has five followers... and I was only one of them.',
    },
  },
};

export function localize(text: Localized, lang: Language): string {
  return text[lang];
}
