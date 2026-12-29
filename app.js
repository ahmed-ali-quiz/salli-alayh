/* صلِّ عليه ﷺ — Complete Offline-First App Logic (Zero Ads, Local Storage + IndexedDB Audio) */

const STORAGE_KEY = 'salli_alayh_state_v1';
const DB_NAME = 'salli_alayh_audio_db';
const DB_STORE = 'voices';

const THEMES = ['emerald', 'midnight', 'sky', 'sand'];
const THEME_META_COLOR = {
  emerald: '#0F5C4C',
  midnight: '#0D1520',
  sky: '#126E82',
  sand: '#764D2A'
};

const BUILTIN_VOICES = [
  { id: 'chime-dew', name: 'نغمة ندى هادئة', desc: 'نغمتان صافيتان تشبهان السكينة الصباحية' },
  { id: 'chime-warm', name: 'رنين دافئ', desc: 'تآلف صوتي لطيف وهادئ للتنبيه بدون إزعاج' },
  { id: 'chime-bell', name: 'جرس السكينة', desc: 'رنّة خافتة متدرجة مثالية للعمل أو الدراسة' },
  { id: 'tts-ar', name: 'نطق «صلِّ على محمد» (صوت الجهاز) — بديل', desc: 'صوت الجهاز الآلي، استخدمه لو مش عايز تسجيل حقيقي' }
];

/* أصوات القراء والمنشدين — مقاطع قصيرة (٣–٨ ثوانٍ) تُشغَّل مع التذكير */
const RECITER_VOICES = [
  { id: 'rec-minshawi', name: 'الشيخ محمد صديق المنشاوي', desc: '﴿قُلْ هُوَ اللَّهُ أَحَدٌ ۞ اللَّهُ الصَّمَدُ﴾ — ٦ ثوانٍ', file: 'audio/voices/01-minshawi.mp3' },
  { id: 'rec-dosari', name: 'الشيخ ياسر الدوسري', desc: '﴿قُلْ هُوَ اللَّهُ أَحَدٌ ۞ اللَّهُ الصَّمَدُ﴾ — ٤ ثوانٍ', file: 'audio/voices/02-dosari.mp3' },
  { id: 'rec-basit', name: 'الشيخ عبد الباسط عبد الصمد', desc: '﴿قُلْ هُوَ اللَّهُ أَحَدٌ ۞ اللَّهُ الصَّمَدُ﴾ — ٦ ثوانٍ', file: 'audio/voices/03-basit.mp3' },
  { id: 'rec-muaiqly', name: 'الشيخ ماهر المعيقلي', desc: '﴿قُلْ هُوَ اللَّهُ أَحَدٌ ۞ اللَّهُ الصَّمَدُ﴾ — ٤ ثوانٍ', file: 'audio/voices/04-muaiqly.mp3' },
  { id: 'rec-fares', name: 'الشيخ فارس عباد', desc: '﴿قُلْ هُوَ اللَّهُ أَحَدٌ ۞ اللَّهُ الصَّمَدُ﴾ — ٥ ثوانٍ', file: 'audio/voices/05-fares.mp3' },
  { id: 'rec-sayed-saeed', name: 'الشيخ سيد سعيد', desc: 'تلاوة سورة التحريم — ٦ ثوانٍ', file: 'audio/voices/08-sayed-saeed.mp3' },
  { id: 'rec-ajamy', name: 'الشيخ أحمد العجمي', desc: '﴿قُلْ هُوَ اللَّهُ أَحَدٌ ۞ اللَّهُ الصَّمَدُ﴾ — ٥ ثوانٍ', file: 'audio/voices/09-ajamy.mp3' },
  { id: 'rec-abkar', name: 'الشيخ إدريس أبكر', desc: '﴿قُلْ هُوَ اللَّهُ أَحَدٌ ۞ اللَّهُ الصَّمَدُ﴾ — ٦ ثوانٍ', file: 'audio/voices/10-abkar.mp3' }
];
/* صوت الصلاة على النبي ﷺ — آية الأحزاب ٥٦ بصوت المنشاوي (تسجيل حقيقي، مش TTS) */
const SALAWAT_VOICE = {
  id: 'salawat-minshawi',
  name: 'الصلاة على النبي ﷺ — المنشاوي',
  desc: '﴿إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ﴾ — ١٨ ثانية',
  file: 'audio/voices/11-salawat-minshawi.mp3'
};
const ALL_NAMED_VOICES = [SALAWAT_VOICE].concat(RECITER_VOICES, BUILTIN_VOICES);

/* أي أذكار لها تسجيل صوتي فعلي لكل صوت (تُحدَّث مع إضافة الملفات في audio/dhikr/<voiceId>/) */
const DHIKR_AUDIO_INDEX = {
  'rec-minshawi': ['morn-1', 'eve-1', 'morn-2', 'dua-2', 'dua-6']
};

/* مشغّل ملفات صوتية واحد (يوقف اللي قبله) */
let voiceAudioEl = null;
function playAudioFile(src) {
  if (voiceAudioEl) {
    try { voiceAudioEl.pause(); } catch (err) {}
    voiceAudioEl = null;
  }
  if (!src) return null;
  const audio = new Audio(src);
  audio.volume = state.volume;
  voiceAudioEl = audio;
  audio.onended = () => { if (voiceAudioEl === audio) voiceAudioEl = null; };
  audio.onerror = () => showToast('ملف الصوت غير متاح', 'اتأكد إن ملفات الأصوات اترفعت مع التطبيق.');
  audio.play().catch(() => showToast('تنبيه صوتي', 'اضغط على الصفحة مرة أولاً للسماح بتشغيل الصوت.'));
  return audio;
}

/* مسار صوت الذكر: من حقل audio في بيانات الذكر، أو من مجلد الصوت المختار */
function dhikrAudioSrc(item) {
  if (!item) return null;
  if (item.audio) return item.audio;
  const available = state.dhikrVoice ? DHIKR_AUDIO_INDEX[state.dhikrVoice] : null;
  if (available && available.includes(item.id)) return `audio/dhikr/${state.dhikrVoice}/${item.id}.mp3`;
  return null;
}

