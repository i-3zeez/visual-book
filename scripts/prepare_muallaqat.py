#!/usr/bin/env python3
"""
يبني خمس معلّقات (طرفة، لبيد، عمرو بن كلثوم، عنترة، الحارث بن حلّزة) من «شرح المعلقات السبع» للزوزني
(ت 486هـ) كما في مدوّنة OpenITI (نسخة المكتبة الشاملة 11253)، مع إسقاط الشرح وإبقاء الأبيات.

ما يُغيَّر في النص: حذف علامات الصفحات (ms…، PageV…) وأرقام الحواشي الملتصقة بالكلمات، وفصل الشطرين
بسطر بدل « ... ». لا يُحذف بيت ولا يُضاف حرف. الاستثناء الوحيد موثّق في fidelityNote:
بيتا طرفة 21 و22 ساقطان من نسخة الشاملة (كُرّرت مكانهما الأبيات 23–25)، فأُخذا من نسخة ويكي مصدر.

الاستخدام:
  python3 scripts/prepare_muallaqat.py <ملف OpenITI للزوزني> <muallaqat_pre_islamic.txt من shannon-entropy> [ملف OpenITI للتبريزي]
بعده: node scripts/generate-extended-assets.mjs <slug...> && node scripts/generate-muallaqat-covers.mjs
"""
import hashlib, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AR = str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩")
OPENITI_URL = "https://github.com/OpenITI/0500AH/blob/master/data/0486IbnAhmadZuzani/0486IbnAhmadZuzani.SharhMucallaqat/0486IbnAhmadZuzani.SharhMucallaqat.Shamela0011253-ara1"
OPENITI_DIR = "https://github.com/OpenITI/0500AH/tree/master/data/0486IbnAhmadZuzani/0486IbnAhmadZuzani.SharhMucallaqat"
TODAY = "2026-12-08"

# عنوان القسم الذي تبدأ بعده أبيات كل معلّقة في ملف الزوزني، وعنوان الشاعر التالي (نهاية القسم)
SPANS = {
    "muallaqat-tarafa": ("### | معلقة طرفة بن العبد", "### | زهير بن أبي سلمى"),
    "muallaqat-labid": ("### | معلقة لبيد بن ربيعة", "### | عمرو بن كلثوم"),
    "muallaqat-amr-ibn-kulthum": ("### | معلقة عمرو ms147 بن كلثوم", "### | عنترة بن شداد"),
    "muallaqat-antara": ("### | معلقة عنترة بن شداد", "### | الحارث بن حلزة"),
    "muallaqat-harith": ("### | معلقة الحارث بن حلزة", None),
}

TABRIZI_URL = "https://github.com/OpenITI/0525AH/blob/master/data/0502IbnCaliTabriziShaybani/0502IbnCaliTabriziShaybani.SharhQasaid/0502IbnCaliTabriziShaybani.SharhQasaid.Shamela0037488-ara1"
TABRIZI_DIR = "https://github.com/OpenITI/0525AH/tree/master/data/0502IbnCaliTabriziShaybani/0502IbnCaliTabriziShaybani.SharhQasaid"
# القصائد الثلاث التي تكمل «القصائد العشر» من شرح التبريزي (ت 502هـ)
TABRIZI_SPANS = {
    "muallaqat-asha": ("### | قصيدة الأعشى ميمون بن قيس", "### | قصيدة النابغة الذبياني"),
    "muallaqat-nabigha": ("### | قصيدة النابغة الذبياني", "### | قصيدة عبيد بن الأبرص الأسدي"),
    "muallaqat-abid": ("### | قصيدة عبيد بن الأبرص الأسدي", None),
}

def extract_tabrizi(src, start, end):
    """في شرح التبريزي تأتي أبيات القصيدة بين قوسين في أول السطر؛ ما سواها شواهد وروايات أخرى."""
    lines = src.split("\n")
    i0 = lines.index(start)
    i1 = lines.index(end) if end else len(lines)
    out = []
    for l in lines[i0 + 1:i1]:
        if not (l.startswith("# ") and " ... " in l):
            continue
        t = re.sub(r"\s*\bms\d+\b\s*", " ", l[2:])
        t = re.sub(r"\s*PageV\d+P\d+\s*", " ", t).strip()
        if t.startswith("(") and t.endswith(")"):
            out.append(clean(t[1:-1]))
    return out

def clean(v):
    v = re.sub(r"\s*\bms\d+\b\s*", " ", v)
    v = re.sub(r"\s*PageV\d+P\d+\s*", " ", v)
    v = re.sub(r"(?<=[؀-ۿ])\d+", "", v)  # رقم حاشية ملتصق بالكلمة: رحالة2 → رحالة
    v = v.replace("‏", "")
    v = re.sub(r"[ \t]+", " ", v).strip()
    a, b = [s.strip() for s in v.split(" ... ", 1)]
    return f"{a}\n{b}"

def extract(src, start, end):
    lines = src.split("\n")
    i0 = lines.index(start)
    i1 = lines.index(end) if end else len(lines)
    verses, seen, waiting = [], set(), False
    for l in lines[i0 + 1:i1]:
        if re.match(r"### \| \d+\s*-", l):
            waiting = True
            continue
        if waiting and l.startswith("# ") and " ... " in l:
            v = clean(l[2:])
            waiting = False
            if v in seen:  # تكرار في نسخة الشاملة (طرفة 23–25)
                continue
            seen.add(v)
            verses.append(v)
    return verses

# ——— بيانات كل معلّقة ———
COMMON_NEG = "cartoon, anime, childish, gore, blood, nudity, wine bottles, text, letters, watermark, modern objects, mosques, photorealistic 3D render"

