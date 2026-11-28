// Panchayat ki PathShaala — categories and video lessons.
// Only the YouTube id/link is stored; the player builds the privacy-friendly embed URL from it.
// Demo ids below are real YouTube videos used only to test the player. Replace with Samvad's own videos.
// Shape (for a future backend): { id, category, youtubeId, order, minutes,
//   title:{hi,en}, description:{hi,en}, level:{hi,en} }

export const pathshaalaCategories = [
  {
    id: "basics",
    name: { hi: "बुनियाद", en: "Basics" },
    blurb: { hi: "पंचायती राज क्या है और यह कैसे काम करता है।", en: "What Panchayati Raj is and how it works." },
  },
  {
    id: "gram-sabha",
    name: { hi: "ग्राम सभा", en: "Gram Sabha" },
    blurb: { hi: "गाँव की सभा, उसकी बैठक और निर्णय।", en: "The village assembly, its meetings and decisions." },
  },
  {
    id: "rights",
    name: { hi: "अधिकार और कानून", en: "Rights & law" },
    blurb: { hi: "संवैधानिक प्रावधान और नागरिकों के अधिकार।", en: "Constitutional provisions and citizens' rights." },
  },
  {
    id: "participation",
    name: { hi: "भागीदारी", en: "Participation" },
    blurb: { hi: "गाँव के स्तर पर सक्रिय भागीदारी कैसे हो।", en: "How to take an active part at the village level." },
  },
];

export const pathshaalaVideos = [
  {
    id: "panchayati-raj-intro",
    category: "basics",
    youtubeId: "sThSMuxdlZY",
    order: 1,
    minutes: 14,
    level: { hi: "शुरुआती", en: "Beginner" },
    title: { hi: "पंचायती राज की शुरुआत", en: "Introduction to Panchayati Raj" },
    description: {
      hi: "73वाँ संवैधानिक संशोधन, तीन स्तरों की व्यवस्था और ग्राम पंचायत की भूमिका का सरल परिचय।",
      en: "A simple introduction to the 73rd Amendment, the three-tier structure and the role of the gram panchayat.",
    },
  },
  {
    id: "part-9-constitution",
    category: "basics",
    youtubeId: "ErwUsgv5ta4",
    order: 2,
    minutes: 18,
    level: { hi: "मध्यम", en: "Intermediate" },
    title: { hi: "संविधान का भाग 9", en: "Part IX of the Constitution" },
    description: {
      hi: "संविधान के भाग 9 को पढ़ना और समझना — पंचायत राज से जुड़े मुख्य प्रावधान।",
      en: "Reading and understanding Part IX of the Constitution — the key provisions on Panchayat Raj.",
    },
  },
  {
    id: "gram-sabha-explained",
    category: "gram-sabha",
    youtubeId: "DhT2GfApeVg",
    order: 1,
    minutes: 11,
    level: { hi: "शुरुआती", en: "Beginner" },
    title: { hi: "ग्राम सभा को समझें", en: "Understanding the Gram Sabha" },
    description: {
      hi: "ग्राम सभा क्या है, इसका महत्व और स्थानीय लोकतंत्र में इसकी भूमिका।",
      en: "What the Gram Sabha is, why it matters and its role in local democracy.",
    },
  },
  {
    id: "gram-sabha-tutorial-hi",
    category: "gram-sabha",
    youtubeId: "Yj5yddWBOyI",
    order: 2,
    minutes: 9,
    level: { hi: "शुरुआती", en: "Beginner" },
    title: { hi: "ग्राम सभा — हिंदी में प्रशिक्षण", en: "Gram Sabha — tutorial in Hindi" },
    description: {
      hi: "सामुदायिक संगठनों के साथ काम करने वालों के लिए ग्राम सभा का व्यावहारिक परिचय।",
      en: "A practical introduction to the Gram Sabha for people working with community organisations.",
    },
  },
  {
    id: "articles-243-to-243-o",
    category: "rights",
    youtubeId: "VspEPCnzzRM",
    order: 1,
    minutes: 16,
    level: { hi: "मध्यम", en: "Intermediate" },
    title: { hi: "अनुच्छेद 243 से 243ओ", en: "Articles 243 to 243-O" },
    description: {
      hi: "पंचायत राज और ग्राम सभा से जुड़े अनुच्छेदों की व्याख्या और उनका व्यावहारिक अर्थ।",
      en: "An explanation of the Articles linked to Panchayat Raj and the Gram Sabha, and what they mean in practice.",
    },
  },
  {
    id: "class-6-civics",
    category: "participation",
    youtubeId: "Ad70_cCRQ2k",
    order: 1,
    minutes: 12,
    level: { hi: "शुरुआती", en: "Beginner" },
    title: { hi: "पंचायत राज: कक्षा 6 नागरिक शास्त्र", en: "Panchayat Raj: Class 6 Civics" },
    description: {
      hi: "ग्राम सभा और ग्राम पंचायत साथ मिलकर निर्णय कैसे लेते हैं — स्कूल के स्तर पर समझाने वाला पाठ।",
      en: "How the Gram Sabha and Gram Panchayat decide together — a lesson explained at school level.",
    },
  },
  {
    id: "panchayati-raj-hindi",
    category: "participation",
    youtubeId: "WRMw396aUOU",
    order: 2,
    minutes: 10,
    level: { hi: "शुरुआती", en: "Beginner" },
    title: { hi: "पंचायती राज व्यवस्था", en: "The Panchayati Raj system" },
    description: {
      hi: "पंचायती राज व्यवस्था का संक्षिप्त और स्पष्ट विवरण, हिंदी में।",
      en: "A short and clear overview of the Panchayati Raj system, in Hindi.",
    },
  },
];

export function getPathshaalaCategory(id) {
  return pathshaalaCategories.find((c) => c.id === id) ?? pathshaalaCategories[0];
}

export function videosByCategory(categoryId) {
  return pathshaalaVideos
    .filter((v) => v.category === categoryId)
    .sort((a, b) => a.order - b.order);
}
