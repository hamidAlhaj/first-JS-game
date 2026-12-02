# Story — the lore so far

All in-game text lives in `packages/shared/src/config/story.ts` (Arabic + English). This file explains
what is going on, so writers and the artist share the same picture. Arabic is the game's default language.

## The villain: Pharaoh Amistab (الفرعون أميستاب)

- Called **"the Pharaoh of Africa" (فرعون أفريقيا)**.
- He has **five followers** (Gravemaw: "Pharaoh Amistab has five followers... and I was only one of them").
- He gives minds to creatures and enchants nature: he **enchanted the grass and the trees** of the Forest
  and gave the Banana Ape his mind.
- His followers are loyal to the end — each one warns the hero that Amistab cannot be stopped.

## The followers we have met (3 of 5)

| Biome / level | Follower | What we learn |
|---|---|---|
| Forest, level 3 | **Banana Ape** (القرد الموزي) | Amistab gave him his mind; Amistab enchanted the grass and trees; he serves the Pharaoh of Africa. |
| Ice, level 6 | **Frost Acolyte** (تلميذ الصقيع) — a weak human mage | Flees through the frozen maze rather than fight fair; when caught he admits failure but swears the hero will never defeat Amistab. |
| Lava, level 8 | **Ashfang** (أشفانغ), Gravemaw's crazed hound | Not a follower himself — Gravemaw's beast. Dying, he howls that his master will avenge him. |
| Lava, level 9 | **Gravemaw**, the Rust Colossus (غريفماو) | Reveals there are **five** followers — he was only one. |

Two followers are still unknown (for later biomes / Phase 3).

## The Pyramid Palace (levels 10–15)

Amistab's own palace: a pyramid guarded by gods and kings of old Egypt (original takes on public-domain
mythology). Alaa climbs it room by room.

1. **Level 10 — Gate of the Pyramid.** His voice echoes as Alaa enters: he knows about the three dead followers and waits at the top.
2. **Level 11 — Throne Halls.** After four guardians, the Throne Hall. A crowd of warriors and gods charges;
   Amistab stops them with one hand — Alaa is his alone. At half strength he laughs and offers Alaa a
   place as his follower.
   - *Yes* (secret ending): Alaa kneels and becomes **the fourth follower of Amistab**. (Then the choice comes back.)
   - *No*: he puts on his **golden armor** and crushes Alaa — not dead: thrown to the bottom of the
     pyramid, on the other side.
3. **Levels 12–14 — the climb back.** From the dark lower tombs (Sobek, Thoth, the Red King, a priest of
   the serpent Apep) through the Hall of Stars (Nut, Ma'at, Set, Sekhmet) to the Summit Sanctum
   (Horus, Ra, Osiris, Amun). It gets brighter and more golden the higher Alaa climbs.
4. **Level 15 — Amistab's Throne.** He is surprised Alaa came back. Human form, then the golden armor
   (its ankh core is its weakness), then the last duel. Dying, he says two followers still walk the
   world — **TO BE CONTINUED**.

## Last words (as in the game)

**Banana Ape** (when he dies, level 3)
- AR: «لن تستطيع إيقافه... الفرعون أميستاب منحني الوعي، وهو من سحر الأعشاب والأشجار. أنا أتبع فرعون أفريقيا!»
- EN: "You cannot stop him... Pharaoh Amistab gave me my mind. He enchanted the grass and the trees. I serve the Pharaoh of Africa!"

**Frost Acolyte** (when caught, level 6)
- AR: «لقد فشلت... لكنك لن تهزم فرعون أفريقيا أميستاب أبداً.»
- EN: "I failed... but you will never defeat the Pharaoh of Africa, Amistab."

**Ashfang** (when he dies, level 8)
- AR: «عوااااء... سيدي غريفماو سيأخذ بثأري!»
- EN: "Aroooo... my master Gravemaw will avenge me!"

**Amistab** (all lines in `PYRAMID_STORY`, story.ts)
- Level 10 start — AR: «مرحباً بك في قصري أيها الصغير... لقد قتلت ثلاثة من أتباعي. تعال، أنا بانتظارك في الأعلى.» — EN: "Welcome to my palace, little one... You killed three of my followers. Come, I am waiting at the top."
- Level 11, he stops the crowd — AR: «توقفوا! هذا لي وحدي... أنت؟ من قتل القرد وتلميذ الصقيع وغريفماو؟ مضحك.» — EN: "Stop! This one is mine... You? The one who killed the Ape, the Frost Acolyte and Gravemaw? Amusing."
- Level 11, the choice — AR: «أنت قوي... قتلت ثلاثة من أتباعي، وبقي لي اثنان لا يعرفهما أحد. اركع وكن أحد أتباعي، أو مُت.» — EN: "You are strong... You killed three of my followers, and two remain that no one knows. Kneel and become my follower, or die."
- Level 11, after NO — AR: «إذن، شاهد القوة الحقيقية لفرعون أفريقيا!» — EN: "Then witness the true power of the Pharaoh of Africa!"
- Level 11, defeat — AR: «ارمُوه إلى قاع الهرم... إن عاد، فسأكون بانتظاره.» — EN: "Throw him to the bottom of the pyramid... If he returns, I will be waiting."
- Level 15 start — AR: «عدت؟ عنيد... هذه المرة لن يرحمك أحد.» — EN: "You came back? Stubborn... This time no one will spare you."
- Level 15 death — AR: «هزمتني... لكن اثنين من أتباعي ما زالا في هذا العالم... هذه ليست النهاية.» — EN: "You defeated me... but two of my followers still walk this world... This is not the end."
- Secret ending text — AR: «أصبح علاء التابع الرابع لأميستاب...» — EN: "Alaa became the fourth follower of Amistab..."

**Gravemaw** (when he dies, level 9)
- AR: «للفرعون أميستاب خمسة أتباع... وما أنا إلا واحد منهم.»
- EN: "Pharaoh Amistab has five followers... and I was only one of them."

## Open questions for the writer
- Who is the hero Alaa and why does she/he hunt Amistab? (name and pronouns still to decide)
- The two remaining followers (Amistab's last words promise them for later).
- The speaker names in Arabic (القرد الموزي، تلميذ الصقيع، أشفانغ، غريفماو) are first drafts — change them in story.ts.