POEMS = {
 "muallaqat-tarafa": dict(
  title="معلّقة طرفة بن العبد", author="طرفة بن العبد البكري", authorDates="ت. نحو 564م", year=560,
  death=564, deathNote="نحو 564م، قُتل شاباً في البحرين بأمر عمرو بن هند (تقريبي)",
  era="العصر الجاهلي، البحرين وشرق الجزيرة", accent="#7a5a8c", meter="البحر الطويل",
  description="معلّقة الشاب الذي مات في السادسة والعشرين: يقف على أطلال خولة، ويصف ناقته في أطول وصف للناقة في الشعر العربي، ثم يتأمّل الموت والقبور، ويعاتب ابن عمّه، ويختم بأشهر بيت في الحكمة: «ستبدي لك الأيام ما كنت جاهلاً».",
  tags=["شعر جاهلي", "المعلّقات", "الحكمة", "البحر الطويل"], moods=["contemplation"],
  style="لوحات بأسلوب المخطوطات العربية بمعالجة زيتية: صحراء البحرين وساحل الخليج، ألوان البنفسجي الغروبي والرمل والذهب. مشاهد الموت والقبور رمزية هادئة.",
  prefix="Arabic manuscript painting reinterpreted as an oil painting, pre-Islamic eastern Arabia near the Gulf coast, violet dusk, sand and gold palette, gold-leaf accents, thin geometric border, contemplative tone, no text, 3:2 landscape",
  poet=("tarafa", "طرفة بن العبد", "Young Bedouin poet about twenty-five, short black beard, intense eyes, dark red cloak over white tunic, black head-wrap"),
  pages=[
   (1, "الأطلال وحدوج المالكية", "ruins", "حنين", ["nostalgia"], "يقف الشاعر وصحبه على أطلال خولة في برقة ثهمد، تلوح كبقايا الوشم في ظاهر اليد، وصحبه يقولون: لا تهلك أسى وتجلّد. ثم يتذكّر هوادج الحيّ غدوة الرحيل كأنها سفن عظيمة تشقّ حباب الماء.", "Faded traces of an abandoned camp on a gravel plain like old tattoo marks, a young poet weeping beside his halted companions on camels; in the distance a caravan of howdahs drifting like great ships on a mirage sea"),
   (6, "الغزال الأحوى", "garden", "رقّة، جمال", ["nostalgia"], "صورة المحبوبة: ظبي أحوى يتناول أطراف البرير، وابتسامة كأقحوان في رمل ندي، ووجه كأن الشمس ألقت عليه رداءها.", "A graceful gazelle among arak trees in a sunlit meadow, daisies blooming in damp sand, golden sunlight falling like a mantle; delicate and luminous"),
   (11, "الناقة الماضية", "desert", "عزم، حركة", [], "يمضي الشاعر بهمّه على ناقة سريعة أمون كألواح التابوت، تباري كرام الإبل، كأن جناحي نسر يكتنفان ذنبها.", "A powerful slender she-camel racing across the open desert at dawn, her tail spread like the wings of a great vulture, the rider wrapped in a red cloak"),
   (26, "عين الناقة وقلبها", "day", "دقّة، تأمّل", [], "يصف رأس الناقة كالسندان وعينيها كمرآتين في كهفين، وأذنيها الصادقتين في السُّرى، وقلبها الشديد؛ إن شاء راكبها أسرعت وإن شاء أبطأت.", "Close study of a noble camel's head in profile, eyes like two polished mirrors set in rock hollows, alert pointed ears, bright midday light, illuminated-manuscript detail"),
   (40, "من فتى؟", "night", "فخر، سمر", [], "إذا قال القوم: من فتى؟ ظنّ الشاعر أنه المعنيّ. يحضر حلقة القوم ومجالسهم، وندامى بيض كالنجوم ومغنّية ترجّع صوتها.", "A circle of young men around a campfire under starry sky, one standing to answer a call, a veiled singer seated apart with a frame drum, warm firelight"),
   (52, "اللائم والموت", "dusk", "تمرّد، تأمّل", ["contemplation"], "يحاجّ الشاعر لائمه: إن كنت لا تستطيع دفع منيّتي فدعني أبادرها بما ملكت يدي. ويعدّ ثلاثاً هنّ عيشة الفتى، ومنها نجدة المستغيث.", "A young man facing an older reproaching figure at dusk on a high dune, the long shadows stretching, a horse waiting, the sky burning violet and orange"),
   (63, "قبر البخيل وقبر الغويّ", "cemetery", "تأمّل، فناء", ["contemplation", "sorrow"], "يرى قبر البخيل كقبر المفسد سواء، جثوتين من تراب عليهما صفائح، ويرى العيش كنزاً ينقص كل ليلة، والموت لا يخطئ الفتى كالطِّوَل المرخى.", "Two identical low mounds of earth topped with flat stones in a silent desert graveyard under a pale moon, a slowly unwinding rope tether in the foreground; solemn, symbolic"),
   (68, "ظلم ذوي القربى", "desert", "عتاب، مرارة", ["sorrow"], "يعاتب ابن عمّه مالكاً: يلومه ولا يدري علام، وظلم ذوي القربى أشدّ مضاضة على المرء من وقع الحسام المهنّد.", "A lone young poet walking away from a tent where a cousin stands turned aside, an Indian sword lying in the sand between them, harsh afternoon light"),
   (82, "السيف والكرم", "night", "فخر، كرم", [], "هو الرجل الضَّرب، رفيقه سيف لا ينثني، ويعقر الناقة الكريمة لضيوفه في ليلة باردة، فيظلّ الإماء يشوين لحمها.", "A gleaming sword held aloft beside a tent at night, cooking fires and guests gathering in winter cold, generous hospitality, warm amber glow"),
   (93, "الوصية: ستبدي لك الأيام", "cosmos", "حكمة، وداع", ["contemplation"], "يوصي ابنة أخيه أن تنعاه بما هو أهله، ويختم بالحكمة الخالدة: ستبدي لك الأيام ما كنت جاهلاً، ويأتيك بالأخبار من لم تزوّد.", "Night sky full of stars over a lone desert path, a traveler arriving with news from afar, an illuminated border of gold; serene and timeless"),
  ]),
 "muallaqat-labid": dict(
  title="معلّقة لبيد بن ربيعة", author="لبيد بن ربيعة العامري", authorDates="ت. 41هـ / 661م", year=600,
  death=661, deathNote="41هـ / 661م في الكوفة، أدرك الإسلام وأسلم",
  era="العصر الجاهلي، نجد", accent="#5f7f8f", meter="البحر الكامل",
  description="معلّقة الصحراء الحيّة: ديار عفت ومطر الربيع يغسلها، ثم الناقة تُشبَّه بحمار وحشي وأتانه وببقرة وحشية فقدت ولدها وباتت ليلة المطر، ثم الفخر بالقوم والكرم في الشتاء. قالها شاعر عاش حتى أدرك الإسلام وأسلم.",
  tags=["شعر جاهلي", "المعلّقات", "وصف الطبيعة", "البحر الكامل"], moods=["serenity"],
  style="لوحات بأسلوب المخطوطات بمعالجة مائية: نجد في الربيع، أخضر الكلأ وأزرق المطر ورمادي الغيم مع ذهب خفيف. الحيوانات مرسومة بحنان، بلا دم.",
  prefix="Arabic manuscript painting with soft watercolor treatment, Najd desert in spring rains, sage green, rain blue and cloud grey with light gold accents, gentle wildlife, thin geometric border, no text, 3:2 landscape",
  poet=("labid", "لبيد بن ربيعة", "Dignified Bedouin poet in his forties, full dark beard, grey-blue cloak, white head-wrap, calm wise eyes"),
  pages=[
   (1, "عفت الديار", "ruins", "حنين، مطر", ["nostalgia"], "ديار منى قد عفت، وغسلتها أمطار الربيع حتى عادت كأنها كتاب تجدّد السيول متونه، والظباء والنعام ترعى حيث كان الحيّ.", "Rain-washed ruins of an old encampment in a green spring valley, gazelles and ostriches grazing among faint traces, low grey clouds and silver rain"),
   (10, "الظعائن", "desert", "رحيل، شوق", ["nostalgia"], "يقف يسأل الديار الصمّ الخوالد، ثم تشوقه ظعائن الحيّ حين تحمّلوا في هوادج مجلّلة، تلوح في السراب كأنها نخيل وادي بيشة.", "A caravan of curtained howdahs swaying into a shimmering mirage that turns them into distant palm groves, a lone figure questioning silent ruins"),
   (16, "نوار والناقة", "desert", "فراق، عزم", [], "يتذكّر نوار وقد نأت إلى ديار بعيدة، ثم يعزم: اقطع وصل من تقطّع، وامضِ على ناقة أنحلتها الأسفار.", "A thin travel-worn she-camel crossing rocky highlands, the rider looking back once toward distant mountains, wind and dust"),
   (25, "الحمار الوحشي وأتانه", "river", "حركة، ربيع", [], "يشبّه ناقته بأتان وحشية يسوقها فحلها بين الإكام، حتى يردا عيناً تحفّها القصب والأشجار.", "A wild ass stallion herding his mate across hills toward a spring hidden among tall reeds and shade trees, spring light, lively movement"),
   (36, "ليلة البقرة الوحشية", "storm", "وحدة، أسى", ["solitude", "sorrow"], "بقرة وحشية فقدت صغيرها، تبيت ليلة المطر تحت شجرة، والمطر ينهمر على ظهرها، وهي تضيء في وجه الظلام كلؤلؤة البحّار.", "A white wild oryx sheltering alone beneath a tree in a night rainstorm, glowing softly like a pearl in the darkness, rain streaming down"),
   (46, "الصبح والكلاب", "dawn", "خوف، نجاة", [], "مع انحسار الظلام تتوجّس صوت الصيّادين، وتنقضّ الكلاب فتكرّ عليها البقرة بقرنيها كالرماح دفاعاً عن نفسها.", "At pale dawn an oryx turning to face hunting dogs with her long spear-like horns, mist over the sand, tense and dramatic but without blood"),
   (54, "ليالي السمر", "night", "سمر، فخر", [], "يقول لنوار: ألم تعلمي أني وصّال لحبال الودّ جذّامها؟ كم من ليلة طلقة سهرتها، وغداة ريح باردة دفعت بردها.", "A lively night gathering in a tent with lamps and music, a cold windy dawn outside where the north wind holds the reins; contrasts of warmth and cold"),
   (63, "حماية الحيّ", "mountain", "شجاعة", [], "يحمي الحيّ على فرس سريعة، يعلو مرقباً على جبل مغبرّ حتى يلقي الليل يده، ثم ينزل وفرسه كجذع نخلة سامقة.", "A rider on a tall mare watching from a dusty mountain lookout as night falls, then descending, the horse tall as a palm trunk"),
   (70, "المجالس والكرم في الشتاء", "court", "كرم", [], "في مجلس كثير الغرباء يحسم الخصومة بالحق، وفي الشتاء القارس ينحر الجزور ويطعم الضيف والجار والأرامل والأيتام.", "A great tent assembly of strangers in debate, and outside in winter wind a feast shared with guests, widows and orphans, generous warm firelight"),
   (78, "بيت رفيع سمكه", "day", "فخر، رضا", ["hope"], "مفاخر قومه: مقسِّم يعطي العشيرة حقّها، ومعشر سنّت لهم آباؤهم، فاقنع بما قسم المليك، فقد بنى لنا بيتاً رفيعاً سمكه.", "A tall noble tent standing on high ground in bright daylight, a tribe gathered peacefully, children and elders, a sense of contentment"),
  ]),
 "muallaqat-amr-ibn-kulthum": dict(
  title="معلّقة عمرو بن كلثوم", author="عمرو بن كلثوم التغلبي", authorDates="ت. نحو 584م", year=570,
  death=584, deathNote="نحو 584م (تقريبي)",
  era="العصر الجاهلي، الجزيرة الفراتية", accent="#9a3b2e", meter="البحر الوافر",
  description="معلّقة الفخر والإباء: سيّد تغلب يخاطب الملك عمرو بن هند بعد أن قتله انتقاماً لأمّه، ويعدّد أمجاد قومه في الحرب والجوار والحِلم. قصيدة حفظها التغلبيون صغاراً وكباراً حتى قيل: ألهى بني تغلب عن كل مكرمة قصيدة قالها عمرو بن كلثوم.",
  tags=["شعر جاهلي", "المعلّقات", "الفخر", "البحر الوافر"], moods=["hope"],
  style="لوحات ملحمية بأسلوب المخطوطات بمعالجة زيتية: أحمر قانٍ وذهب ونحاس، رايات وخيل ودروع. الحرب رمزية بلا دم، والمجالس بلا خمر ظاهرة.",
  prefix="Epic Arabic manuscript painting reinterpreted as an oil painting, pre-Islamic Euphrates region, crimson, copper and gold palette, banners, horses and mail armor, gold-leaf accents, no text, 3:2 landscape",
  poet=("amr", "عمرو بن كلثوم", "Proud tribal chief in his thirties, black beard, crimson cloak over mail armor, gold-hilted sword, commanding gaze"),
  pages=[
   (1, "صبوح الفجر", "dawn", "صحو، بداية", [], "يفتتح الشاعر بمجلس صبوح على عادة الجاهليين، ثم يذكّر بأن المنايا ستدركنا مقدّرة لنا ومقدّرين لها.", "Dawn in a desert camp, copper cups on a woven rug catching first light, men rising from sleep, the sky turning rose and gold"),
   (9, "قفي قبل التفرق", "desert", "وداع، وجد", ["nostalgia"], "يستوقف الظعينة قبل الفراق، ويصف وجده بها كوجد الناقة الثكلى والعجوز التي لم يبقَ لها من بنيها أحد، حتى بدت جبال اليمامة شامخة أمامه.", "A howdah caravan departing at noon, a man raising his hand to stop it, a grieving she-camel in the foreground, the mountains of Yamama rising tall and blue in the distance"),
   (23, "أبا هند فلا تعجل علينا", "palace", "تحدٍّ", [], "يخاطب الملك عمرو بن هند: أنظرنا نخبرك اليقين، بأنّا نورد الرايات بيضاً ونصدرهن حمراً قد روينا.", "A Lakhmid royal court tent in Hira, a defiant chief standing before a seated king, white banners held high outside; tense, dignified"),
   (34, "الطعان", "storm", "قوة", [], "يطاعن قومه بسمر القنا اللدن وبيض السيوف، كأن جماجم الأبطال أحمال على رؤوس الرماح، في حروب ورثوها جيلاً بعد جيل.", "Symbolic storm of lances and raised swords against a red sky, a line of horsemen charging through dust, no gore, epic composition"),
   (45, "حمى الحيّ", "mountain", "منعة", [], "إذا عجز حيّ عن حماية نفسه نصبوا كالهضبة ذات الحدّ، بشبّان يرون القتل مجداً وشيب في الحروب مجرّبين.", "A fortified hilltop camp like a sharp ridge, young warriors and grey-bearded veterans standing guard together at sunset"),
   (52, "ألا لا يجهلن أحد علينا", "palace", "إباء", [], "البيت الأشهر في الإباء: ألا لا يجهلن أحد علينا. ثم يسأل الملك: بأيّ مشيئة تطيع بنا الوشاة؟ إن قناتنا أعيت من قبلك أن تلين.", "A tall unbending spear planted before a royal tent, its shaft refusing to bend in the craftsman's clamp, the king's guards watching; symbolic"),
   (61, "ميراث المجد", "night", "فخر بالآباء", [], "ورثوا مجد علقمة بن سيف ومهلهل وكليب، ونحن غداة أوقدت في خزازى رفدنا فوق رفد الرافدينا.", "A great beacon fire blazing on Mount Khazaza at night, warriors gathered below, ancestral banners, sparks rising into the stars"),
   (73, "الدروع والخيل", "day", "استعداد", [], "عليهم البيض واليلب اليماني والدروع السابغة كأنها غدران، وتحملهم يوم الروع خيل جُرد ورثوها عن آباء صدق.", "Polished helmets and long mail shirts gleaming like pools of water, sleek racing horses lined up in bright daylight"),
   (84, "الظعائن خلف الصفوف", "desert", "حمية", [], "وراءهم نساؤهم الحسان يأخذن على أزواجهن عهداً أن يثبتوا، ويقلن: لستم بعولتنا إذا لم تمنعونا.", "Veiled women in curtained howdahs behind a line of mounted warriors, guiding horses, a solemn pledge before battle; dignified, no faces shown"),
   (92, "ملأنا البر", "sea", "فخر، اتساع", ["hope"], "يختم بالفخر: نشرب الماء صفواً ويشرب غيرنا كدراً، وإذا الملك سام الناس خسفاً أبينا، ملأنا البرّ حتى ضاق عنّا، وظهر البحر نملؤه سفيناً.", "Vast desert filled with tents and herds stretching to the horizon meeting a sea crowded with sailing ships, golden light, epic scale"),
  ]),
 "muallaqat-antara": dict(
  title="معلّقة عنترة بن شدّاد", author="عنترة بن شدّاد العبسي", authorDates="ت. نحو 608م", year=600,
  death=608, deathNote="نحو 608م (تقريبي)",
  era="العصر الجاهلي، نجد", accent="#3f6a5a", meter="البحر الكامل",
  description="معلّقة الفارس العاشق: يسأل دار عبلة بالجواء أن تتكلّم، ويصف ثغرها كروضة أنُف، ويفخر بأنه يغشى الوغى ويعفّ عند المغنم، ثم يرسم يوم الحرب وفرسه الأدهم يشكو إليه بعبرة وتحمحم.",
  tags=["شعر جاهلي", "المعلّقات", "الفروسية", "الغزل العفيف", "البحر الكامل"], moods=["nostalgia", "hope"],
  style="لوحات فروسية بأسلوب المخطوطات بمعالجة زيتية: أخضر الروضة وأسود الفرس الأدهم وذهب الغروب. عنترة أسمر البشرة دائماً، والمعارك رمزية بلا دم.",
  prefix="Chivalric Arabic manuscript painting reinterpreted as an oil painting, pre-Islamic Najd, meadow green, raven black and sunset gold palette, a dark-skinned knight on a black horse, gold-leaf accents, no text, 3:2 landscape",
  poet=("antara", "عنترة بن شدّاد", "Tall dark-skinned Arab knight in his thirties, short black beard, dark green cloak over mail, long spear, riding a black stallion"),
  pages=[
   (1, "يا دار عبلة", "ruins", "حنين", ["nostalgia"], "هل ترك الشعراء من متردَّم؟ يقف عنترة بناقته على دار عبلة بالجواء ويسألها أن تتكلّم، ويحيّي الطلل الذي أقفر بعد أم الهيثم.", "A dark-skinned knight halting his she-camel before silent ruins in a wide valley at morning, addressing the empty dwelling as if it could answer"),
   (7, "علقتها عرضاً", "desert", "حب، رحيل", ["nostalgia"], "أحبّها عرضاً وهو يقاتل قومها، ثم راعه رحيل أهلها: اثنتان وأربعون حلوبة سوداً كخوافي الغراب.", "A departing camp at dawn, forty-two dark she-camels like raven feathers being led away, the knight watching from his horse on a ridge"),
   (13, "الروضة الأنف", "garden", "جمال، صفاء", ["serenity"], "يصف ثغرها وطيب ريحها كروضة لم تُرعَ، جادت عليها السحائب، والذباب يغرّد فيها كالشارب المترنّم، وهو يبيت على ظهر فرسه.", "An untouched meadow after rain, glistening wildflowers, a gentle cloud overhead, bees humming over blossoms, a knight resting on his saddle at the meadow's edge"),
   (22, "الناقة والظليم", "desert", "سُرى", [], "هل تبلغه دارها ناقة شدنية؟ يشبّهها بظليم تأوي إليه صغار النعام، ويصف عرقها ينبع كالكحيل من خلف أذنها.", "A strong camel striding at dusk followed by a male ostrich and its young, long shadows across the dunes, determined motion"),
   (34, "أثني عليّ بما علمت", "night", "خُلق، كرم", [], "يقول لعبلة: أثني عليّ بما علمت، فإني سمح المخالطة ما لم أُظلم. وإذا صحا فلا يقصّر عن ندى، وكما علمتِ شمائلي وتكرّمي.", "A knight speaking calmly in a lamp-lit tent to a veiled woman behind a curtain, his spear leaning by the entrance, warm golden light"),
   (41, "هلّا سألت الخيل", "storm", "فروسية", [], "هلّا سألت الخيل يا ابنة مالك؟ يخبرك من شهد الوقيعة أنه يغشى الوغى ويعفّ عند المغنم.", "A black stallion and its dark-skinned rider charging through a symbolic storm of dust and spears, then turning away from piled spoils; noble restraint"),
   (51, "الخصم الكريم والشاة", "field", "مروءة، غزل عفيف", [], "يصف خصماً كريماً جواداً نازله وقتله، ثم ينتقل إلى شاة القنص التي حرمت عليه: بعث جاريته تتحسّس أخبارها فقالت: رأيت من الأعادي غِرّة.", "A grassy plain at golden hour, a slender gazelle looking back over her shoulder, a young servant girl watching from behind a bush; delicate and wistful"),
   (61, "يدعون عنتر", "dusk", "ملحمة", [], "حفظ وصاة عمّه في حومة الحرب، والقوم يدعون: عنتر! والرماح كأنها حبال بئر في صدر الأدهم، حتى ازورّ الفرس وشكا إليه بعبرة وتحمحم.", "A black stallion in the thick of a symbolic battle at sunset, lances like well ropes around him, his rider leaning to comfort him; the horse's eye wet with a tear"),
   (71, "الخيل العوابس", "desert", "ختام، ثقة", [], "والخيل تقتحم الخبار عوابساً، وركابه ذلل حيث شاء، وقد خشي أن يموت ولم تدر الحرب دائرتها على ابني ضمضم.", "Stern-faced horses crossing rough ground in a dust cloud, the knight riding at their head toward the horizon, red-gold sky"),
  ]),
 "muallaqat-harith": dict(
  title="معلّقة الحارث بن حلّزة", author="الحارث بن حلّزة اليشكري", authorDates="ت. نحو 570م", year=570,
  death=570, deathNote="نحو 570م (تقريبي)",
  era="العصر الجاهلي، الحيرة", accent="#a07a3a", meter="البحر الخفيف",
  description="خطبة المحامي الشاعر: ارتجلها شيخ من بكر أمام الملك عمرو بن هند ردّاً على خصومهم من تغلب، يفنّد التهم ويعدّد مآثر قومه ويذكّر بحلف ذي المجاز. قيل إنه أنشدها متوكّئاً على قوسه حتى انتظمت في كفّه شظاياها.",
  tags=["شعر جاهلي", "المعلّقات", "الحجاج", "البحر الخفيف"], moods=["contemplation"],
  style="لوحات بأسلوب المخطوطات بمعالجة زيتية: مجالس الحيرة، ستائر حمراء وذهب وأزرق ليلي، نار هند في البعيد. الحرب رمزية بلا دم.",
  prefix="Arabic manuscript painting reinterpreted as an oil painting, Lakhmid court of Hira, crimson curtains, night blue and gold palette, distant fires, gold-leaf accents, no text, 3:2 landscape",
  poet=("harith", "الحارث بن حلّزة", "Old Bedouin orator, long white beard, leaning on a bow, brown cloak over white tunic, white head-wrap"),
  pages=[
   (1, "آذنتنا ببينها أسماء", "night", "فراق، حنين", ["nostalgia"], "آذنتنا أسماء بالفراق، ولم يبقَ من عهدها إلا منازل خالية، ونار هند تتّقد في البعيد بين العقيق وشخصين فيراها الشاعر من بعيد.", "A distant fire glowing on a dark horizon between hills, an old man watching it from empty campsites under a deep blue night"),
   (9, "الناقة كالنعامة", "desert", "عزم", [], "يستعين على الهمّ بناقة سريعة كأنها نعامة أم رئال، تتلهّى بها الهواجر.", "A swift she-camel racing through midday heat like an ostrich mother running with her chicks, heat shimmer, bright sand"),
   (15, "أنباء الأراقم", "court", "خصومة", [], "أتته أنباء إخواننا الأراقم من تغلب، يخلطون البريء بذي الذنب، وقد أجمعوا أمرهم عشاءً وتعالت أصواتهم.", "A crowded tent assembly at night, men shouting and gesturing in accusation, lamp light flickering on crimson hangings"),
   (24, "مكفهرّ على الحوادث", "mountain", "ثبات", [], "قومه كالجبل المكفهرّ على الحوادث لا تنال منه الدهور، ثم يتوجّه إلى الملك المقسط: أيّما خطّة أردتم فأدّوها إلينا.", "A massive dark mountain standing firm against storm clouds, a small group of tribesmen at its foot, symbolic steadfastness"),
   (34, "أيام بكر", "desert", "فخر", [], "هل علمتم أيام ينتهب الناس غواراً؟ حين رفعوا الجمال من سعف البحرين ومالوا على تميم.", "A long column of camels moving out from the palm groves of Bahrain across the desert, dust rising, banners of Bakr"),
   (47, "آية الشقيقة", "storm", "ملحمة", [], "يسأل المبلّغ: من لنا عنده من الخير آيات؟ يوم الشقيقة حين جاءت معدّ بكبش كتيبة فرددناهم بطعن.", "Symbolic clash at sunrise at a sandy plain, mounted warriors pushing back a massed column, dust like a storm, no gore"),
   (58, "فككنا غلّ امرئ القيس", "palace", "وفاء", [], "فكّوا غلّ امرئ القيس بعد طول حبسه، وأقادوا ربّ غسّان، وولدوا عمرو بن أمّ أناس.", "A royal prisoner's chains being struck off in a palace courtyard, guards stepping aside, golden light through arches"),
   (65, "حلف ذي المجاز", "court", "حكمة، صلح", ["contemplation"], "يدعو تغلب إلى ترك الطيخ والتعاشي، ويذكّرهم بحلف ذي المجاز وما قُدِّم فيه من العهود، ثم يفنّد التهم واحدة واحدة أمام الملك.", "An old orator leaning on his bow before a king in a grand tent, rival tribesmen listening, scrolls of old treaties symbolized by knotted cords; dignified"),
  ]),
 "muallaqat-asha": dict(
  title="معلّقة الأعشى", author="الأعشى ميمون بن قيس", authorDates="ت. نحو 629م / 7هـ", year=610,
  death=629, deathNote="نحو 7هـ / 629م في اليمامة (تقريبي)",
  era="العصر الجاهلي، اليمامة", accent="#b0603a", meter="البحر البسيط",
  description="«ودّع هريرة إن الركب مرتحل»: قصيدة صنّاجة العرب، يودّع فيها هريرة ويصف مشيتها كمرّ السحابة، ثم يرسم سلسلة الهوى الشهيرة «علقتها عرضاً وعلقت رجلاً غيري»، ويصف البرق والسيل، ويختم بالفخر وتحذير يزيد بن مسهر: كناطح صخرة يوماً ليفلقها.",
  tags=["شعر جاهلي", "المعلّقات", "القصائد العشر", "البحر البسيط"], moods=["nostalgia"],
  style="لوحات بأسلوب المخطوطات بمعالجة زيتية دافئة: اليمامة وسحبها، برتقالي الغروب ورمادي المطر وذهب. مجالس اللهو تُرسم موسيقى وسمراً بلا خمر.",
  prefix="Arabic manuscript painting reinterpreted as a warm oil painting, pre-Islamic Yamama, sunset orange, rain-cloud grey and gold palette, gold-leaf accents, thin geometric border, no text, 3:2 landscape",
  poet=("asha", "الأعشى", "Middle-aged Bedouin poet with weak squinting eyes, greying beard, rust-orange cloak, carrying a small frame drum, white head-wrap"),
  pages=[
   (1, "ودّع هريرة", "desert", "وداع، رقّة", ["nostalgia"], "ودّع هريرة إن الركب مرتحل، وهل تطيق وداعاً أيها الرجل؟ يصف مشيتها من بيت جارتها كمرّ السحابة لا ريث ولا عجل، ووسوسة حليها، وطيب أردانها.", "A caravan preparing to leave at dawn, a veiled woman walking slowly between tents like a drifting cloud, the poet watching from his camel"),
   (12, "الروضة وسلسلة الهوى", "garden", "جمال، حيرة", ["nostalgia"], "ما روضة من رياض الحزن معشبة يضاحك الشمس منها كوكب شرق بأطيب منها نشراً. ثم سلسلة الهوى: علقها وعلقت غيره، وعلقه غيرها، فكلّنا مغرم يهذي بصاحبه.", "A lush green meadow on high ground after rain, a single bright flower facing the sun, a chain of figures each looking toward another who looks away; symbolic"),
   (20, "صدود هريرة", "dusk", "أسى، شيب", ["sorrow"], "صدّت هريرة عنه لما رأته أعشى أضرّ به ريب المنون، وقالت: ويلي عليك وويلي منك يا رجل. فيذكّرها بشبابه وأيامه.", "An aging poet with weak eyes standing outside a tent at dusk, a woman turning away behind the curtain, long shadows and fading light"),
   (26, "أيام الفتية", "night", "لهو، شباب", [], "يتذكّر أيام شبابه مع فتية كسيوف الهند، يتنازعون الريحان في مجالس السمر، والصنج تجيبه القينة، وفي التجارب طول اللهو والغزل.", "A night gathering of young men lounging on cushions with sprigs of basil, a musician with a harp-like instrument, lamps glowing; no wine shown"),
   (34, "البلدة الموحشة", "night", "رهبة", ["solitude"], "وبلدة مثل ظهر الترس موحشة، للجن بالليل في حافاتها زجل، جاوزها على ناقة صلبة سريعة.", "A flat round empty desert under moonlight like the back of a shield, eerie sounds suggested by swirling sand, a lone rider crossing it"),
   (37, "العارض والسيل", "storm", "مطر، دهشة", [], "بات يرقب عارضاً كأن البرق في حافاته شعل، يقول للصحب: شيموا! فيسقي الأودية واحداً بعد واحد حتى يحمل الماء روض القطا.", "A massive rain cloud at night lit by lightning like torches along its edges, valleys filling with streams one after another, watchers on a hill"),
   (45, "كناطح صخرة", "mountain", "تحذير", [], "يبلغ يزيد بني شيبان: ألست منتهياً عن نحت أثلتنا؟ كناطح صخرة يوماً ليفلقها فلم يضرها وأوهى قرنه الوعل.", "A mountain ibex ramming a huge boulder on a rocky slope, the rock unmoved and the ibex's horn cracked; symbolic, strong composition"),
   (53, "نحن الفوارس", "dusk", "فخر", [], "سائل بني أسد عنّا، إنا نقاتلهم حتى نقتلهم، نحن الفوارس يوم الحنو ضاحية، قالوا الطراد فقلنا تلك عادتنا.", "Horsemen of Bakr gathered on a sandy plain at sunset with long lances, banners in the wind, calm confidence before battle"),
  ]),
 "muallaqat-nabigha": dict(
  title="معلّقة النابغة الذبياني", author="النابغة الذبياني", authorDates="ت. نحو 604م", year=600,
  death=604, deathNote="نحو 604م (تقريبي)",
  era="العصر الجاهلي، الحيرة ونجد", accent="#4a5f8a", meter="البحر البسيط",
  description="«يا دار ميّة بالعلياء فالسند»: قصيدة الاعتذار الأشهر، قالها النابغة للنعمان بن المنذر بعد أن وشي به، يقف فيها على الأطلال، ويصف ثوراً وحشياً في ليلة برد، ثم يمدح الملك ويبرأ مما قيل فيه، ويختم بصورة الفرات الفائض أقلّ جوداً من عطائه.",
  tags=["شعر جاهلي", "المعلّقات", "القصائد العشر", "الاعتذار", "البحر البسيط"], moods=["contemplation"],
  style="لوحات بأسلوب المخطوطات بمعالجة زيتية: أزرق ليلي وفضة البرد وذهب بلاط الحيرة. الحيوانات مرسومة بحنان والصيد بلا دم.",
  prefix="Arabic manuscript painting reinterpreted as an oil painting, pre-Islamic Najd and the Lakhmid court of Hira, night blue, hail silver and court gold palette, gold-leaf accents, thin geometric border, no text, 3:2 landscape",
  poet=("nabigha", "النابغة الذبياني", "Distinguished poet in his fifties, trimmed grey beard, deep blue cloak with silver border, white turban, refined bearing"),
  pages=[
   (1, "يا دار ميّة", "ruins", "حنين", ["nostalgia"], "يقف أصيلاً على دار ميّة بالعلياء يسائلها فعيّت جواباً، لا شيء إلا الأواري والنؤي، وقد أخنى عليها الذي أخنى على لُبَد.", "Deserted campsite at late afternoon on high ground, faint tent-pole holes and a ring-shaped ditch, an old eagle perched on a rock, a poet asking the silence"),
   (7, "الثور الوحشي وليلة البرد", "storm", "صمود", ["solitude"], "يشبّه ناقته بثور وحشي موشّى الأكارع، باتت عليه سارية من الجوزاء تزجي البرد، ثم أصبح فراعته الكلاب فكرّ عليها بقرنه.", "A white wild bull with striped legs sheltering through a hail-filled night under the Orion stars, then at dawn turning to face hunting dogs; no blood"),
   (20, "النعمان وسليمان", "palace", "مدح، هيبة", [], "تبلغه ناقته النعمان، فلا يرى في الناس من يشبهه إلا سليمان إذ قال له الإله: قم في البرية فاحددها عن الفند.", "The grand Lakhmid palace of Hira at morning, a king on a carpeted throne receiving a traveler, columns and gilded arches"),
   (27, "فتاة الحيّ والحمام", "river", "فطنة", [], "واحكم كحكم فتاة الحيّ إذ نظرت إلى حمام سراع وارد الثمد، فقالت: ليتما هذا الحمام لنا ونصفه، فحسبوه فألفوه تسعاً وتسعين.", "A sharp-eyed young woman on a rise watching a flock of pigeons flying fast toward a small pool between two cliffs; elegant and clever"),
   (32, "عطايا الملك", "day", "كرم", [], "الواهب المائة الأبكار، والجواري الساحبات ذيول المروط، والخيل تمزع في أعنّتها كالطير تنجو من الشؤبوب.", "A royal procession of gifts in bright daylight: a hundred young camels, swift horses running like birds fleeing a rain squall"),
   (37, "القسم والبراءة", "court", "اعتذار، صدق", [], "يقسم أنه ما أتى بشيء يكرهه الملك، ويبرأ من قول قُذف به طارت نوافذه حرّاً على كبده، ويسأله ألّا يقذفه بركن لا كفاء له.", "A poet bowing his head in earnest apology before a king in a lamp-lit hall, courtiers whispering behind columns"),
   (44, "فما الفرات", "river", "جود، فيض", ["hope"], "فما الفرات إذا جاشت غواربه ترمي أواذيه العبرين بالزبد، يظلّ الملّاح منه معتصماً، يوماً بأجود منه سيب نافلة.", "The Euphrates in full flood, foaming waves crashing on both banks, a small boat with a sailor clinging to the mast; powerful and majestic"),
   (48, "هذا الثناء", "night", "رجاء", [], "أنبئت أن أبا قابوس أوعدني، ولا قرار على زأر من الأسد. هذا الثناء فإن تسمع لقائله، وإلا تكن نفعت فإن صاحبها قد تاه في البلد.", "A lion's silhouette on a distant ridge under the moon, a lone traveler kneeling to present a scroll of verse; tense hope"),
  ]),
 "muallaqat-abid": dict(
  title="معلّقة عبيد بن الأبرص", author="عبيد بن الأبرص الأسدي", authorDates="ت. نحو 554م", year=550,
  death=554, deathNote="نحو 554م، قتله المنذر بن ماء السماء في يوم بؤسه (تقريبي)",
  era="العصر الجاهلي، نجد", accent="#6a6a4a", meter="مخلّع البسيط",
  description="«أقفر من أهله ملحوب»: من أقدم الشعر العربي، يبكي فيها عبيد دياراً تبدّلت وحوشاً، ثم يتأمّل الدهر: كل ذي غيبة يؤوب وغائب الموت لا يؤوب، ومن يسأل الناس يحرموه وسائل الله لا يخيب، ويختم بلوحة العُقاب تنقضّ على الثعلب.",
  tags=["شعر جاهلي", "المعلّقات", "القصائد العشر", "الحكمة"], moods=["contemplation"],
  style="لوحات بأسلوب المخطوطات بمعالجة مائية هادئة: ألوان الزيتون والرماد والذهب الباهت، ديار مقفرة وسماء واسعة وطيور جارحة.",
  prefix="Arabic manuscript painting with muted watercolor treatment, ancient Najd, olive, ash and pale gold palette, empty ruins, wide skies and birds of prey, thin geometric border, no text, 3:2 landscape",
  poet=("abid", "عبيد بن الأبرص", "Old Bedouin poet with a white beard and weathered face, olive cloak, leaning on a staff, gentle sad eyes"),
  pages=[
   (1, "أقفر من أهله ملحوب", "ruins", "فقد", ["nostalgia", "sorrow"], "أقفر ملحوب من أهله والقطبيات والذنوب، وتبدّلت الديار وحوشاً، وكل من حلّها محروب: إما قتيل وإما هالك، والشيب شين لمن يشيب.", "A string of empty desert places with names fading like old ink, wild animals walking where tents stood, a grey old poet looking on"),
   (7, "عيناك دمعهما سروب", "river", "بكاء، شيب", ["sorrow"], "عيناه تفيضان كأنهما قربة واهية أو جدول في ظلال نخل، وأنّى له التصابي وقد راعه المشيب؟", "A slow stream running beneath palm shade, a leaking waterskin dripping on the sand, an old man with tears and white hair seated nearby"),
   (12, "كل ذي غيبة يؤوب", "cosmos", "حكمة", ["contemplation"], "كل ذي نعمة مخلوسها، وكل ذي أمل مكذوب، وكل ذي إبل موروث، وكل ذي غيبة يؤوب وغائب الموت لا يؤوب. من يسأل الناس يحرموه وسائل الله لا يخيب.", "A vast starry night over the desert, a returning traveler's lantern on one path and an empty path that leads into darkness; quiet and profound"),
   (20, "والله ليس له شريك", "dawn", "إيمان، حكمة", ["hope", "contemplation"], "والله ليس له شريك، علّام ما أخفت القلوب. ثم حكم: ساعد بأرض إذا كنت بها، قد يوصل النازح النائي وقد يُقطع القريب.", "First light of dawn spreading over a silent desert, a single traveler greeting strangers at a well, soft gold rising behind the dunes"),
   (27, "الماء الآجن والناقة", "desert", "سُرى", [], "ربّ ماء آجن ورده، ريش الحمام على أرجائه، قطعه غدوة على ناقة صلبة كأن حاركها كثيب.", "A stagnant desert pool scattered with pigeon feathers, a rider on a sturdy she-camel arriving at morning, a companion on a plump mount"),
   (34, "الفرس كالعُقاب", "mountain", "قوة", [], "يتذكّر عصر شبابه وفرسه النهدة السرحوب كأنها لقوة طلوب، باتت على إرم كأنها شيخة رقوب، فأصبحت في غداة قرّة يسقط عن ريشها الضريب.", "A great eagle perched on a stone cairn through a frosty night, ice falling from her feathers at dawn; beside it a tall mare with flowing mane"),
   (40, "العُقاب والثعلب", "field", "صيد، مصير", [], "أبصرت العقاب ثعلباً سريعاً دونه سبسب جديب، فنفضت ريشها وانقضّت، فأدركته وطرحته، والصيد من تحتها مكروب.", "An eagle diving from the sky toward a fox running across a barren plain, wings spread wide, dust rising; dramatic but without blood"),
  ]),

}