const FALLBACK_ADHKAR = [
  {
    "id": "rot-1",
    "category": "rotating",
    "text": "اللَّهُمَّ اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ وَالْمُؤْمِنَاتِ وَالْمُسْلِمِينَ وَالْمُسْلِمَاتِ الأَحْيَاءِ مِنْهُمْ وَالأَمْوَاتِ يَوْمَ يَقُومُ الْحِسَابُ",
    "count": 1,
    "virtue": "دعاء جامع بالمغفرة والرحمة للوالدين وللمؤمنين والمؤمنات أحياءً وأمواتاً.",
    "audio": null
  },
  {
    "id": "rot-2",
    "category": "rotating",
    "text": "اللَّهُمَّ صَلِّ وَسَلِّمْ وَبَارِكْ عَلَى نَبِيِّنَا مُحَمَّدٍ وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِينَ",
    "count": 1,
    "virtue": "من صلى عليَّ صلاة واحدة صلى الله عليه بها عشراً.",
    "audio": null
  },
  {
    "id": "rot-3",
    "category": "rotating",
    "text": "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ",
    "count": 1,
    "virtue": "كلمتان خفيفتان على اللسان ثقيلتان في الميزان حبيبتان إلى الرحمن.",
    "audio": null
  },
  {
    "id": "rot-4",
    "category": "rotating",
    "text": "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ الْعَلِيِّ الْعَظِيمِ",
    "count": 1,
    "virtue": "كنز من كنوز الجنة وفرج للهموم.",
    "audio": null
  },
  {
    "id": "rot-5",
    "category": "rotating",
    "text": "أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ الَّذِي لَا إِلَهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ وَأَتُوبُ إِلَيْهِ",
    "count": 1,
    "virtue": "سبب للمغفرة وتيسير الرزق وانشراح الصدر.",
    "audio": null
  },
  {
    "id": "morn-1",
    "category": "morning",
    "text": "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَنْ ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ",
    "count": 1,
    "virtue": "آية الكرسي — من قالها حين يصبح أجير من الجن حتى يمسي.",
    "audio": null
  },
  {
    "id": "morn-2",
    "category": "morning",
    "text": "قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ",
    "count": 3,
    "virtue": "سورة الإخلاص — تكفيك من كل شيء مع المعوذتين.",
    "audio": null
  },
  {
    "id": "morn-3",
    "category": "morning",
    "text": "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ",
    "count": 1,
    "virtue": "من أذكار الصباح اليومية لحفظ اليوم وبركته.",
    "audio": null
  },
  {
    "id": "morn-4",
    "category": "morning",
    "text": "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ",
    "count": 1,
    "virtue": "سيد الاستغفار — من قالها موقناً بها حين يصبح فمات من يومه دخل الجنة.",
    "audio": null
  },
  {
    "id": "morn-5",
    "category": "morning",
    "text": "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ",
    "count": 3,
    "virtue": "لم يضره شيء في يومه بإذن الله.",
    "audio": null
  },
  {
    "id": "morn-6",
    "category": "morning",
    "text": "رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا",
    "count": 3,
    "virtue": "كان حقاً على الله أن يرضيه يوم القيامة.",
    "audio": null
  },
  {
    "id": "morn-7",
    "category": "morning",
    "text": "يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ",
    "count": 1,
    "virtue": "دعاء التوفيق والسكينة وتيسير الأمور.",
    "audio": null
  },
  {
    "id": "morn-8",
    "category": "morning",
    "text": "حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ",
    "count": 7,
    "virtue": "كفاه الله ما أهمه من أمر الدنيا والآخرة.",
    "audio": null
  },
  {
    "id": "morn-9",
    "category": "morning",
    "text": "اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ",
    "count": 10,
    "virtue": "أدركته شفاعة النبي ﷺ يوم القيامة.",
    "audio": null
  },
  {
    "id": "morn-10",
    "category": "morning",
    "text": "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
    "count": 100,
    "virtue": "حُطت خطاياه وإن كانت مثل زبد البحر.",
    "audio": null
  },
  {
    "id": "eve-1",
    "category": "evening",
    "text": "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَنْ ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ",
    "count": 1,
    "virtue": "آية الكرسي — حفظ وأمان طوال الليل حتى الصباح.",
    "audio": null
  },
  {
    "id": "eve-2",
    "category": "evening",
    "text": "أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ",
    "count": 1,
    "virtue": "من أذكار المساء الأساسية للثبات والشكر.",
    "audio": null
  },
  {
    "id": "eve-3",
    "category": "evening",
    "text": "اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ",
    "count": 1,
    "virtue": "التفويض الكامل لله في المساء.",
    "audio": null
  },
  {
    "id": "eve-4",
    "category": "evening",
    "text": "أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ",
    "count": 3,
    "virtue": "تحصين عظيم من كل شر ومكروه.",
    "audio": null
  },
  {
    "id": "eve-5",
    "category": "evening",
    "text": "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ",
    "count": 3,
    "virtue": "حفظ تام في الليلة بإذن الله.",
    "audio": null
  },
  {
    "id": "eve-6",
    "category": "evening",
    "text": "اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ، اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي دِينِي وَدُنْيَايَ وَأَهْلِي وَمَالِي",
    "count": 1,
    "virtue": "من أجمع الأدعية للعافية والستر.",
    "audio": null
  },
  {
    "id": "eve-7",
    "category": "evening",
    "text": "اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ",
    "count": 10,
    "virtue": "سبب لشفاعة النبي ﷺ وطمأنينة القلب.",
    "audio": null
  },
  {
    "id": "eve-8",
    "category": "evening",
    "text": "أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ",
    "count": 100,
    "virtue": "ختام مبارك ليومك بالمغفرة.",
    "audio": null
  },
  {
    "id": "slp-1",
    "category": "sleep",
    "text": "بِاسْمِكَ رَبِّي وَضَعْتُ جَنْبِي، وَبِكَ أَرْفَعُهُ، فَإِنْ أَمْسَكْتَ نَفْسِي فَارْحَمْهَا، وَإِنْ أَرْسَلْتَهَا فَاحْفَظْهَا بِمَا تَحْفَظُ بِهِ عِبَادَكَ الصَّالِحِينَ",
    "count": 1,
    "virtue": "دعاء النوم المأثور لسكينة النفس وحفظها.",
    "audio": null
  },
  {
    "id": "slp-2",
    "category": "sleep",
    "text": "اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ",
    "count": 3,
    "virtue": "كان النبي ﷺ يقولها عند وضع يده اليمنى تحت خده.",
    "audio": null
  },
  {
    "id": "slp-3",
    "category": "sleep",
    "text": "سُبْحَانَ اللَّهِ",
    "count": 33,
    "virtue": "تسبيحة فاطمة — خير من خادم وبركة في الجسد.",
    "audio": null
  },
  {
    "id": "slp-4",
    "category": "sleep",
    "text": "الْحَمْدُ لِلَّهِ",
    "count": 33,
    "virtue": "تملأ الميزان شكراً ورضا.",
    "audio": null
  },
  {
    "id": "slp-5",
    "category": "sleep",
    "text": "اللَّهُ أَكْبَرُ",
    "count": 34,
    "virtue": "تمام المائة قبل النوم.",
    "audio": null
  },
  {
    "id": "slp-6",
    "category": "sleep",
    "text": "اللَّهُمَّ أَسْلَمْتُ نَفْسِي إِلَيْكَ، وَفَوَّضْتُ أَمْرِي إِلَيْكَ، وَوَجَّهْتُ وَجْهِي إِلَيْكَ، وَأَلْجَأْتُ ظَهْرِي إِلَيْكَ رَغْبَةً وَرَهْبَةً إِلَيْكَ",
    "count": 1,
    "virtue": "دعاء عظيم عند النوم بالطمأنينة والتسليم.",
    "audio": null
  },
  {
    "id": "dua-1",
    "category": "dua",
    "text": "اللَّهُمَّ اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ وَالْمُؤْمِنَاتِ وَالْمُسْلِمِينَ وَالْمُسْلِمَاتِ الأَحْيَاءِ مِنْهُمْ وَالأَمْوَاتِ يَوْمَ يَقُومُ الْحِسَابُ",
    "count": 1,
    "virtue": "دعاء للوالدين وعموم المسلمين أحياءً وأمواتاً.",
    "audio": null
  },
  {
    "id": "dua-2",
    "category": "dua",
    "text": "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ",
    "count": 1,
    "virtue": "أكثر دعاء كان يدعو به النبي ﷺ.",
    "audio": null
  },
  {
    "id": "dua-3",
    "category": "dua",
    "text": "اللَّهُمَّ إِنِّي أَسْأَلُكَ الْهُدَى وَالتُّقَى وَالْعَفَافَ وَالْغِنَى",
    "count": 1,
    "virtue": "دعاء جامع للخير في الدين والدنيا.",
    "audio": null
  },
  {
    "id": "dua-4",
    "category": "dua",
    "text": "اللَّهُمَّ اجْعَلْ قُلُوبَنَا عَامِرَةً بِذِكْرِكَ، وَأَلْسِنَتَنَا رَطْبَةً بِشُكْرِكَ، وَارْزُقْنَا السَّكِينَةَ وَالطُّمَأْنِينَةَ",
    "count": 1,
    "virtue": "دعاء لراحة القلب وانشراح الصدر.",
    "audio": null
  },
  {
    "id": "dua-5",
    "category": "dua",
    "text": "لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ",
    "count": 3,
    "virtue": "دعاء يونس عليه السلام — لم يدعُ به مسلم في شيء إلا استجاب الله له.",
    "audio": null
  },
  {
    "id": "dua-6",
    "category": "dua",
    "text": "رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي وَاحْلُلْ عُقْدَةً مِنْ لِسَانِي يَفْقَهُوا قَوْلِي",
    "count": 1,
    "virtue": "دعاء التيسير والطمأنينة.",
    "audio": null
  },
  {
    "id": "dua-7",
    "category": "dua",
    "text": "اللَّهُمَّ ارْحَمْ مَوْتَانَا وَمَوْتَى الْمُسْلِمِينَ، وَاشْفِ مَرْضَانَا وَمَرْضَى الْمُسْلِمِينَ، وَفَرِّجْ هَمَّ الْمَهْمُومِينَ",
    "count": 1,
    "virtue": "دعاء بالرحمة والشفاء والفرج.",
    "audio": null
  },
  {
    "id": "dua-8",
    "category": "dua",
    "text": "اللَّهُمَّ اغْفِرْ لِي ذَنْبِي كُلَّهُ، دِقَّهُ وَجِلَّهُ، وَأَوَّلَهُ وَآخِرَهُ، وَعَلَانِيَتَهُ وَسِرَّهُ",
    "count": 1,
    "virtue": "كان النبي ﷺ يقوله في سجوده — رواه مسلم (٤٨٣).",
    "audio": null
  },
  {
    "id": "dua-9",
    "category": "dua",
    "text": "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ زَوَالِ نِعْمَتِكَ، وَتَحَوُّلِ عَافِيَتِكَ، وَفُجَاءَةِ نِقْمَتِكَ، وَجَمِيعِ سَخَطِكَ",
    "count": 1,
    "virtue": "كان من دعاء النبي ﷺ — رواه مسلم (٢٧٣٩).",
    "audio": null
  },
  {
    "id": "dua-10",
    "category": "dua",
    "text": "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، عَلَيْكَ تَوَكَّلْتُ، وَأَنْتَ رَبُّ الْعَرْشِ الْعَظِيمِ، مَا شَاءَ اللَّهُ كَانَ، وَمَا لَمْ يَشَأْ لَمْ يَكُنْ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ الْعَلِيِّ الْعَظِيمِ، أَعْلَمُ أَنَّ اللَّهَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، وَأَنَّ اللَّهَ قَدْ أَحَاطَ بِكُلِّ شَيْءٍ عِلْمًا، اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ شَرِّ نَفْسِي، وَمِنْ شَرِّ كُلِّ دَابَّةٍ أَنْتَ آخِذٌ بِنَاصِيَتِهَا، إِنَّ رَبِّي عَلَى صِرَاطٍ مُسْتَقِيمٍ",
    "count": 1,
    "virtue": "ضعيف جدًا: رواه ابن السني (٥٧) والطبراني في الدعاء (٣٤٣)، وضعّفه الألباني في سلسلة الأحاديث الضعيفة (٦٤٢٠).",
    "audio": null
  },
  {
    "id": "dua-11",
    "category": "dua",
    "text": "أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّةِ، مِنْ كُلِّ شَيْطَانٍ وَهَامَّةٍ، وَمِنْ كُلِّ عَيْنٍ لَامَّةٍ",
    "count": 1,
    "virtue": "كان النبي ﷺ يعوّذ بها الحسن والحسين — رواه البخاري (٣٣٧١).",
    "audio": null
  },
  {
    "id": "dua-12",
    "category": "dua",
    "text": "اللَّهُمَّ إِنِّي ظَلَمْتُ نَفْسِي ظُلْمًا كَثِيرًا، وَلَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ، فَاغْفِرْ لِي مَغْفِرَةً مِنْ عِنْدِكَ، وَارْحَمْنِي، إِنَّكَ أَنْتَ الْغَفُورُ الرَّحِيمُ",
    "count": 1,
    "virtue": "دعاء علّمه النبي ﷺ أبا بكر رضي الله عنه — متفق عليه: البخاري (٨٣٤)، مسلم (٢٧٠٥).",
    "audio": null
  },
  {
    "id": "dua-13",
    "category": "dua",
    "text": "اللَّهُمَّ اغْفِرْ لِي، وَارْحَمْنِي، وَاهْدِنِي، وَعَافِنِي، وَارْزُقْنِي",
    "count": 1,
    "virtue": "كان النبي ﷺ يعلّمها من أسلم — رواه مسلم (٢٦٩٧).",
    "audio": null
  },
  {
    "id": "dua-14",
    "category": "dua",
    "text": "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْجُبْنِ وَالْبُخْلِ، وَضَلَعِ الدَّيْنِ، وَغَلَبَةِ الرِّجَالِ",
    "count": 1,
    "virtue": "كان النبي ﷺ يقوله — رواه البخاري (٦٣٦٩)، ومسلم (٢٧٠٦) بنحوه.",
    "audio": null
  },
  {
    "id": "dua-15",
    "category": "dua",
    "text": "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ شَرِّ مَا عَمِلْتُ، وَمِنْ شَرِّ مَا لَمْ أَعْمَلْ",
    "count": 1,
    "virtue": "كان من دعاء النبي ﷺ — رواه مسلم (٢٧١٦).",
    "audio": null
  },
  {
    "id": "dua-16",
    "category": "dua",
    "text": "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْبَرَصِ وَالْجُنُونِ وَالْجُذَامِ، وَمِنْ سَيِّئِ الْأَسْقَامِ",
    "count": 1,
    "virtue": "كان النبي ﷺ يقوله — رواه أبو داود (١٥٥٤)، وصححه الألباني والأرناؤوط.",
    "audio": null
  },
  {
    "id": "dua-17",
    "category": "dua",
    "text": "يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ",
    "count": 1,
    "virtue": "كان النبي ﷺ يكثر من قولها — رواه الترمذي (٢١٤٠) وصححه الألباني.",
    "audio": null
  },
  {
    "id": "dua-18",
    "category": "dua",
    "text": "اللَّهُمَّ أَصْلِحْ لِي دِينِيَ الَّذِي هُوَ عِصْمَةُ أَمْرِي، وَأَصْلِحْ لِي دُنْيَايَ الَّتِي فِيهَا مَعَاشِي، وَأَصْلِحْ لِي آخِرَتِيَ الَّتِي فِيهَا مَعَادِي، وَاجْعَلِ الْحَيَاةَ زِيَادَةً لِي فِي كُلِّ خَيْرٍ، وَاجْعَلِ الْمَوْتَ رَاحَةً لِي مِنْ كُلِّ شَرٍّ",
    "count": 1,
    "virtue": "كان من دعاء النبي ﷺ — رواه مسلم (٢٧٢٠).",
    "audio": null
  },
  {
    "id": "dua-19",
    "category": "dua",
    "text": "رَبَّنَا عَلَيْكَ تَوَكَّلْنَا وَإِلَيْكَ أَنَبْنَا وَإِلَيْكَ الْمَصِيرُ",
    "count": 1,
    "virtue": "آية من سورة الممتحنة (٤) — دعاء التوكل والإنابة إلى الله.",
    "audio": null
  }
];

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function defaultState() {
  return {
    theme: 'emerald',
    fontScale: 1,
    paused: false,
    salawatMinutes: 10,
    rotatingMinutes: 1,
    rotatingEnabled: true,
    rotatingSound: false,
    morningTime: '06:00',
    eveningTime: '17:00',
    sleepTime: '22:30',
    quietEnabled: true,
    quietStart: '23:30',
    quietEnd: '05:30',
    selectedVoiceId: 'salawat-minshawi',
    dhikrVoice: 'rec-minshawi', // مجلد أصوات الأذكار (audio/dhikr/<voiceId>/)
    volume: 0.75,
    tasbihSound: true,
    tasbihGoal: 33,
    tasbihCount: 0,
    tasbihSessionTotal: 0,
    tasbihPhrase: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ',
    lastDate: todayStr(),
    lastScheduledFired: {},
    stats: {
      salawatToday: 0,
      adhkarToday: 0,
      streak: 1
    },
    favorites: ['rot-1', 'dua-1'],
    customAdhkar: [],
    progress: {} // { id: completedCount }
  };
}

