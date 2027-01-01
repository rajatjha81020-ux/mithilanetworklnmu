import type { NetworkUpdate, SocialLinkItem } from '../types';

export const INITIAL_UPDATES: NetworkUpdate[] = [
  {
    id: 'upd-lnmu-ug-notice',
    title: 'LNMU UG एवं PG सेमेस्टर परीक्षा व प्रवेश से जुड़ी ताज़ा सूचना',
    summary: 'आवेदन तिथि, परीक्षा कार्यक्रम और दस्तावेज़ सत्यापन के लिए केवल आधिकारिक वेबसाइट का मिलान करें।',
    details:
      'ललित नारायण मिथिला विश्वविद्यालय (LNMU) सहित बिहार के सभी विश्वविद्यालयों के छात्र-छात्राओं से अनुरोध है कि फॉर्म भरने या शुल्क जमा करने से पहले विश्वविद्यालय की आधिकारिक अधिसूचना जरूर पढ़ लें। सभी नए नोटिस इस पेज और हमारे Telegram चैनल पर अपडेट किए जाते हैं।',
    category: 'university',
    source: 'LNMU Darbhanga',
    date: '2026-04-10',
    link: 'https://t.me/mithilanetworklnmu',
    linkLabel: 'Telegram चैनल',
    pinned: true,
    order: 0,
  },
  {
    id: 'upd-results-admit',
    title: 'परीक्षा परिणाम और एडमिट कार्ड डाउनलोड करने के लिए जरूरी निर्देश',
    summary: 'रोल नंबर और जन्म तिथि तैयार रखें। सर्वर धीमा होने पर कुछ समय बाद फिर प्रयास करें।',
    details:
      'जब भी कोई नया सेमेस्टर रिजल्ट या एडमिट कार्ड जारी होता है, उसका सीधा लिंक और स्टेप-बाय-स्टेप तरीका सबसे पहले Mithila Network के Telegram और WhatsApp चैनल पर साझा किया जाता है। किसी भी अनजान लिंक पर व्यक्तिगत जानकारी साझा न करें।',
    category: 'result',
    source: 'Mithila Network Desk',
    date: '2026-04-08',
    link: 'https://whatsapp.com/channel/0029Vb9kIGI4NVitOBvtkz2Y',
    linkLabel: 'WhatsApp चैनल',
    order: 1,
  },
  {
    id: 'upd-social-official',
    title: 'Mithila Network के सभी छात्र सहायता चैनल एक जगह',
    summary: 'नोट्स, e-Content और ताज़ा अपडेट के लिए हमारे Telegram, WhatsApp और YouTube चैनल से जुड़ें।',
    details:
      'यह एक स्वतंत्र छात्र सहायता (Student Support) मंच है — किसी विश्वविद्यालय या सरकार की आधिकारिक वेबसाइट नहीं। नए वीडियो, परीक्षा सूचना, नोट्स और छात्र सहायता से जुड़ी जानकारी आप नीचे दिए गए चैनलों से प्राप्त कर सकते हैं।',
    category: 'notice',
    source: 'Mithila Network',
    date: '2026-04-05',
    link: '#social',
    linkLabel: 'चैनल देखें',
    order: 2,
  },
  {
    id: 'upd-ugc-csir-reminder',
    title: 'UGC NET / CSIR NET और राष्ट्रीय परीक्षाओं के नोटिफिकेशन अपडेट',
    summary: 'आवेदन की अंतिम तिथि, सुधार विंडो और सिटी इंटिमेशन स्लिप की सूचना समय पर प्राप्त करें।',
    details:
      'राष्ट्रीय स्तर की पात्रता परीक्षाओं जैसे UGC NET एवं CSIR NET की महत्वपूर्ण तिथियाँ यहाँ दर्ज की जाती हैं। नोट्स और e-Content के लिए हमारे Telegram Notes चैनल से जुड़ सकते हैं।',
    category: 'university',
    source: 'Mithila Network Notes',
    date: '2026-04-01',
    link: 'https://t.me/mithilanetworklnmunotes',
    linkLabel: 'Notes चैनल',
    order: 3,
  },
];

export const INITIAL_SOCIAL_LINKS: SocialLinkItem[] = [
  {
    id: 'soc-youtube',
    platform: 'youtube',
    name: 'YouTube',
    handle: '@mithilanetwork',
    description: 'शिक्षा से जुड़े वीडियो, मार्गदर्शन और ताज़ा अपडेट।',
    url: 'https://youtube.com/@mithilanetwork?si=zXOZw9O9eaaJC1Rx',
    actionLabel: 'Subscribe करें',
    order: 0,
  },
  {
    id: 'soc-telegram-main',
    platform: 'telegram',
    name: 'Telegram Main Channel',
    handle: '@mithilanetworklnmu',
    description: 'LNMU नोटिस, परीक्षा कार्यक्रम, रिजल्ट और सभी मुख्य अपडेट सबसे पहले।',
    url: 'https://t.me/mithilanetworklnmu',
    actionLabel: 'Join करें',
    order: 1,
  },
  {
    id: 'soc-telegram-notes',
    platform: 'telegram',
    name: 'Telegram E-Content Channel',
    handle: '@mithilanetworklnmunotes',
    description: 'नोट्स PDF, अध्ययन सामग्री और ई-कंटेंट एक जगह।',
    url: 'https://t.me/mithilanetworklnmunotes',
    actionLabel: 'Notes खोलें',
    order: 2,
  },
  {
    id: 'soc-whatsapp',
    platform: 'whatsapp',
    name: 'WhatsApp Channel',
    handle: 'Mithila Network',
    description: 'मोबाइल पर सीधे महत्वपूर्ण सूचनाएँ, रिजल्ट लिंक और वीडियो अपडेट।',
    url: 'https://whatsapp.com/channel/0029Vb9kIGI4NVitOBvtkz2Y',
    actionLabel: 'Follow करें',
    order: 3,
  },
];

export const STORAGE_KEYS = {
  updates: 'mithila_network_updates_v3',
  social: 'mithila_network_social_v3',
  bookmarks: 'mithila_network_bookmarks_v1',
};