def chunk_verses(verses, starts):
    out = []
    for k, s in enumerate(starts):
        e = starts[k + 1] if k + 1 < len(starts) else len(verses) + 1
        out.append((s, e - 1, verses[s - 1:e - 1]))
    return out

def dump(p, d):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=2)
        f.write("\n")

def motion(i):
    opts = [({"scale": 1.04, "x": 1, "y": 0}, {"scale": 1.12, "x": -1, "y": -1}, "50% 45%"),
            ({"scale": 1.10, "x": -1, "y": 1}, {"scale": 1.03, "x": 1, "y": 0}, "45% 50%"),
            ({"scale": 1.03, "x": 0, "y": 1}, {"scale": 1.11, "x": 0, "y": -1}, "50% 40%"),
            ({"scale": 1.06, "x": 1, "y": 1}, {"scale": 1.13, "x": -1, "y": 0}, "55% 45%")]
    a, b, o = opts[i % len(opts)]
    return {"from": a, "to": b, "origin": o}

def tarafa_missing(shannon):
    """بيتا طرفة 21 و22 من نسخة ويكي مصدر (شطر في كل سطر)."""
    L = [l.strip() for l in open(shannon, encoding="utf-8").read().split("\n")]
    i = next(k for k, l in enumerate(L) if l.startswith("كأن كناسي ضالة"))
    fix = lambda s: re.sub(r"\s+", " ", re.sub(r"[\u064B-\u0652]", "", s).replace("و أطر", "وأطر")).strip()
    return [f"{fix(L[i])}\n{fix(L[i + 1])}", f"{fix(L[i + 2])}\n{fix(L[i + 3])}"]