let state = loadState();
let baseAdhkar = [...FALLBACK_ADHKAR];
let currentCategory = 'morning';
let rotatingIndex = 0;
let salawatSecondsLeft = state.salawatMinutes * 60;
let rotatingSecondsLeft = state.rotatingMinutes * 60;
let audioCtx = null;
let customVoices = []; // loaded from IndexedDB: [{ id, name, size, type, blob }]

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    const merged = { ...defaultState(), ...parsed, stats: { ...defaultState().stats, ...(parsed.stats || {}) } };
    const t = todayStr();
    if (merged.lastDate !== t) {
      merged.lastDate = t;
      merged.stats.salawatToday = 0;
      merged.stats.adhkarToday = 0;
      merged.stats.streak = (merged.stats.streak || 0) + 1;
      merged.progress = {};
      merged.lastScheduledFired = {};
    }
    return merged;
  } catch {
    return defaultState();
  }
}

function syncAndroidBridge() {
  if (!window.AndroidBridge || typeof window.AndroidBridge.syncSettings !== 'function') return;
  try {
    const rList = rotatingList();
    const currentDhikr = rList.length ? rList[rotatingIndex % rList.length].text : '';
    window.AndroidBridge.syncSettings(JSON.stringify({
      salawatMinutes: state.salawatMinutes,
      rotatingMinutes: state.rotatingMinutes,
      rotatingEnabled: state.rotatingEnabled,
      rotatingSound: state.rotatingSound,
      paused: state.paused,
      quietEnabled: state.quietEnabled,
      quietStart: state.quietStart,
      quietEnd: state.quietEnd,
      morningTime: state.morningTime,
      eveningTime: state.eveningTime,
      sleepTime: state.sleepTime,
      selectedVoiceId: state.selectedVoiceId,
      volume: state.volume,
      currentRotatingDhikr: currentDhikr
    }));
  } catch {
    // ignore bridge errors
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
  syncAndroidBridge();
}

function allAdhkar() {
  return [...state.customAdhkar, ...baseAdhkar];
}

function rotatingList() {
  const list = allAdhkar().filter((item) => item.category === 'rotating');
  return list.length ? list : FALLBACK_ADHKAR.filter((i) => i.category === 'rotating');
}

/* ---------- IndexedDB for Custom Sheikh Audio ---------- */
function openAudioDB() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) return reject(new Error('IndexedDB unavailable'));
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(DB_STORE)) {
        db.createObjectStore(DB_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function loadCustomVoices() {
  try {
    const db = await openAudioDB();
    return new Promise((resolve) => {
      const tx = db.transaction(DB_STORE, 'readonly');
      const store = tx.objectStore(DB_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        customVoices = req.result || [];
        renderVoices();
        updateActiveVoiceChip();
        resolve(customVoices);
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

async function saveCustomVoice(entry) {
  const db = await openAudioDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DB_STORE, 'readwrite');
    tx.objectStore(DB_STORE).put(entry);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}

async function deleteCustomVoice(id) {
  const db = await openAudioDB();
  return new Promise((resolve) => {
    const tx = db.transaction(DB_STORE, 'readwrite');
    tx.objectStore(DB_STORE).delete(id);
    tx.oncomplete = resolve;
  });
}

/* ---------- Audio Synthesis & Playback ---------- */
function ensureAudioCtx() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, startOffset, duration, gainPeak = 0.25, type = 'sine') {
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
  const vol = Math.max(0.001, gainPeak * state.volume);
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(vol, ctx.currentTime + startOffset + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffset + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration + 0.05);
}

function playTapTick() {
  if (!state.tasbihSound) return;
  playTone(520, 0, 0.06, 0.08, 'sine');
}

function playVoiceById(voiceId) {
  if (voiceId === SALAWAT_VOICE.id) {
    playAudioFile(SALAWAT_VOICE.file);
    return;
  }
  const reciter = RECITER_VOICES.find((v) => v.id === voiceId);
  if (reciter) {
    playAudioFile(reciter.file);
    return;
  }
  const custom = customVoices.find((v) => v.id === voiceId);
  if (custom && custom.blob) {
    const url = URL.createObjectURL(custom.blob);
    const audio = new Audio(url);
    audio.volume = state.volume;
    audio.play().catch(() => showToast('تنبيه صوتي', 'اضغط على الصفحة مرة أولاً للسماح بتشغيل الصوت.'));
    audio.onended = () => URL.revokeObjectURL(url);
    return;
  }

  if (voiceId === 'chime-warm') {
    playTone(392, 0, 0.8, 0.2, 'triangle');
    playTone(493.88, 0.18, 1.0, 0.18, 'sine');
    playTone(587.33, 0.36, 1.3, 0.14, 'sine');
  } else if (voiceId === 'chime-bell') {
    playTone(523.25, 0, 1.5, 0.16, 'sine');
    playTone(1046.5, 0, 0.9, 0.06, 'sine');
  } else if (voiceId === 'tts-ar' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance('اللهم صل وسلم وبارك على نبينا محمد');
    u.lang = 'ar-SA';
    u.rate = 0.92;
    u.volume = state.volume;
    const arVoice = window.speechSynthesis.getVoices().find((v) => v.lang && v.lang.startsWith('ar'));
    if (arVoice) u.voice = arVoice;
    window.speechSynthesis.speak(u);
  } else {
    // Default serene dew chime
    playTone(528, 0, 0.9, 0.18, 'sine');
    playTone(660, 0.22, 1.2, 0.15, 'sine');
  }
}

function haptic(ms = 18) {
  if (navigator.vibrate) navigator.vibrate(ms);
}

/* ---------- Helpers ---------- */
function formatMMSS(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function isQuietTimeNow() {
  if (!state.quietEnabled) return false;
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  const [sh, sm] = state.quietStart.split(':').map(Number);
  const [eh, em] = state.quietEnd.split(':').map(Number);
  const start = sh * 60 + sm;
  const end = eh * 60 + em;
  if (start <= end) return mins >= start && mins < end;
  return mins >= start || mins < end;
}

function showToast(title, body) {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `
    <div>
      <div class="toast-title">${escapeHtml(title)}</div>
      <div class="toast-body">${escapeHtml(body)}</div>
    </div>
  `;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(-8px)';
    el.style.transition = 'all 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, 4600);
}

function sendSystemNotification(title, body) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    new Notification(title, {
      body,
      icon: './icon.svg',
      badge: './icon.svg',
      lang: 'ar',
      dir: 'rtl'
    });
  } catch {
    // ignore in restricted environments
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function categoryName(cat) {
  const map = {
    morning: 'أذكار الصباح',
    evening: 'أذكار المساء',
    sleep: 'أذكار قبل النوم',
    dua: 'أدعية مختارة',
    rotating: 'الذكر المتكرر',
    favorites: 'المفضلة',
    custom: 'أذكاري المضافة'
  };
  return map[cat] || cat;
}

/* ---------- Theme & Greeting ---------- */
function applyTheme(theme) {
  state.theme = THEMES.includes(theme) ? theme : 'emerald';
  document.documentElement.setAttribute('data-theme', state.theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEME_META_COLOR[state.theme]);
  document.querySelectorAll('[data-theme-pick]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.themePick === state.theme);
  });
  saveState();
}

function applyFontScale(scale) {
  state.fontScale = Number(scale) || 1;
  document.documentElement.style.setProperty('--dhikr-scale', String(state.fontScale));
  document.querySelectorAll('.font-size-btn').forEach((btn) => {
    const active = Math.abs(Number(btn.dataset.font) - state.fontScale) < 0.02;
    btn.classList.toggle('primary', active);
  });
  saveState();
}

function updateGreeting() {
  const h = new Date().getHours();
  let g = 'ذكر وسكينة • بدون إعلانات';
  if (h >= 5 && h < 12) g = 'صباح الخير والطمأنينة • بدون إعلانات';
  else if (h >= 12 && h < 18) g = 'طاب يومك بذكر الله • بدون إعلانات';
  else g = 'مساء السكينة والمغفرة • بدون إعلانات';
  document.getElementById('greeting-text').textContent = g;
}

/* ---------- Navigation ---------- */
function switchTab(tabName) {
  document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach((b) => b.classList.remove('active'));
  const target = document.getElementById(`tab-${tabName}`);
  const navBtn = document.querySelector(`.nav-item[data-tab="${tabName}"]`);
  if (target) target.classList.add('active');
  if (navBtn) navBtn.classList.add('active');
  window.scrollTo({ top: 0, behavior: 'auto' });
  if (tabName === 'adhkar') renderAdhkarList();
  if (tabName === 'tasbih') populateTasbihSelect();
}

/* ---------- Home / Timers ---------- */
function updateStatsUI() {
  document.getElementById('stat-salawat').textContent = String(state.stats.salawatToday);
  document.getElementById('stat-adhkar').textContent = String(state.stats.adhkarToday);
  document.getElementById('stat-streak').textContent = String(state.stats.streak);
  document.getElementById('shortcut-morning-time').textContent = state.morningTime;
  document.getElementById('shortcut-evening-time').textContent = state.eveningTime;
  document.getElementById('shortcut-sleep-time').textContent = state.sleepTime;
}

function updateActiveVoiceChip() {
  const custom = customVoices.find((v) => v.id === state.selectedVoiceId);
  const named = ALL_NAMED_VOICES.find((v) => v.id === state.selectedVoiceId);
  const label = custom ? custom.name : (named ? named.name : SALAWAT_VOICE.name);
  document.getElementById('active-voice-label').textContent = label;
}

function updatePauseUI() {
  const pauseBtn = document.getElementById('pause-toggle-btn');
  const icon = document.getElementById('pause-icon');
  const banner = document.getElementById('status-banner');
  const bannerText = document.getElementById('status-banner-text');
  const resumeBtn = document.getElementById('resume-banner-btn');

  if (state.paused) {
    pauseBtn.classList.add('paused');
    icon.innerHTML = '<polygon points="6 4 20 12 6 20 6 4"/>';
    banner.classList.add('show');
    bannerText.textContent = 'التذكيرات متوقفة مؤقتاً';
    resumeBtn.textContent = 'تشغيل الآن';
    resumeBtn.style.display = 'inline-block';
  } else if (isQuietTimeNow()) {
    pauseBtn.classList.remove('paused');
    icon.innerHTML = '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>';
    banner.classList.add('show');
    bannerText.textContent = `وضع الهدوء مفعّل الآن (${state.quietStart} - ${state.quietEnd})`;
    resumeBtn.textContent = 'تشغيل مؤقتاً';
    resumeBtn.style.display = 'inline-block';
  } else {
    pauseBtn.classList.remove('paused');
    icon.innerHTML = '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>';
    banner.classList.remove('show');
  }
}

function updateTimerUI() {
  const salawatTotal = Math.max(1, state.salawatMinutes) * 60;
  document.getElementById('salawat-countdown').textContent = formatMMSS(salawatSecondsLeft);
  const ring = document.getElementById('salawat-ring');
  const circ = 289.03;
  const ratio = Math.max(0, Math.min(1, salawatSecondsLeft / salawatTotal));
  ring.style.strokeDashoffset = String(circ * (1 - ratio));

  const rotTotal = Math.max(1, state.rotatingMinutes) * 60;
  const rotBadge = document.getElementById('rotating-timer-badge');
  const rotFill = document.getElementById('rotating-progress-fill');
  if (!state.rotatingEnabled) {
    rotBadge.textContent = 'متوقف مؤقتاً';
    rotFill.style.width = '0%';
  } else {
    rotBadge.textContent = `كل ${state.rotatingMinutes === 1 ? 'دقيقة' : state.rotatingMinutes + ' د'} • ${formatMMSS(rotatingSecondsLeft)}`;
    rotFill.style.width = `${Math.max(0, Math.min(100, (rotatingSecondsLeft / rotTotal) * 100))}%`;
  }
}

function renderRotatingDhikr() {
  const list = rotatingList();
  const item = list[rotatingIndex % list.length];
  const el = document.getElementById('rotating-dhikr-text');
  el.style.opacity = '0';
  setTimeout(() => {
    el.textContent = item.text;
    el.style.opacity = '1';
  }, 150);
}

function fireSalawatReminder(manual = false) {
  playVoiceById(state.selectedVoiceId);
  haptic(25);
  showToast('صلِّ على محمد ﷺ', 'اللَّهُمَّ صَلِّ وَسَلِّمْ وَبَارِكْ عَلَى نَبِيِّنَا مُحَمَّدٍ');
  if (!manual) {
    sendSystemNotification('صلِّ على محمد ﷺ', 'اللَّهُمَّ صَلِّ وَسَلِّمْ وَبَارِكْ عَلَى نَبِيِّنَا مُحَمَّدٍ');
  }
}

function checkScheduledTimes() {
  if (state.paused || isQuietTimeNow()) return;
  const now = new Date();
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const checks = [
    { key: 'morning', time: state.morningTime, title: 'حان وقت أذكار الصباح', body: 'ابدأ يومك ببركة الله وطمأنينة القلب.' },
    { key: 'evening', time: state.eveningTime, title: 'حان وقت أذكار المساء', body: 'حصّن مساءك بالذكر والاستغفار.' },
    { key: 'sleep', time: state.sleepTime, title: 'حان وقت أذكار قبل النوم', body: 'اختم يومك بسكينة وحفظ من الله.' }
  ];
  checks.forEach((c) => {
    if (c.time === hhmm && state.lastScheduledFired[c.key] !== hhmm) {
      state.lastScheduledFired[c.key] = hhmm;
      saveState();
      playVoiceById(state.selectedVoiceId);
      showToast(c.title, c.body);
      sendSystemNotification(c.title, c.body);
    }
  });
}

function startHeartbeat() {
  setInterval(() => {
    updatePauseUI();
    if (state.paused || isQuietTimeNow()) return;

    // Salawat countdown
    salawatSecondsLeft -= 1;
    if (salawatSecondsLeft <= 0) {
      salawatSecondsLeft = Math.max(1, state.salawatMinutes) * 60;
      fireSalawatReminder(false);
    }

    // Rotating dhikr countdown
    if (state.rotatingEnabled) {
      rotatingSecondsLeft -= 1;
      if (rotatingSecondsLeft <= 0) {
        rotatingSecondsLeft = Math.max(1, state.rotatingMinutes) * 60;
        const list = rotatingList();
        rotatingIndex = (rotatingIndex + 1) % list.length;
        renderRotatingDhikr();
        if (state.rotatingSound) playTone(440, 0, 0.25, 0.08, 'sine');
      }
    }

    checkScheduledTimes();
    updateTimerUI();
  }, 1000);
}

/* ---------- Adhkar Rendering & Counter ---------- */
function getFilteredAdhkar(cat) {
  const all = allAdhkar();
  if (cat === 'favorites') return all.filter((i) => state.favorites.includes(i.id));
  if (cat === 'custom') return state.customAdhkar;
  return all.filter((i) => i.category === cat);
}

function renderAdhkarList() {
  document.querySelectorAll('.cat-chip[data-cat]').forEach((chip) => {
    chip.classList.toggle('active', chip.dataset.cat === currentCategory);
  });
  const listEl = document.getElementById('adhkar-list');
  const items = getFilteredAdhkar(currentCategory);

  if (!items.length) {
    listEl.innerHTML = `
      <div class="empty-state">
        <p>${currentCategory === 'favorites' ? 'لا توجد أذكار في المفضلة بعد. اضغط على النجمة بجانب أي ذكر لحفظه هنا.' : 'لم تضف أي أذكار بعد. اضغط «+ إضافة ذكر» لتضيف أذكارك الخاصة.'}</p>
        <button id="empty-add-btn" class="subtle-btn primary" type="button">+ إضافة ذكر جديد</button>
      </div>
    `;
    const btn = document.getElementById('empty-add-btn');
    if (btn) btn.addEventListener('click', openAddDhikrModal);
    document.getElementById('adhkar-progress-label').textContent = '0 ذكر';
    return;
  }

  let completedCount = 0;
  listEl.innerHTML = items.map((item) => {
    const target = Math.max(1, Number(item.count) || 1);
    const done = Math.min(target, state.progress[item.id] || 0);
    const remaining = target - done;
    const isDone = remaining === 0;
    if (isDone) completedCount += 1;
    const pct = Math.round((done / target) * 100);
    const isFav = state.favorites.includes(item.id);
    const isCustom = state.customAdhkar.some((c) => c.id === item.id);

    return `
      <article class="dhikr-card ${isDone ? 'done' : ''}" data-dhikr-id="${escapeHtml(item.id)}">
        <div class="dhikr-card-bar" style="width:${pct}%"></div>
        <p class="dhikr-text">${escapeHtml(item.text)}</p>
        ${item.virtue ? `<p class="dhikr-virtue">${escapeHtml(item.virtue)}</p>` : ''}
        <div class="dhikr-footer">
          <button class="counter-pill" data-action="count" type="button">
            ${isDone ? 'تم بحمد الله ✓' : `متبقي ${remaining} من ${target}`}
          </button>
          <div class="dhikr-actions">
            <button class="mini-icon-btn ${isFav ? 'fav-active' : ''}" data-action="fav" title="مفضلة" aria-label="إضافة للمفضلة" type="button">
              ${isFav ? '★' : '☆'}
            </button>
            <button class="mini-icon-btn" data-action="copy" title="نسخ" aria-label="نسخ النص" type="button">⧉</button>
            ${dhikrAudioSrc(item) ? `<button class="mini-icon-btn" data-action="play-audio" title="سماع الذكر" aria-label="سماع الذكر" type="button">♪</button>` : ''}
            ${isCustom ? '<button class="mini-icon-btn danger" data-action="delete" title="حذف" aria-label="حذف الذكر" type="button">✕</button>' : ''}
          </div>
        </div>
      </article>
    `;
  }).join('');

  document.getElementById('adhkar-progress-label').textContent = `أنجزت ${completedCount} من ${items.length} — اضغط على البطاقة للعد`;
}

function handleDhikrAction(id, action) {
  const item = allAdhkar().find((i) => i.id === id);
  if (!item) return;

  if (action === 'fav') {
    if (state.favorites.includes(id)) {
      state.favorites = state.favorites.filter((x) => x !== id);
    } else {
      state.favorites.push(id);
    }
    saveState();
    renderAdhkarList();
    return;
  }

  if (action === 'play-audio') {
    const src = dhikrAudioSrc(item);
    if (!src) {
      showToast('لا يوجد تسجيل بعد', 'لسه ما اتضافتش تسجيلات صوتية للأذكار.');
      return;
    }
    playAudioFile(src);
    return;
  }

  if (action === 'copy') {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(item.text).catch(() => {});
    }
    showToast('تم النسخ', 'تم نسخ الذكر بنجاح.');
    return;
  }

  if (action === 'delete') {
    state.customAdhkar = state.customAdhkar.filter((c) => c.id !== id);
    state.favorites = state.favorites.filter((f) => f !== id);
    delete state.progress[id];
    saveState();
    renderAdhkarList();
    populateTasbihSelect();
    showToast('تم الحذف', 'تم حذف الذكر من قائمتك.');
    return;
  }

  // Count tap
  const target = Math.max(1, Number(item.count) || 1);
  const curr = state.progress[id] || 0;
  if (curr < target) {
    state.progress[id] = curr + 1;
    state.stats.adhkarToday += 1;
    if (item.text.includes('صَلِّ') || item.text.includes('صلِّ')) {
      state.stats.salawatToday += 1;
    }
    playTapTick();
    haptic(curr + 1 === target ? 35 : 14);
    saveState();
    updateStatsUI();
    renderAdhkarList();
  }
}

/* ---------- Tasbih ---------- */
function populateTasbihSelect() {
  const sel = document.getElementById('tasbih-select');
  const presets = [
    'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ',
    'اللَّهُمَّ اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ وَالْمُؤْمِنَاتِ وَالْمُسْلِمِينَ وَالْمُسْلِمَاتِ الأَحْيَاءِ مِنْهُمْ وَالأَمْوَاتِ يَوْمَ يَقُومُ الْحِسَابُ',
    'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    'الْحَمْدُ لِلَّهِ',
    'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ',
    'اللَّهُ أَكْبَرُ',
    'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ وَأَتُوبُ إِلَيْهِ'
  ];
  const customs = state.customAdhkar.map((c) => c.text);
  const options = [...new Set([state.tasbihPhrase, ...presets, ...customs])];
  sel.innerHTML = options.map((t) => `<option value="${escapeHtml(t)}" ${t === state.tasbihPhrase ? 'selected' : ''}>${escapeHtml(t.length > 48 ? t.slice(0, 48) + '…' : t)}</option>`).join('');
  updateTasbihUI();
}

function updateTasbihUI() {
  document.getElementById('tasbih-phrase').textContent = state.tasbihPhrase;
  document.getElementById('tasbih-count').textContent = String(state.tasbihCount);
  document.getElementById('tasbih-goal-label').textContent = state.tasbihGoal > 0 ? `من ${state.tasbihGoal}` : 'تسبيح مفتوح';
  document.getElementById('tasbih-total-label').textContent = `إجمالي تسبيحات الجلسة: ${state.tasbihSessionTotal}`;
  document.getElementById('tasbih-sound-toggle').textContent = `نقرة صوتية: ${state.tasbihSound ? 'مفعّلة' : 'صامتة'}`;
  const ring = document.getElementById('tasbih-ring');
  const circ = 615.75;
  const pct = state.tasbihGoal > 0 ? Math.min(1, (state.tasbihCount % state.tasbihGoal || (state.tasbihCount > 0 ? state.tasbihGoal : 0)) / state.tasbihGoal) : 0.35;
  ring.style.strokeDashoffset = String(circ * (1 - pct));
  document.querySelectorAll('[data-tasbih-goal]').forEach((b) => {
    b.classList.toggle('active', Number(b.dataset.tasbihGoal) === state.tasbihGoal);
  });
}

/* ---------- Voices Rendering ---------- */
function renderVoices() {
  const salawatEl = document.getElementById('salawat-voice-list');
  if (salawatEl) {
    const v = SALAWAT_VOICE;
    salawatEl.innerHTML = `
    <div class="voice-item ${state.selectedVoiceId === v.id ? 'selected' : ''}">
      <div class="voice-info" data-pick-voice="${v.id}">
        <p class="voice-name">${escapeHtml(v.name)}</p>
        <p class="voice-desc">${escapeHtml(v.desc)}</p>
      </div>
      <div class="voice-btns">
        <button class="subtle-btn" data-preview-voice="${v.id}" type="button">سماع</button>
        <button class="subtle-btn ${state.selectedVoiceId === v.id ? 'primary' : ''}" data-pick-voice="${v.id}" type="button">${state.selectedVoiceId === v.id ? 'مُختار ✓' : 'اختيار'}</button>
      </div>
    </div>`;
  }

  const reciterEl = document.getElementById('reciter-voices-list');
  if (reciterEl) {
    reciterEl.innerHTML = RECITER_VOICES.map((v) => `
    <div class="voice-item ${state.selectedVoiceId === v.id ? 'selected' : ''}">
      <div class="voice-info" data-pick-voice="${v.id}">
        <p class="voice-name">${escapeHtml(v.name)}</p>
        <p class="voice-desc">${escapeHtml(v.desc)}</p>
      </div>
      <div class="voice-btns">
        <button class="subtle-btn" data-preview-voice="${v.id}" type="button">سماع</button>
        <button class="subtle-btn ${state.selectedVoiceId === v.id ? 'primary' : ''}" data-pick-voice="${v.id}" type="button">${state.selectedVoiceId === v.id ? 'مُختار ✓' : 'اختيار'}</button>
      </div>
    </div>
  `).join('');
  }

  const builtinEl = document.getElementById('builtin-voices-list');
  builtinEl.innerHTML = BUILTIN_VOICES.map((v) => `
    <div class="voice-item ${state.selectedVoiceId === v.id ? 'selected' : ''}">
      <div class="voice-info" data-pick-voice="${v.id}">
        <p class="voice-name">${escapeHtml(v.name)}</p>
        <p class="voice-desc">${escapeHtml(v.desc)}</p>
      </div>
      <div class="voice-btns">
        <button class="subtle-btn" data-preview-voice="${v.id}" type="button">سماع</button>
        <button class="subtle-btn ${state.selectedVoiceId === v.id ? 'primary' : ''}" data-pick-voice="${v.id}" type="button">${state.selectedVoiceId === v.id ? 'مُختار ✓' : 'اختيار'}</button>
      </div>
    </div>
  `).join('');

  const customEl = document.getElementById('custom-voices-list');
  if (!customVoices.length) {
    customEl.innerHTML = '<p class="card-meta" style="margin:0 0 8px;">لم تقم بإضافة تسجيل صوتي خاص بعد.</p>';
    return;
  }
  customEl.innerHTML = customVoices.map((v) => `
    <div class="voice-item ${state.selectedVoiceId === v.id ? 'selected' : ''}">
      <div class="voice-info" data-pick-voice="${v.id}">
        <p class="voice-name">${escapeHtml(v.name)}</p>
        <p class="voice-desc">ملف صوتي محفوظ محلياً على جهازك</p>
      </div>
      <div class="voice-btns">
        <button class="subtle-btn" data-preview-voice="${v.id}" type="button">سماع</button>
        <button class="subtle-btn ${state.selectedVoiceId === v.id ? 'primary' : ''}" data-pick-voice="${v.id}" type="button">${state.selectedVoiceId === v.id ? 'مُختار ✓' : 'اختيار'}</button>
        <button class="mini-icon-btn danger" data-delete-voice="${v.id}" type="button" title="حذف">✕</button>
      </div>
    </div>
  `).join('');
}

/* ---------- Modal: Add Custom Dhikr ---------- */
function openAddDhikrModal(defaultCat) {
  const modal = document.getElementById('dhikr-modal');
  const catSelect = document.getElementById('dhikr-cat-input');
  if (defaultCat && ['morning', 'evening', 'sleep', 'dua', 'rotating'].includes(defaultCat)) {
    catSelect.value = defaultCat;
  }
  modal.classList.add('open');
  setTimeout(() => document.getElementById('dhikr-text-input').focus(), 100);
}

function closeAddDhikrModal() {
  document.getElementById('dhikr-modal').classList.remove('open');
}

/* ---------- Settings Sync ---------- */
function syncSettingsUI() {
  document.getElementById('salawat-minutes-input').value = String(state.salawatMinutes);
  document.getElementById('rotating-minutes-input').value = String(state.rotatingMinutes);
  document.getElementById('rotating-enabled-toggle').checked = state.rotatingEnabled;
  document.getElementById('rotating-sound-toggle').checked = state.rotatingSound;
  document.getElementById('morning-time-input').value = state.morningTime;
  document.getElementById('evening-time-input').value = state.eveningTime;
  document.getElementById('sleep-time-input').value = state.sleepTime;
  document.getElementById('quiet-enabled-toggle').checked = state.quietEnabled;
  document.getElementById('quiet-start-input').value = state.quietStart;
  document.getElementById('quiet-end-input').value = state.quietEnd;
  document.getElementById('volume-slider').value = String(Math.round(state.volume * 100));
  document.getElementById('volume-val').textContent = `${Math.round(state.volume * 100)}%`;

  document.querySelectorAll('.pill-btn[data-salawat-min]').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.salawatMin) === state.salawatMinutes);
  });
  const isPreset = [5, 10, 15, 30].includes(state.salawatMinutes);
  document.getElementById('custom-interval-pill').classList.toggle('active', !isPreset);

  updateNotifStatus();
}

