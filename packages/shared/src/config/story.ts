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
  amistab: {
    speaker: { ar: 'أميستاب، فرعون أفريقيا', en: 'Amistab, the Pharaoh of Africa' },
    text: {
      ar: 'هزمتني... لكن اثنين من أتباعي ما زالا في هذا العالم... هذه ليست النهاية.',
      en: 'You defeated me... but two of my followers still walk this world... This is not the end.',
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

const AMISTAB_SPEAKER: Localized = { ar: 'أميستاب، فرعون أفريقيا', en: 'Amistab, the Pharaoh of Africa' };
const line = (ar: string, en: string): StoryLine => ({ speaker: AMISTAB_SPEAKER, text: { ar, en } });

/** The Pyramid Palace story (levels 10–15), in order. */
export const PYRAMID_STORY = {
  /** Level 10 starts: his voice echoes through the palace. */
  l10Start: line(
    'مرحباً بك في قصري أيها الصغير... لقد قتلت ثلاثة من أتباعي. تعال، أنا بانتظارك في الأعلى.',
    'Welcome to my palace, little one... You killed three of my followers. Come, I am waiting at the top.',
  ),
  /** Level 11, the Throne Hall: he stops the charging crowd. */
  l11Crowd: line(
    'توقفوا! هذا لي وحدي... أنت؟ من قتل القرد وتلميذ الصقيع وغريفماو؟ مضحك.',
    'Stop! This one is mine... You? The one who killed the Ape, the Frost Acolyte and Gravemaw? Amusing.',
  ),
  /** Level 11 at 50%: the offer. */
  l11Choice: line(
    'أنت قوي... قتلت ثلاثة من أتباعي، وبقي لي اثنان لا يعرفهما أحد. اركع وكن أحد أتباعي، أو مُت.',
    'You are strong... You killed three of my followers, and two remain that no one knows. Kneel and become my follower, or die.',
  ),
  /** Level 11 after "No": the golden armor. */
  l11ArmorOn: line('إذن، شاهد القوة الحقيقية لفرعون أفريقيا!', 'Then witness the true power of the Pharaoh of Africa!'),
  /** Level 11: the scripted defeat. */
  l11Defeat: line('ارمُوه إلى قاع الهرم... إن عاد، فسأكون بانتظاره.', 'Throw him to the bottom of the pyramid... If he returns, I will be waiting.'),
  /** Level 15 starts. */
  l15Start: line('عدت؟ عنيد... هذه المرة لن يرحمك أحد.', 'You came back? Stubborn... This time no one will spare you.'),
} as const;

/** Buttons and screens around the story. */
export const STORY_UI = {
  choiceQuestion: { ar: 'هل تصبح أحد أتباعي؟', en: 'Become one of my followers?' },
  yes: { ar: 'نعم', en: 'Yes' },
  no: { ar: 'لا', en: 'No' },
  badEnding: { ar: 'أصبح علاء التابع الرابع لأميستاب...', en: 'Alaa became the fourth follower of Amistab...' },
  achievementFollower: { ar: 'إنجاز سري: تابع الفرعون', en: 'Secret achievement: Follower of the Pharaoh' },
  fall: { ar: 'سقط علاء إلى قاع الهرم... على الجانب الآخر.', en: 'Alaa fell to the bottom of the pyramid... on the other side.' },
  toBeContinued: { ar: 'يتبع...', en: 'TO BE CONTINUED...' },
  credits: {
    ar: ['علاء', 'قصة وتصميم: فريقنا', 'رسومات: فنانّا', 'برمجة: فريق علاء', '', 'تابعان مجهولان ما زالا في هذا العالم...'],
    en: ['ALAA', 'Story & design: our team', 'Art: our artist', 'Code: the Alaa team', '', 'Two unknown followers still walk this world...'],
  },
} as const;

export const ACHIEVEMENT_FOLLOWER = 'follower_of_the_pharaoh';