ZAWZANI = dict(url=OPENITI_URL, dir=OPENITI_DIR, who="الزوزني", whoFull="الزوزني (ت 486هـ)", deathYear=1093,
               book="شرح المعلّقات السبع للزوزني (ت 486هـ)")
TABRIZI = dict(url=TABRIZI_URL, dir=TABRIZI_DIR, who="التبريزي", whoFull="الخطيب التبريزي (ت 502هـ)", deathYear=1109,
               book="شرح القصائد العشر للخطيب التبريزي (ت 502هـ)")

# قيود الاعتماد يكتبها Claude فقط بعد قرار صريح من صاحب المنصة (docs/RIGHTS.md)
APPROVED_5 = [{"date": "2026-12-08", "reviewer": "عبدالعزيز الدوسري (أبو سعود)", "decision": "approved",
               "note": "اعتماد صاحب المنصة من سلسلة المشروع (بطاقة قرار «اعتمد الخمس») بعد عرض سجل الحقوق والتحفّظ على النسخة الرقمية."}]
APPROVED_3 = [{"date": "2026-12-08", "reviewer": "عبدالعزيز الدوسري (أبو سعود)", "decision": "approved",
               "note": "اعتماد صاحب المنصة من سلسلة المشروع (بطاقة قرار «اعتمد الثلاث») بعد عرض سجل الحقوق، والتنبيه إلى بيت القسم بالأنصاب عند النابغة وأبيات الخمر عند الأعشى."}]