function updateNotifStatus() {
  const txt = document.getElementById('notif-status-text');
  const btn = document.getElementById('enable-notif-btn');
  if (!('Notification' in window)) {
    txt.textContent = 'المتصفح لا يدعم الإشعارات هنا';
    btn.disabled = true;
    btn.style.opacity = '0.5';
  } else if (Notification.permission === 'granted') {
    txt.textContent = 'الإشعارات مفعّلة بنجاح ✓';
    btn.textContent = 'مفعّلة ✓';
  } else if (Notification.permission === 'denied') {
    txt.textContent = 'مرفوضة من إعدادات المتصفح';
    btn.textContent = 'تحقق من الإعدادات';
  } else {
    txt.textContent = 'اضغط للسماح بإرسال إشعارات الذكر';
    btn.textContent = 'تفعيل الإشعارات';
  }
}

/* ---------- Events ---------- */
function bindEvents() {
  // Bottom Nav
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Header theme cycle & pause
  document.getElementById('theme-cycle-btn').addEventListener('click', () => {
    const idx = (THEMES.indexOf(state.theme) + 1) % THEMES.length;
    applyTheme(THEMES[idx]);
  });

  document.getElementById('pause-toggle-btn').addEventListener('click', () => {
    state.paused = !state.paused;
    saveState();
    updatePauseUI();
  });

  document.getElementById('resume-banner-btn').addEventListener('click', () => {
    if (state.paused) {
      state.paused = false;
    } else if (isQuietTimeNow()) {
      state.quietEnabled = false;
      document.getElementById('quiet-enabled-toggle').checked = false;
      showToast('تم تشغيل التذكيرات', 'تم إيقاف وضع الهدوء مؤقتاً لتعمل التذكيرات الآن.');
    }
    saveState();
    updatePauseUI();
  });

  // Hero Salawat
  document.getElementById('salawat-now-btn').addEventListener('click', () => {
    playAudioFile(SALAWAT_VOICE.file);
    state.stats.salawatToday += 1;
    state.stats.adhkarToday += 1;
    salawatSecondsLeft = Math.max(1, state.salawatMinutes) * 60;
    playTapTick();
    haptic(20);
    saveState();
    updateStatsUI();
    updateTimerUI();
    showToast('تقبل الله منك', 'اللَّهُمَّ صَلِّ وَسَلِّمْ وَبَارِكْ عَلَى نَبِيِّنَا مُحَمَّدٍ');
  });

  document.getElementById('salawat-test-sound-btn').addEventListener('click', () => fireSalawatReminder(true));
  document.getElementById('active-voice-chip').addEventListener('click', () => switchTab('voices'));

  document.querySelectorAll('.pill-btn[data-salawat-min]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.salawatMinutes = Number(btn.dataset.salawatMin);
      salawatSecondsLeft = state.salawatMinutes * 60;
      saveState();
      syncSettingsUI();
      updateTimerUI();
    });
  });

  document.getElementById('custom-interval-pill').addEventListener('click', () => {
    switchTab('settings');
    document.getElementById('salawat-minutes-input').focus();
  });

  // Rotating Dhikr
  document.getElementById('rotating-next-btn').addEventListener('click', () => {
    const list = rotatingList();
    rotatingIndex = (rotatingIndex + 1) % list.length;
    rotatingSecondsLeft = Math.max(1, state.rotatingMinutes) * 60;
    renderRotatingDhikr();
    updateTimerUI();
  });

  document.getElementById('rotating-amen-btn').addEventListener('click', () => {
    state.stats.adhkarToday += 1;
    playTapTick();
    haptic(15);
    saveState();
    updateStatsUI();
    showToast('بارك الله فيك', 'تم تسجيل الذكر في عداد اليوم.');
  });

  document.getElementById('rotating-add-btn').addEventListener('click', () => openAddDhikrModal('rotating'));

  // Quick shortcuts
  document.querySelectorAll('[data-jump-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentCategory = btn.dataset.jumpCat;
      switchTab('adhkar');
    });
  });

  // Adhkar tab
  document.querySelectorAll('.cat-chip[data-cat]').forEach((chip) => {
    chip.addEventListener('click', () => {
      currentCategory = chip.dataset.cat;
      renderAdhkarList();
    });
  });

  document.getElementById('adhkar-list').addEventListener('click', (e) => {
    const card = e.target.closest('.dhikr-card');
    if (!card) return;
    const id = card.dataset.dhikrId;
    const actionBtn = e.target.closest('[data-action]');
    const action = actionBtn ? actionBtn.dataset.action : 'count';
    handleDhikrAction(id, action);
  });

  document.getElementById('reset-cat-btn').addEventListener('click', () => {
    getFilteredAdhkar(currentCategory).forEach((i) => delete state.progress[i.id]);
    saveState();
    renderAdhkarList();
  });

  document.getElementById('open-add-dhikr-btn').addEventListener('click', () => openAddDhikrModal(currentCategory));
  document.getElementById('settings-add-dhikr-btn').addEventListener('click', () => openAddDhikrModal('rotating'));
  document.getElementById('close-dhikr-modal').addEventListener('click', closeAddDhikrModal);
  document.getElementById('dhikr-modal').addEventListener('click', (e) => {
    if (e.target.id === 'dhikr-modal') closeAddDhikrModal();
  });

  document.getElementById('dhikr-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const text = document.getElementById('dhikr-text-input').value.trim();
    const category = document.getElementById('dhikr-cat-input').value;
    const count = Math.max(1, Number(document.getElementById('dhikr-count-input').value) || 1);
    const virtue = document.getElementById('dhikr-virtue-input').value.trim();
    if (!text) return;
    const newItem = {
      id: `usr-${Date.now()}`,
      category,
      text,
      count,
      virtue,
      audio: null
    };
    state.customAdhkar.unshift(newItem);
    saveState();
    document.getElementById('dhikr-form').reset();
    document.getElementById('dhikr-count-input').value = '3';
    closeAddDhikrModal();
    currentCategory = category === 'rotating' ? 'rotating' : category;
    renderRotatingDhikr();
    renderAdhkarList();
    populateTasbihSelect();
    showToast('تم حفظ الذكر ✓', `أُضيف إلى «${categoryName(category)}».`);
  });

  // Tasbih
  document.getElementById('tasbih-select').addEventListener('change', (e) => {
    state.tasbihPhrase = e.target.value;
    state.tasbihCount = 0;
    saveState();
    updateTasbihUI();
  });

  document.querySelectorAll('[data-tasbih-goal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.tasbihGoal = Number(btn.dataset.tasbihGoal);
      saveState();
      updateTasbihUI();
    });
  });

  document.getElementById('tasbih-tap-btn').addEventListener('click', () => {
    state.tasbihCount += 1;
    state.tasbihSessionTotal += 1;
    state.stats.adhkarToday += 1;
    if (state.tasbihPhrase.includes('صَلِّ') || state.tasbihPhrase.includes('صلِّ')) {
      state.stats.salawatToday += 1;
    }
    playTapTick();
    if (state.tasbihGoal > 0 && state.tasbihCount % state.tasbihGoal === 0) {
      haptic(45);
      showToast('أتممت الورد ✓', `ما شاء الله، أتممت ${state.tasbihCount} تسبيحة.`);
    } else {
      haptic(12);
    }
    saveState();
    updateStatsUI();
    updateTasbihUI();
  });

  document.getElementById('tasbih-reset-btn').addEventListener('click', () => {
    state.tasbihCount = 0;
    saveState();
    updateTasbihUI();
  });

  document.getElementById('tasbih-sound-toggle').addEventListener('click', () => {
    state.tasbihSound = !state.tasbihSound;
    saveState();
    updateTasbihUI();
  });

  // Voices
  document.getElementById('tab-voices').addEventListener('click', async (e) => {
    const preview = e.target.closest('[data-preview-voice]');
    if (preview) {
      playVoiceById(preview.dataset.previewVoice);
      return;
    }
    const pick = e.target.closest('[data-pick-voice]');
    if (pick) {
      state.selectedVoiceId = pick.dataset.pickVoice;
      saveState();
      renderVoices();
      updateActiveVoiceChip();
      playVoiceById(state.selectedVoiceId);
      return;
    }
    const del = e.target.closest('[data-delete-voice]');
    if (del) {
      const id = del.dataset.deleteVoice;
      await deleteCustomVoice(id);
      if (window.AndroidBridge && typeof window.AndroidBridge.deleteCustomAudio === 'function') {
        try { window.AndroidBridge.deleteCustomAudio(id); } catch {}
      }
      if (state.selectedVoiceId === id) state.selectedVoiceId = SALAWAT_VOICE.id;
      customVoices = customVoices.filter((v) => v.id !== id);
      saveState();
      renderVoices();
      updateActiveVoiceChip();
      showToast('تم الحذف', 'تم إزالة الملف الصوتي من الجهاز.');
    }
  });

  document.getElementById('test-reminder-btn').addEventListener('click', () => {
    if (window.AndroidBridge && typeof window.AndroidBridge.testNativeNotification === 'function') {
      window.AndroidBridge.testNativeNotification(
        'صلِّ على محمد ﷺ',
        'اللَّهُمَّ صَلِّ وَسَلِّمْ وَبَارِكْ عَلَى نَبِيِّنَا مُحَمَّدٍ'
      );
      showToast('تم إرسال تنبيه أندرويد', 'سيظهر الإشعار مع الصوت المختار كما يعمل والموبايل مقفول.');
    } else {
      fireSalawatReminder(false);
    }
  });

  document.getElementById('volume-slider').addEventListener('input', (e) => {
    const v = Number(e.target.value);
    state.volume = v / 100;
    document.getElementById('volume-val').textContent = `${v}%`;
    saveState();
  });

  document.getElementById('voice-file-input').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const rawName = document.getElementById('custom-voice-name').value.trim();
    const label = rawName || file.name.replace(/\.[^.]+$/, '');
    const entry = {
      id: `cv-${Date.now()}`,
      name: label,
      type: file.type,
      blob: file
    };
    try {
      await saveCustomVoice(entry);
      if (window.AndroidBridge && typeof window.AndroidBridge.saveCustomAudio === 'function') {
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result || '');
          const b64 = result.includes(',') ? result.split(',')[1] : result;
          try { window.AndroidBridge.saveCustomAudio(entry.id, label, b64); } catch {}
          syncAndroidBridge();
        };
        reader.readAsDataURL(file);
      }
      customVoices.push(entry);
      state.selectedVoiceId = entry.id;
      saveState();
      renderVoices();
      updateActiveVoiceChip();
      document.getElementById('custom-voice-name').value = '';
      showToast('تمت إضافة الصوت ✓', `سيتم تشغيل «${label}» في التذكيرات وحتى والموبايل مقفول.`);
    } catch {
      showToast('تعذّر الحفظ', 'تأكد من مساحة المتصفح أو جرّب ملفاً أصغر حجماً.');
    }
    e.target.value = '';
  });

  // Settings
  document.querySelectorAll('[data-theme-pick]').forEach((btn) => {
    btn.addEventListener('click', () => applyTheme(btn.dataset.themePick));
  });

  document.querySelectorAll('.font-size-btn').forEach((btn) => {
    btn.addEventListener('click', () => applyFontScale(btn.dataset.font));
  });

  document.getElementById('salawat-minutes-input').addEventListener('change', (e) => {
    state.salawatMinutes = Math.max(1, Math.min(180, Number(e.target.value) || 10));
    salawatSecondsLeft = state.salawatMinutes * 60;
    saveState();
    syncSettingsUI();
    updateTimerUI();
  });

  document.getElementById('rotating-minutes-input').addEventListener('change', (e) => {
    state.rotatingMinutes = Math.max(1, Math.min(60, Number(e.target.value) || 1));
    rotatingSecondsLeft = state.rotatingMinutes * 60;
    saveState();
    updateTimerUI();
  });

  document.getElementById('rotating-enabled-toggle').addEventListener('change', (e) => {
    state.rotatingEnabled = e.target.checked;
    saveState();
    updateTimerUI();
  });

  document.getElementById('rotating-sound-toggle').addEventListener('change', (e) => {
    state.rotatingSound = e.target.checked;
    saveState();
  });

  document.getElementById('morning-time-input').addEventListener('change', (e) => {
    state.morningTime = e.target.value || '06:00';
    saveState();
    updateStatsUI();
  });

  document.getElementById('evening-time-input').addEventListener('change', (e) => {
    state.eveningTime = e.target.value || '17:00';
    saveState();
    updateStatsUI();
  });

  document.getElementById('sleep-time-input').addEventListener('change', (e) => {
    state.sleepTime = e.target.value || '22:30';
    saveState();
    updateStatsUI();
  });

  document.getElementById('quiet-enabled-toggle').addEventListener('change', (e) => {
    state.quietEnabled = e.target.checked;
    saveState();
    updatePauseUI();
  });

  document.getElementById('quiet-start-input').addEventListener('change', (e) => {
    state.quietStart = e.target.value || '23:30';
    saveState();
    updatePauseUI();
  });

  document.getElementById('quiet-end-input').addEventListener('change', (e) => {
    state.quietEnd = e.target.value || '05:30';
    saveState();
    updatePauseUI();
  });

  document.getElementById('enable-notif-btn').addEventListener('click', async () => {
    if (!('Notification' in window)) return;
    try {
      await Notification.requestPermission();
      updateNotifStatus();
      if (Notification.permission === 'granted') {
        sendSystemNotification('صلِّ عليه ﷺ', 'تم تفعيل الإشعارات بنجاح!');
      }
    } catch {
      updateNotifStatus();
    }
  });

  // JSON Export & Import
  document.getElementById('export-json-btn').addEventListener('click', () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      adhkar: state.customAdhkar.length ? state.customAdhkar : allAdhkar()
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'adhkar-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('تم التصدير', 'تم تنزيل ملف الأذكار adhkar-backup.json');
  });

  document.getElementById('import-json-input').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const list = Array.isArray(data) ? data : (Array.isArray(data.adhkar) ? data.adhkar : []);
      let added = 0;
      list.forEach((raw) => {
        if (raw && typeof raw.text === 'string' && raw.text.trim()) {
          state.customAdhkar.unshift({
            id: `imp-${Date.now()}-${added}`,
            category: ['morning', 'evening', 'sleep', 'dua', 'rotating'].includes(raw.category) ? raw.category : 'rotating',
            text: raw.text.trim(),
            count: Math.max(1, Number(raw.count) || 1),
            virtue: typeof raw.virtue === 'string' ? raw.virtue.trim() : ''
          });
          added += 1;
        }
      });
      saveState();
      renderAdhkarList();
      renderRotatingDhikr();
      populateTasbihSelect();
      showToast('تم الاستيراد ✓', `تمت إضافة ${added} ذكر بنجاح إلى قائمتك.`);
    } catch {
      showToast('خطأ في الملف', 'تأكد أن الملف بصيغة JSON صحيحة.');
    }
    e.target.value = '';
  });
}

