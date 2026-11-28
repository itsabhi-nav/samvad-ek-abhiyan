// Client-provided initiative: Parliament and the Parliamentary System (English + Hindi).
// Shape (for a future backend): { slug, category, year, image, position,
//   title:{hi,en}, excerpt:{hi,en}, body:{hi:[...],en:[...]}, facts:[{l:{hi,en},v:{hi,en}}],
//   document:{hi:{label,href},en:{label,href}} }

export const initiativeCategories = [
  {
    id: "advocacy",
    name: { hi: "नीति और वकालत", en: "Policy & advocacy" },
    blurb: { hi: "संसदीय लोकतंत्र और स्थानीय शासन के लिए आवाज़।", en: "A voice for parliamentary democracy and local government." },
  },
  {
    id: "digital",
    name: { hi: "डिजिटल और आजीविका", en: "Digital & livelihood" },
    blurb: { hi: "गाँव में तकनीक, शिक्षा और आजीविका के केंद्र।", en: "Technology, education and livelihood centres in villages." },
  },
];

export const initiatives = [
  {
    slug: "pridip-digital-panchayat",
    category: "digital",
    year: 2026,
    image: "/images/initiatives/pridip-e-agriculture.jpg",
    position: "50% 45%",
    title: { hi: "पंचायती राज डिज़िटल इंफ्रास्ट्रक्चर प्रोग्राम", en: "Digital Panchayat Infrastructure (PRIDIP)" },
    excerpt: {
      hi: "ग्रामीण विकास की ओर डिजिटल समृद्धि का कदम — गाँव में शिक्षा, स्वास्थ्य, आजीविका और सेवाओं के केंद्र।",
      en: "A step towards digital prosperity for rural development — centres for education, health, livelihood and services in every village.",
    },
    body: {
      hi: [
        "पंचायती राज डिज़िटल इंफ्रास्ट्रक्चर प्रोग्राम (PRIDIP) अखिल भारतीय पंचायत परिषद द्वारा प्रारंभ और प्रस्तावित कार्यक्रम है। परिषद की स्थापना 1958 में बलवंत राय मेहता और जयप्रकाश नारायण जैसे विचारकों ने की थी। इस कार्यक्रम का उद्देश्य ग्रामीण विकास की दिशा में 'डिजिटल समृद्धि' की ओर एक ठोस कदम बढ़ाना है।",
        "ग्राम पंचायतों में ओरियंटेशन, सूचना, संचार, शिक्षा, प्रशिक्षण, पंजीकरण, प्रमाणपत्र, निष्पादन सहायता और डिजिटलीकरण सहायता जैसी गतिविधियाँ चलाई जाएँगी। भारत सरकार की कंपनी सेल द्वारा तैयार इंटरैक्टिव डिजिटल बोर्ड पर ये कार्यक्रम संचालित किए जाएँगे।",
        "प्रस्तावित केंद्रों में पंचायत भवन का समुचित उपयोग, ‘हमारा गाँव हमारा पुस्तकालय’ के तहत पुस्तकालय-वाचनालय सह ऑनलाइन क्लासरूम, टेलीमेडिसिन सह स्वास्थ्य जागरूकता एवं जाँच केंद्र, सूचना-संपर्क एवं समाधान केंद्र, महिलाओं के लिए आजीविका संवर्धन (तेल प्रसंस्करण इकाई), कॉमन सर्विस सेंटर, स्वशासन विकास एवं प्रशिक्षण केंद्र, ग्राम संसाधन एवं योजना केंद्र और खेलकूद-सांस्कृतिक केंद्र शामिल हैं।",
        "कार्यक्रम के नौ लक्ष्य हैं — डिजिटल, बीमित, वित्तीय साक्षर, CSC युक्त, CRS युक्त, ODF प्लस, पुस्तकालय-वाचनालय युक्त, BPL-मुक्त तथा गरीबी, भुखमरी और बेरोज़गारी-मुक्त गाँव। फंडिंग के चार स्रोत हैं — केंद्र की PMJY और RGSA योजनाएँ, राज्य सरकार के फंड, 15वें वित्त आयोग के माध्यम से स्थानीय स्वशासन को मिलने वाला फंड, और CSR तथा अन्य संगठनों का सहयोग।",
      ],
      en: [
        "The Panchayati Raj Digital Infrastructure Programme (PRIDIP) is initiated and proposed by the Akhil Bharatiya Panchayat Parishad, founded in 1958 by thinkers including Balwant Rai Mehta and Jayaprakash Narayan. The programme takes a concrete step towards digital prosperity for rural development.",
        "At the gram panchayat level it will run activities in orientation, information, communication, education, training, registration, certification, execution support and digitisation support. These will be delivered on interactive digital boards prepared with India's public-sector company, CSC.",
        "Proposed centres include effective use of Panchayat Bhavans; a library and reading room with an online classroom under Hamara Gaon Hamara Pustakalaya; telemedicine with health awareness and testing; an information, contact and resolution centre; livelihood enhancement for women through an oil-processing unit; a Common Service Centre; self-governance and training; a Village Resource and Planning Centre; and sports and cultural facilities.",
        "The programme sets nine goals — a digitally enabled, insured, financially literate, CSC-enabled, CRS-enabled, ODF Plus, library-enabled, BPL-free, and poverty-, hunger- and unemployment-free village. Funding is planned from central schemes such as PMJY and RGSA, state government funds, the local self-government share of the 15th Finance Commission, and CSR and other partners.",
      ],
    },
    gallery: [
      { src: "/images/initiatives/pridip-e-agriculture.jpg", caption: { hi: "ई-कृषि का प्रशिक्षण लेते किसान", en: "Farmers learning e-agriculture" } },
      { src: "/images/initiatives/pridip-panchayat-bhavan.jpg", caption: { hi: "पंचायत भवन का समुचित उपयोग", en: "A Panchayat Bhavan in use" } },
      { src: "/images/initiatives/pridip-library-centre.jpg", caption: { hi: "पुस्तकालय एवं शिक्षा केंद्र", en: "Library and education centre" } },
    ],
  },
  {
    slug: "sansad-aur-sansadiya-pranali",
    category: "advocacy",
    year: 2026,
    image: "/images/stock/village-road.jpg",
    position: "50% 45%",
    title: { hi: "संसद और संसदीय प्रणाली", en: "Parliament and the Parliamentary System" },
    excerpt: {
      hi: "संसदीय लोकतंत्र को मज़बूत करने के लिए संवैधानिक सुधारों और जनप्रतिनिधि–नागरिक संवाद की एक विस्तृत रूपरेखा।",
      en: "A detailed framework for constitutional reform and representative–citizen dialogue to strengthen parliamentary democracy.",
    },
    body: {
      hi: [
        "‘संसद और संसदीय प्रणाली’ संवाद की वह नीति रूपरेखा है जो भारतीय लोकतंत्र की सबसे बड़ी कमज़ोरी पर ध्यान केंद्रित करती है — विधायी सभाओं का कमज़ोर होना और कार्यपालिका का लगातार बढ़ना। दस्तावेज़ में बैठकों के घटते दिन, सदन में गंभीर बहस की कमी, विधेयकों की जल्दबाज़ी में पारिति और राष्ट्रीय मुद्दों का सदन तक न पहुँचना शामिल है।",
        "इसके केंद्रीय प्रस्ताव हैं — हर सत्र से लगभग पंद्रह दिन से एक महीने पहले सभी दल सार्वजनिक रूप से अपनी सत्र-एजेंडा घोषित करें; एक औपचारिक ‘जनप्रतिनिधि संवाद मंच’ स्थापित हो; सदन की कार्रवाई ग्राम सभा, वार्ड और स्थानीय स्तर पर उपलब्ध हो; और प्रतिनिधि के क्षेत्रवार प्रदर्शन का नियमित विवरण प्रकाशित हो। इससे जनता अपने प्रतिनिधि की उपस्थिति और सक्रियता देख सकेगी।",
        "दस्तावेज़ याचिका समितियों (जो 1922 से अस्तित्व में हैं) को पुनर्जीवित करने की वकालत करता है, ताकि जनहित के मामले अदालतों के बजाय सदन में सुने जाएँ। साथ ही चुनाव आयोग की ज़िम्मेदारी और राजनीतिक दलों की फंडिंग पर एक सर्वदलीय संसदीय समिति का नियंत्रण प्रस्तावित है।",
        "अंत में यह दस्तावेज़ याद दिलाता है कि संविधान के अनुच्छेद 81 के अनुसार चुनाव सांसदों के लिए होते हैं, किसी एक नेता के चेहरे के लिए नहीं। प्रधानमंत्री या मुख्यमंत्री सदन के ‘समानों में प्रथम’ हैं। मज़बूत सांसद ही मज़बूत सदन बनाते हैं — इसलिए अनुसंधान सहायता और ‘सांसद नीति कोष’ जैसे प्रावधान ज़रूरी हैं।",
      ],
      en: [
        "Parliament and the Parliamentary System is Samvad's policy framework on the biggest weakness of Indian democracy — the weakening of legislative assemblies and the steady expansion of the executive. It documents shrinking sittings, thin debate, bills passed in minutes, and national issues that never reach the floor.",
        "Its central proposals include a public session agenda from every party fifteen days to a month before a session; a formal Representative–Citizen Dialogue Platform; proceedings made available at the gram sabha, ward and local level; and regular constituency-wise reports on each representative's attendance and participation.",
        "The document argues for reviving Petitions Committees, which have existed since 1922, so that public-interest matters are heard in the House rather than only in the courts. It also proposes all-party parliamentary oversight of the Election Commission and transparent monitoring of political party funding.",
        "It closes with a reminder that under Article 81 elections are for Members of Parliament, not for a single leader's face. The Prime Minister and Chief Ministers are first among equals in the House. Strong MPs make a strong Parliament — which is why research support and an MP Policy Fund matter.",
      ],
    },
  },
];

export function getInitiative(slug) {
  return initiatives.find((x) => x.slug === slug);
}

export function getInitiativeCategory(id) {
  return initiativeCategories.find((c) => c.id === id) ?? initiativeCategories[0];
}

export function sortedInitiatives() {
  return [...initiatives].sort((a, b) => b.year - a.year);
}