APPROVALS = {**{slug: APPROVED_5 for slug in SPANS}, **{slug: APPROVED_3 for slug in TABRIZI_SPANS}}

def main(openiti, shannon, tabrizi=None):
    src = open(openiti, encoding="utf-8").read()
    jobs = [(slug, ZAWZANI, src, extract(src, a, b)) for slug, (a, b) in SPANS.items()]
    if tabrizi:
        tsrc = open(tabrizi, encoding="utf-8").read()
        jobs += [(slug, TABRIZI, tsrc, extract_tabrizi(tsrc, a, b)) for slug, (a, b) in TABRIZI_SPANS.items()]
    for slug, S, text_src, verses in jobs:
        sha = hashlib.sha256(text_src.encode()).hexdigest()
        P = POEMS[slug]
        note_extra = P.get("note", "")
        if slug == "muallaqat-tarafa":
            verses[20:20] = tarafa_missing(shannon)
            note_extra = " البيتان 21 («كأن كناسي ضالة يكنفانها») و22 («لها مرفقان أفتلان») ساقطان من نسخة الشاملة، وقد كُرّرت مكانهما الأبيات 23–25، فحُذف التكرار وأُخذ البيتان من نسخة ويكي مصدر المستخرجة في مستودع pierre-warnier/shannon-entropy، مع حذف ما فيهما من تنوين وحركات قليلة («ضالةٍ» → «ضالة») لتوحيدهما مع بقية النص غير المشكول، وحذف مسافة زائدة في «و أطر»."
        n = len(verses)
        starts = [p[0] for p in P["pages"]]
        chunks = chunk_verses(verses, starts)
        book_dir = os.path.join(ROOT, "content", "books", slug)
        ids = []
        for k, ((s, e, vs), pg) in enumerate(zip(chunks, P["pages"]), start=1):
            _, title, kind, mood, moods, desc, prompt = pg
            pid = str(k).zfill(2)
            ids.append(pid)
            page = {
                "schemaVersion": 1, "book": slug, "number": k,
                "chapter": f"الأبيات {s}–{e}".translate(str.maketrans("", "")),
                "form": "verse",
                "text": "\n\n".join(vs),
                "scene": {"title": title, "description": desc, "characters": [P["poet"][0]], "setting": kind, "mood": mood},
                "image": {"src": f"/books/{slug}/images/{pid}.svg", "alt": desc, "status": "placeholder", "prompt": prompt, "motion": motion(k)},
                "narration": {"pronunciations": []},
                "editorialNotes": [],
            }
            if moods:
                page["moods"] = moods
            dump(os.path.join(book_dir, "pages", f"{pid}.json"), page)
        first = verses[0].split("\n")[0]
        poet_id, poet_name, poet_visual = P["poet"]
        book = {
            "schemaVersion": 1, "slug": slug, "title": P["title"], "subtitle": first,
            "author": P["author"], "authorDates": P["authorDates"], "language": "ar", "era": P["era"],
            "year": P["year"], "category": "معلّقات", "description": P["description"],
            "longDescription": [
                f"القصيدة كاملة في {n} بيتاً على {P['meter']}، موزّعة على {len(ids)} لوحات بحسب أغراضها: " + "، ".join(p[1] for p in P["pages"]) + ".",
                f"النص برواية {S['who']} في «{S['book'].split(' لل')[0]}»، منقول كما هو دون اختصار أو تعديل، وغير مشكول كما في المصدر.",
            ],
            "cover": {"src": f"/books/{slug}/cover.svg", "alt": f"غلاف {P['title']} بإطار زخرفي ذهبي", "overlayTitle": True},
            "accentColor": P["accent"], "tags": P["tags"], "moods": P["moods"],
            "source": {
                "name": f"{S['book']}، نسخة المكتبة الشاملة كما في مدوّنة OpenITI",
                "url": S["url"], "retrieved": TODAY, "sha256": sha,
                "license": f"الشعر الجاهلي ورواية {S['who']} في الملكية العامة منذ قرون. النسخة الرقمية من المكتبة الشاملة عبر مدوّنة OpenITI.",
                "fidelityNote": f"أُخذت الأبيات وحدها من شرح {S['who']} ({n} بيتاً) وتُرك الشرح" + ("، وهي في المصدر بين قوسين فأُخذت دون الشواهد والروايات الأخرى المذكورة في الشرح." if S is TABRIZI else ".") + f" حُذفت علامات صفحات المخطوط الرقمي (ms…، PageV…) وأرقام الحواشي الملتصقة بالكلمات، وفُصل الشطران بسطر جديد بدل النقاط. النص غير مشكول كما في المصدر، وفيه أخطاء نسخ قليلة تُركت كما هي.{note_extra} القصيدة كاملة بلا حذف، وفيها ما في الشعر الجاهلي من وصف الخمر ومجالسها والغزل، يُنقل كما هو ولا يُرسم في اللوحات.",
            },
            "rights": {
                "authorDeathYear": P["death"], "authorDeathNote": P["deathNote"],
                "firstPublicationYear": P["year"], "firstPublicationNote": "قيلت في الجاهلية ورُويت مشافهة ثم دُوّنت (تقريبي)",
                "termBasis": "death", "applicableTerm": 50,
                "contributors": [
                    {"role": "editor", "name": f"{S['whoFull']}، رواية الأبيات وشرحها", "rightsStatus": "public-domain", "deathYear": S["deathYear"],
                     "note": "أُخذت روايته للأبيات دون الشرح."},
                    {"role": "digital-edition", "name": "المكتبة الشاملة عبر مدوّنة OpenITI", "rightsStatus": "base-text-only",
                     "note": "لا يُعرف محقق هذه النسخة في بيانات المصدر. مدوّنة OpenITI تنشر نسخها بترخيص CC BY-NC-SA 4.0 غير التجاري (فيما نعلم)؛ يُحسم قبل البيع."},
                ],
                "licenseType": "public-domain-open-edition",
                "licenseDetails": f"الشعر ورواية {S['who']} ملك عام. النسخة الرقمية من الشاملة.",
                "commercialUse": "conditional",
                "commercialConditions": "الموقع مجاني حالياً. قبل البيع: مطابقة الأبيات بطبعة قديمة في الملكية العامة أو التحقق من ترخيص النسخة الرقمية.",
                "classification": "yellow",
                "documents": [{"title": "الملف المصدر في مدوّنة OpenITI (رابط)", "url": S["dir"], "date": TODAY}],
                "reviews": [
                    {"date": TODAY, "reviewer": "Claude (إعداد أولي)", "decision": "note",
                     "note": "سجل أولي. الأصل ملك عام بالمعيارين. التحفّظ على النسخة الرقمية (OpenITI غير تجارية) كسائر كتب الشاملة. بانتظار اعتماد صاحب المنصة."},
                ] + APPROVALS.get(slug, []),
            },
            "status": "published", "shelf": "poetry",
            "pageCount": len(ids), "pages": ids,
            "artDirection": {"style": P["style"], "promptPrefix": P["prefix"], "negativePrompt": COMMON_NEG, "aspectRatio": "3:2",
                             "seedPolicy": f"بذرة ثابتة وصورة مرجعية واحدة لـ{poet_name} في كل ظهور."},
            "characters": [{"id": poet_id, "name": poet_name, "role": "الشاعر", "visual": poet_visual}],
            "narration": {"note": "لا إلقاء صوتي لهذه القصيدة."},
        }
        dump(os.path.join(book_dir, "book.json"), book)
        # تحقّق: كل بيت في صفحة واحدة بالترتيب
        joined = "\n\n".join(json.load(open(os.path.join(book_dir, "pages", f"{i}.json"), encoding="utf-8"))["text"] for i in ids)
        assert joined == "\n\n".join(verses), slug
        print(f"✓ {slug}: {n} بيتاً، {len(ids)} صفحات")

if __name__ == "__main__":
    main(*sys.argv[1:4])