/* ---------- Init ---------- */
async function init() {
  applyTheme(state.theme);
  applyFontScale(state.fontScale);
  updateGreeting();
  syncSettingsUI();
  updateStatsUI();
  updatePauseUI();
  updateTimerUI();
  renderVoices();
  updateActiveVoiceChip();
  renderAdhkarList();
  populateTasbihSelect();
  bindEvents();

  // Load external adhkar-data.json if served over HTTP(S)
  if (location.protocol.startsWith('http')) {
    try {
      const res = await fetch('./adhkar-data.json');
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.adhkar) && json.adhkar.length) {
          baseAdhkar = json.adhkar;
          renderRotatingDhikr();
          renderAdhkarList();
          populateTasbihSelect();
        }
      }
    } catch {
      // keep fallback adhkar
    }
  }

  // Register Service Worker for offline PWA install
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

function setupAndroidCard() {
  const card = document.getElementById('android-bg-card');
  if (!card || !window.AndroidBridge) return;
  card.style.display = 'block';

  const refresh = () => {
    try {
      const s = JSON.parse(window.AndroidBridge.getAppStatus() || '{}');
      document.getElementById('android-battery-status').textContent = s.batteryUnrestricted
        ? 'مفعّل — يعمل بثبات في الخلفية ✓'
        : 'اضغط للسماح بالعمل والشاشة مقفولة';
      document.getElementById('android-exact-status').textContent = s.exactAlarms
        ? 'مفعّل — التذكير دقيق بالدقيقة ✓'
        : 'اضغط للسماح بالمنبهات الدقيقة';
      document.getElementById('android-notif-status').textContent = s.notifications
        ? 'مفعّلة بنجاح ✓'
        : 'غير مفعّلة — اضغط للسماح بالإشعارات';
    } catch {}
  };

  document.getElementById('android-battery-btn').addEventListener('click', () => {
    window.AndroidBridge.openBatterySettings();
    setTimeout(refresh, 1500);
  });
  document.getElementById('android-exact-btn').addEventListener('click', () => {
    window.AndroidBridge.openExactAlarmSettings();
    setTimeout(refresh, 1500);
  });
  document.getElementById('android-notif-btn').addEventListener('click', () => {
    window.AndroidBridge.openNotificationSettings();
    setTimeout(refresh, 1500);
  });
  window.addEventListener('focus', refresh);
  refresh();
}

  loadCustomVoices();
  setupAndroidCard();
  syncAndroidBridge();
  startHeartbeat();
}

document.addEventListener('DOMContentLoaded', init);
