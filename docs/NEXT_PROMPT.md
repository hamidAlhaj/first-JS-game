# Next tasks — prompt (English) + الترجمة العربية

> **Status (2026-12-03): all 8 done** — see docs/DECISIONS.md "Next tasks batch". Kept as a record.

Paste the English part into the AI. The Arabic part is the same text, for the team.

---

## English

Read AGENTS.md and CLAUDE.md first. Keep the multiplayer-ready architecture (logic in
packages/shared, seeded RNG, nearest-player AI). Work task by task, commit after each, update
GAME_DESIGN.md / DECISIONS.md, run typecheck + lint + build + the fairness audit, and check the game
in the browser (max 2 screenshots per task).

1. **Gold outside the runs.** The gold (coins) collected in a run is kept and shown OUTSIDE the game:
   on the main menu (and level select). Gold is never lost, also when you die. Add a simple SHOP on
   the main menu to spend it (start with: +max health, +max armor/shield, +max ammo, a second weapon
   unlock). Prices and effects in packages/shared/src/config. Save in SaveData (localStorage now,
   the same shape goes to the server later).
2. **Google account.** "Sign in with Google" on the main menu (Android APK and web). After sign-in,
   the save (gold, unlocked levels, achievements, shop upgrades) is stored on our server and loaded
   on any device; playing without an account still works (local save). Use the Phase 2 plan
   (NestJS + Prisma + PostgreSQL in apps/api) and a Capacitor Google sign-in plugin. Tell me exactly
   what I must create myself (Google Cloud OAuth client ids, SHA-1 of the APK key, server hosting) —
   never put secrets in the repo.
3. **Ammo instead of mana.** The blue energy bar becomes an AMMO counter (bullets in the HUD).
   Guns use ammo; the sword uses none. Ammo drops from monsters and chests (the energy orbs become
   ammo boxes). Rename it everywhere (HUD, configs, docs).
4. **Armor does not regenerate.** The grey shield/armor bar no longer refills by itself. It only
   comes back from pickups (armor pieces), the shop, or between levels — decide which and document it.
5. **Hand-drawn paths.** Rooms and the roads between them are designed by hand, not random: each
   level is a map our designer draws (use the free Tiled map editor, .tmj/.json files in
   apps/client/public/assets/maps/, one per level; layers for floor, walls, hazards, decoration,
   room markers, spawn doors). The random generator stays as a fallback for levels without a map.
   Write docs/MAP_EDITING.md explaining how the artist draws and adds a level.
6. **Supplies before the boss.** At the start of every boss area (before the boss/mini-boss room),
   place items: potions, ammo, armor — a small "camp" so the player prepares for the fight.
7. **Monsters come from outside.** Monsters do not appear out of nowhere in the room any more: they
   walk in from outside the room (through the doors / from dark openings at the room edges), with a
   short visible entrance, so the player sees them coming. Keep the fairness rules (no hit before
   they are fully in, never spawn next to a player).
8. **Real music files.** Let `MusicPlayer` play mp3/ogg music files from public/assets/audio/music/
   (looped, per biome/menu/boss), falling back to the code tracks when a file is missing. Update
   docs/MUSIC_GUIDE.md.

---

## العربية

اقرأ AGENTS.md و CLAUDE.md أولاً. حافظ على بنية اللعب الجماعي (المنطق في packages/shared، العشوائية
المبذورة، الوحوش تلاحق أقرب لاعب). اشتغل مهمة مهمة، اعمل commit بعد كل وحدة، حدّث GAME_DESIGN.md و
DECISIONS.md، شغّل typecheck و lint و build وفحص العدالة، وجرّب اللعبة بالمتصفح (لقطتين شاشة كحد أقصى لكل مهمة).

1. **الذهب برّا الجولات.** الذهب اللي منجمعه بالجولة بينحفظ وبيظهر برّا اللعب: بالقائمة الرئيسية (وبقائمة
   المراحل). الذهب ما بيضيع أبداً، حتى لو متت. ضيف متجر بسيط بالقائمة الرئيسية لنصرفه (بالبداية: زيادة
   الصحة، زيادة الدرع، زيادة الذخيرة القصوى، فتح سلاح تاني). الأسعار والتأثيرات بـ packages/shared/src/config.
   الحفظ بـ SaveData (localStorage هلق، ونفس الشكل بينتقل للسيرفر بعدين).
2. **حساب غوغل.** زر "تسجيل الدخول بغوغل" بالقائمة الرئيسية (APK أندرويد والويب). بعد الدخول، الحفظ (الذهب،
   المراحل المفتوحة، الإنجازات، مشتريات المتجر) بينحفظ على سيرفرنا وبينحمّل على أي جهاز؛ واللعب بدون حساب
   بيضل شغّال (حفظ محلي). استعمل خطة المرحلة 2 (NestJS + Prisma + PostgreSQL بـ apps/api) وإضافة Capacitor
   لتسجيل غوغل. قلي بالضبط شو لازم أعمل أنا (معرّفات OAuth من Google Cloud، بصمة SHA-1 لمفتاح الـ APK،
   استضافة السيرفر) — وممنوع تحط أي أسرار بالمشروع.
3. **ذخيرة بدل المانا.** الشريط الأزرق (الطاقة) بيصير عدّاد ذخيرة (رصاص بالواجهة). المسدسات بتصرف ذخيرة،
   السيف ما بيصرف. الذخيرة بتوقع من الوحوش والصناديق (كرات الطاقة بتصير علب ذخيرة). غيّر الاسم بكل مكان
   (الواجهة، الإعدادات، التوثيق).
4. **الدرع ما بيتجدد.** الشريط الرمادي (الدرع) ما عاد يتعبّى لحاله. بيرجع بس من أغراض (قطع درع)، أو المتجر،
   أو بين المراحل — قرّر وحدة ووثّقها.
5. **الطرقات مرسومة باليد.** الغرف والطرق بيناتها مصممة باليد مش عشوائية: كل مرحلة خريطة بيرسمها المصمم
   (استعمل محرر الخرائط المجاني Tiled، ملفات .tmj/.json بـ apps/client/public/assets/maps/، وحدة لكل مرحلة؛
   طبقات للأرض، الجدران، المخاطر، الزينة، علامات الغرف، أبواب دخول الوحوش). المولّد العشوائي بيضل احتياط
   للمراحل اللي ما إلها خريطة. اكتب docs/MAP_EDITING.md يشرح كيف الرسام بيرسم مرحلة وبيضيفها.
6. **أغراض قبل الزعيم.** ببداية كل منطقة زعيم (قبل غرفة الزعيم أو الزعيم الصغير) حط أغراض: جرعات، ذخيرة،
   درع — "مخيّم" صغير مشان اللاعب يتجهز للمعركة.
7. **الوحوش بتجي من برّا.** الوحوش ما عاد تطلع فجأة من العدم بالغرفة: بتمشي لجوّا من برّا الغرفة (من الأبواب
   أو من فتحات معتمة على أطراف الغرفة)، مع دخول ظاهر قصير، مشان اللاعب يشوفها جاية. حافظ على قواعد العدل
   (ما في ضربة قبل ما تدخل كلياً، وما تطلع جنب اللاعب أبداً).
8. **ملفات موسيقى حقيقية.** خلّي MusicPlayer يشغّل ملفات mp3/ogg من public/assets/audio/music/ (بتتكرر، لكل
   منطقة/القائمة/الزعيم)، ويرجع لموسيقى الكود إذا الملف مش موجود. حدّث docs/MUSIC_GUIDE.md.
