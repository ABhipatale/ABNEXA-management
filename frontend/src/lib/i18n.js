/**
 * Tiny translation layer: English text is the key, Marathi comes from MR below.
 * t('Dues') → 'बाकी' when Marathi is on; anything missing falls back to English.
 * {name} placeholders: t('{n} open payments', { n: 3 }).
 * The language is kept in localStorage; main.jsx re-mounts the app when it changes.
 */
const KEY = 'abnexa_lang'
let lang = (typeof localStorage !== 'undefined' && localStorage.getItem(KEY)) || 'en'

export const getLang = () => lang
export function setLang(l) {
  lang = l
  localStorage.setItem(KEY, l)
  window.dispatchEvent(new Event('abnexa:lang'))
}

/** Run fn with another language (e.g. English for PDFs, whose font has no Devanagari). */
export function withLang(l, fn) {
  const prev = lang
  lang = l
  try { return fn() } finally { lang = prev }
}

export function t(text, vars) {
  let s = (lang === 'mr' && MR[text]) || text
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m))
  return s
}

const MR = {
  // Navigation & sections
  Dashboard: 'डॅशबोर्ड', Dues: 'बाकी', Clients: 'क्लायंट', Payments: 'पेमेंट', 'Hosting & Domains': 'होस्टिंग व डोमेन',
  'Work History': 'कामाचा इतिहास', Reports: 'रिपोर्ट', 'Products & Services': 'प्रॉडक्ट व सर्व्हिस', 'Client services': 'क्लायंटच्या सर्व्हिस',
  Notifications: 'सूचना', Settings: 'सेटिंग्ज', More: 'इतर', 'New work': 'नवीन काम', 'Log out': 'लॉग आउट', Language: 'भाषा',
  'Record a payment': 'पेमेंट नोंदवा', 'Add client': 'क्लायंट जोडा', 'Log work': 'काम नोंदवा',

  // Common
  Save: 'सेव्ह करा', Cancel: 'रद्द करा', Close: 'बंद करा', Edit: 'बदला', Delete: 'काढून टाका', Search: 'शोधा', Total: 'एकूण', Paid: 'भरले',
  Remaining: 'बाकी', Overdue: 'थकीत', Pending: 'येणे बाकी', Amount: 'रक्कम', Date: 'तारीख', Status: 'स्थिती', Service: 'सर्व्हिस', Client: 'क्लायंट',
  Due: 'देय', Actions: 'क्रिया', Call: 'फोन करा', Receive: 'पैसे घ्या', Receipt: 'पावती', Balance: 'शिल्लक', Notes: 'नोंद', Other: 'इतर',
  Active: 'चालू', Inactive: 'बंद', Today: 'आज', Tomorrow: 'उद्या', Yesterday: 'काल', 'in {n} days': '{n} दिवसांनी', '{n} days ago': '{n} दिवसांपूर्वी',
  'Clear filters': 'फिल्टर काढा', 'Part Paid': 'अर्धवट भरले', 'Part paid': 'अर्धवट भरले', Cancelled: 'रद्द', Completed: 'पूर्ण', Paused: 'थांबवले',
  Expired: 'संपले', Monthly: 'मासिक', Quarterly: 'तिमाही', Yearly: 'वार्षिक', 'One-Time Payment': 'एकदाच', 'Custom Billing': 'ठराविक दिवसांनी',
  'One-time project': 'एकदाचा प्रोजेक्ट', Online: 'ऑनलाइन', Offline: 'ऑफलाइन', Cash: 'रोख', 'Bank Transfer': 'बँक ट्रान्सफर',

  // Dashboard
  'Good morning': 'सुप्रभात', 'Good afternoon': 'नमस्कार', 'Good evening': 'शुभ संध्याकाळ',
  'You are all caught up — no overdue payments.': 'सगळं वेळेवर आहे, कुणाचं थकीत नाही.',
  '{n} overdue payments need attention ({amount}).': '{n} थकीत पेमेंट बघायचे आहेत ({amount}).',
  'Total clients': 'एकूण क्लायंट', '{n} active': '{n} चालू', 'Active services': 'चालू सर्व्हिस', 'Monthly recurring (MRR)': 'दर महिन्याचं येणं (MRR)',
  'Revenue this year': 'या वर्षीचं उत्पन्न', 'This month {amount}': 'हा महिना {amount}', 'Total collected': 'एकूण जमा', 'Total remaining': 'एकूण बाकी',
  '{n} open payments': '{n} पेमेंट बाकी', 'Overdue payments': 'थकीत पेमेंट', '{n} payments': '{n} पेमेंट', "Today's collections": 'आजची जमा',
  'Upcoming renewals': 'येणारे रिन्युअल', '{amount} in 30 days': '30 दिवसांत {amount}', 'Expiring services': 'संपणाऱ्या सर्व्हिस', 'ending in 30 days': '30 दिवसांत संपतील',
  'Online revenue': 'ऑनलाइन जमा', 'Offline revenue': 'ऑफलाइन जमा', 'Monthly revenue': 'मासिक उत्पन्न', 'Collected over the last 12 months': 'मागच्या 12 महिन्यांत जमा',
  'Online vs offline': 'ऑनलाइन विरुद्ध ऑफलाइन', 'All confirmed payments': 'सगळे जमा पेमेंट', 'Payment collection': 'पेमेंट वसुली',
  'Expected vs collected, last 6 months': 'अपेक्षित विरुद्ध जमा, मागचे 6 महिने', 'Yearly revenue': 'वार्षिक उत्पन्न', 'Last 5 years': 'मागची 5 वर्षं',
  'Who owes you': 'कोणाकडे किती बाकी', 'Clients with the most dues': 'सगळ्यात जास्त बाकी असलेले क्लायंट', 'All dues': 'सगळी बाकी',
  'No dues: everyone has paid': 'कुणाचंही बाकी नाही', '{n} open payment': '{n} पेमेंट बाकी', '{amount} overdue': '{amount} थकीत', 'next due {date}': 'पुढचं देय {date}',
  'Next 30 days': 'पुढचे 30 दिवस', 'Nothing due soon': 'लवकर काही देय नाही', 'View all': 'सगळं बघा', 'Ending within 30 days': '30 दिवसांत संपणाऱ्या',
  'No services expiring': 'कुठलीही सर्व्हिस संपत नाही', 'Recent activity': 'अलीकडचं काम', 'Payments and work': 'पेमेंट आणि काम', 'No activity yet': 'अजून काही नाही',
  'No payments yet': 'अजून पेमेंट नाही', Subscription: 'सर्व्हिस',

  // Dues page
  'Who owes you what, client by client and service by service.': 'कोणाचं किती बाकी आहे, क्लायंटनुसार आणि सर्व्हिसनुसार.',
  'Due in next 7 days': 'पुढच्या 7 दिवसांत देय', 'Clients with dues': 'बाकी असलेले क्लायंट', '{n} past due date': '{n} तारीख उलटून गेलेले',
  'By service type:': 'सर्व्हिसच्या प्रकारानुसार:', 'Search client, mobile, service…': 'क्लायंट, मोबाईल, सर्व्हिस शोधा…', 'Overdue only': 'फक्त थकीत',
  'Overdue + next 7 days': 'थकीत + पुढचे 7 दिवस', 'All billing types': 'सगळे बिलिंग प्रकार', 'Most overdue amount first': 'जास्त थकीत आधी',
  'Oldest due first': 'सगळ्यात जुनं आधी', 'Highest remaining first': 'जास्त बाकी आधी', 'Client name': 'क्लायंटचं नाव',
  'Showing {amount} from {n} clients': '{n} क्लायंटकडून {amount} दिसत आहे', 'No dues match these filters': 'या फिल्टरमध्ये काही बाकी नाही',
  'oldest {n} days overdue': 'सगळ्यात जुनं {n} दिवस थकीत', 'not overdue yet': 'अजून थकीत नाही', 'Send WhatsApp statement': 'WhatsApp वर हिशोब पाठवा',
  'WhatsApp this payment': 'हे पेमेंट WhatsApp वर पाठवा', '{n} days overdue': '{n} दिवस थकीत', 'today': 'आज', 'in {n} days_short': '{n} दिवसांनी',
  'Service {status}': 'सर्व्हिस {status}', due: 'देय',

  // Clients & profile
  'Everyone you provide services to.': 'तुम्ही ज्यांना सर्व्हिस देता ते सगळे.', 'Search name, business, mobile…': 'नाव, व्यवसाय, मोबाईल शोधा…',
  'All clients': 'सगळे क्लायंट', 'Any payment status': 'कुठलीही पेमेंट स्थिती', 'With dues': 'बाकी असलेले', 'With overdue': 'थकीत असलेले',
  'All categories': 'सगळ्या कॅटेगरी', Contact: 'संपर्क', Category: 'कॅटेगरी', Services: 'सर्व्हिस', 'First payment': 'पहिलं पेमेंट', Revenue: 'उत्पन्न',
  'No clients found': 'क्लायंट सापडले नाहीत', 'WhatsApp statement': 'WhatsApp हिशोब', Ledger: 'खातं (लेजर)',
  'Payment history': 'पेमेंट इतिहास', 'Add service': 'सर्व्हिस जोडा', 'Next due': 'पुढचं देय', Billing: 'बिलिंग', Payment: 'पेमेंट',
  'client since {date}': '{date} पासून क्लायंट', Uncategorised: 'कॅटेगरी नाही', received: 'मिळालं', 'none yet': 'अजून नाही',

  // Ledger
  'Account ledger': 'खातं (लेजर)', 'Every bill and payment in date order, with the running balance.': 'प्रत्येक बिल आणि पेमेंट तारखेनुसार, चालू शिल्लकेसह.',
  Particulars: 'तपशील', 'Bill': 'बिल', 'Received': 'जमा', 'Balance due today': 'आज देय शिल्लक', 'Total billed': 'एकूण बिल',
  'Total received': 'एकूण जमा', 'Upcoming (not yet due)': 'पुढे येणारं (अजून देय नाही)', 'Nil': 'शून्य', 'Paid in advance': 'जादा जमा',
  'No bills yet': 'अजून बिल नाही', 'Opening': 'सुरुवात',

  // Payment form
  'Confirm payment received': 'पैसे मिळाल्याची नोंद', 'Amount received (₹)': 'मिळालेली रक्कम (₹)', 'Payment date': 'पेमेंटची तारीख',
  'Payment type': 'पेमेंटचा प्रकार', Mode: 'पद्धत', 'Reference / UTR (optional)': 'रेफरन्स / UTR (ऐच्छिक)', 'Amount due': 'देय रक्कम',
  'Record part payment': 'अर्धवट पेमेंट नोंदवा', 'Confirm & mark as paid': 'नोंद करा, पेमेंट पूर्ण', '(balance from a part payment)': '(अर्धवट पेमेंटची शिल्लक)',

  // Payment table
  'Due date': 'देय तारीख', 'Send reminder now': 'आत्ता रिमाइंडर पाठवा', 'Edit amount / due date': 'रक्कम / तारीख बदला', 'Waive balance': 'शिल्लक माफ करा',

  // WhatsApp modal
  'Send on WhatsApp': 'WhatsApp वर पाठवा', 'This payment only': 'फक्त हे पेमेंट', 'Full client statement': 'पूर्ण हिशोब',
  'Message (you can edit it)': 'मेसेज (बदलू शकता)', 'Share PDF + message': 'PDF + मेसेज शेअर करा', 'Open chat': 'चॅट उघडा', 'Message language': 'मेसेजची भाषा',

  // New work
  'Add new work': 'नवीन काम जोडा', 'New client': 'नवीन क्लायंट', 'Existing client': 'जुना क्लायंट', 'Select client…': 'क्लायंट निवडा…',
  'Client / contact name *': 'क्लायंट / संपर्काचं नाव *', 'Business name': 'व्यवसायाचं नाव', 'Mobile *': 'मोबाईल *', 'WhatsApp (if different)': 'WhatsApp (वेगळा असल्यास)',
  'What work?': 'कुठलं काम?', 'Existing service': 'जुनी सर्व्हिस', 'New service': 'नवीन सर्व्हिस', 'Select service…': 'सर्व्हिस निवडा…',
  'Service name *': 'सर्व्हिसचं नाव *', 'Service type': 'सर्व्हिसचा प्रकार', 'Title shown to client *': 'क्लायंटला दिसणारं नाव *',
  'How will they pay?': 'पैसे कसे घेणार?', 'Amount (₹) *': 'रक्कम (₹) *', 'Project total (₹) *': 'प्रोजेक्टची एकूण रक्कम (₹) *',
  'Split into instalments': 'हप्त्यांमध्ये विभागा', 'Instalments': 'हप्ते', 'Add instalment': 'हप्ता जोडा', 'Instalment name': 'हप्त्याचं नाव',
  'Instalments add up to {sum} of {total}': 'हप्त्यांची बेरीज {sum}, एकूण {total}', 'Start date': 'सुरुवातीची तारीख', 'First payment due *': 'पहिलं पेमेंट देय *',
  'Renewal date *': 'रिन्युअलची तारीख *', 'Payment due *': 'पेमेंट देय *', 'Hosting / domain details': 'होस्टिंग / डोमेन माहिती', 'Domain name': 'डोमेनचं नाव',
  'Provider (e.g. Hostinger)': 'प्रोव्हायडर (उदा. Hostinger)', 'Your cost (₹)': 'तुमचा खर्च (₹)', 'Profit': 'नफा', 'Save work': 'काम सेव्ह करा',
  'Advance': 'ॲडव्हान्स', 'Delivery': 'डिलिव्हरी', 'Go-live': 'लाइव्ह',
  'Work added — payments are set up': 'काम जोडलं, पेमेंट तयार झाले', 'Repeat every (days) *': 'किती दिवसांनी (दिवस) *',

  // Hosting page
  'Every hosting and domain you resell: renewal dates, what you charge, what it costs you.': 'प्रत्येक होस्टिंग व डोमेन: रिन्युअल तारीख, तुम्ही घेता ती किंमत, तुमचा खर्च.',
  'Renewals in 30 days': '30 दिवसांत रिन्युअल', 'Yearly income': 'वार्षिक उत्पन्न', 'Yearly cost': 'वार्षिक खर्च', 'Yearly profit': 'वार्षिक नफा',
  Domain: 'डोमेन', Provider: 'प्रोव्हायडर', Renewal: 'रिन्युअल', Charged: 'घेतलेले', Cost: 'खर्च', 'No hosting or domains yet': 'अजून होस्टिंग / डोमेन नाही',
  'Give a service the type "Hosting & Domain", or fill in a domain name.': 'सर्व्हिसला "Hosting & Domain" प्रकार द्या, किंवा डोमेनचं नाव भरा.',
  'cost not set': 'खर्च भरलेला नाही', 'days left': 'दिवस बाकी', 'Expired {n} days ago': '{n} दिवसांपूर्वी संपलं',

  // Settings
  'Daily follow-up SMS': 'रोजचा फॉलो-अप SMS', 'Every morning: who to call today (overdue and due today).': 'रोज सकाळी: आज कोणाला फोन करायचा (थकीत आणि आज देय).',
  'Send today\'s follow-ups now': 'आजचे फॉलो-अप आत्ता पाठवा', 'App language': 'ॲपची भाषा',

  // Added screens
  'No services yet': 'अजून सर्व्हिस नाही', 'Add their website, app, software or hosting with “New work”.': '“नवीन काम” मधून त्यांची वेबसाइट, ॲप, सॉफ्टवेअर किंवा होस्टिंग जोडा.',
  'Service activity timeline': 'कामाची टाइमलाइन', 'Everything done for this client': 'या क्लायंटसाठी केलेलं सगळं काम', Expected: 'अपेक्षित', Collected: 'जमा',
  'In Progress': 'चालू आहे', High: 'जास्त', Medium: 'मध्यम', Low: 'कमी', Sent: 'पाठवले', Simulated: 'डेमो', Failed: 'अयशस्वी', Disabled: 'बंद',
}
