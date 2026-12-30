/**
 * Single source of truth for the Awadh Hospital Pharmacy demonstration record.
 *
 * Everything about the pharmacy, its pharmacists, stock and prices is
 * FICTIONAL DEMONSTRATION DATA. Edit this file, then run `npm run build`
 * to regenerate every page, and `npm run poster` to rebuild QR/poster assets.
 */

export const SITE_BASE = 'https://subham460.github.io/design-11';
export const RECORD_PATH = '/pharmacy/';
export const CANONICAL_RECORD_URL = `${SITE_BASE}${RECORD_PATH}`;

export const pharmacy = {
  name: 'Awadh Hospital Pharmacy',
  shortLocation: {
    en: 'Gomti Nagar, Lucknow 226010',
    hi: 'गोमती नगर, लखनऊ 226010',
  },
  licenceHolder: {
    en: 'Smt. Meera Srivastava',
    hi: 'श्रीमती मीरा श्रीवास्तव',
  },
  premises: {
    en: 'Shop No. G-04, Ground Floor, Awadh Multispeciality Hospital, Sector 14, Gomti Nagar, Lucknow, Uttar Pradesh 226010',
    hi: 'दुकान नं. G-04, भूतल, अवध मल्टीस्पेशलिटी हॉस्पिटल, सेक्टर 14, गोमती नगर, लखनऊ, उत्तर प्रदेश 226010',
  },
  licences: [
    { form: 'Form 20', number: 'LKO/20/2026/01847', what: { en: 'Retail sale of drugs', hi: 'दवाइयों की खुदरा बिक्री' } },
    { form: 'Form 21', number: 'LKO/21/2026/01848', what: { en: 'Retail sale of narcotics / specified drugs', hi: 'नशीले / निर्दिष्ट औषधियों की खुदरा बिक्री' } },
    { form: 'Form 20F', number: 'LKO/20F/2026/01849', what: { en: 'Retail sale of Ayurvedic, Siddha, Unani drugs', hi: 'आयुर्वेदिक, सिद्ध, यूनानी दवाइयों की खुदरा बिक्री' } },
  ],
  contacts: {
    phoneDisplay: '+91 90000 00000',
    phoneHref: 'tel:+919000000000',
    whatsapp: 'https://wa.me/919000000000',
    email: 'records@awadhpharmacy.in',
    hours: {
      en: 'Monday–Saturday · 9:00 am – 6:00 pm',
      hi: 'सोमवार–शनिवार · सुबह 9:00 – शाम 6:00 बजे',
    },
  },
};

export const dates = {
  stockUpdated: {
    iso: '2026-12-28',
    en: 'Monday, 28 December 2026',
    hi: 'सोमवार, 28 दिसंबर 2026',
    enShort: '28 Dec 2026',
    hiShort: '28 दिसंबर 2026',
  },
  stockNext: {
    iso: '2027-01-04',
    en: 'Monday, 4 January 2027',
    hi: 'सोमवार, 4 जनवरी 2027',
    enShort: '04 Jan 2027',
    hiShort: '4 जनवरी 2027',
  },
  priceEffective: {
    iso: '2026-12-28',
    en: 'Monday, 28 December 2026',
    hi: 'सोमवार, 28 दिसंबर 2026',
    enShort: '28 Dec 2026',
    hiShort: '28 दिसंबर 2026',
  },
  order: {
    iso: '2026-10-01',
    en: '01 October 2026',
    hi: '01 अक्टूबर 2026',
  },
  edition: 'v1.0',
};

export const PHARMACISTS = [
  {
    id: 'ananya',
    name: 'Dr. Ananya Tripathi',
    role: { en: 'Pharmacist-in-charge', hi: 'प्रभारी फार्मासिस्ट' },
    registration: 'UP/SPC/2014/04821',
    photo: 'assets/img/pharmacist-ananya.webp',
    consent: { iso: '2026-08-14', en: '14 Aug 2026', hi: '14 अगस्त 2026' },
  },
  {
    id: 'rohan',
    name: 'Rohan Srivastava',
    role: { en: 'Hospital Pharmacist', hi: 'अस्पताल फार्मासिस्ट' },
    registration: 'UP/SPC/2018/11276',
    photo: 'assets/img/pharmacist-rohan.webp',
    consent: { iso: '2026-09-02', en: '02 Sep 2026', hi: '2 सितंबर 2026' },
  },
];

/** Form and category wording is explanatory copy and is localised for Hindi. */
const FORM_HI = {
  'Tablet · strip of 15': 'टैबलेट · 15 की पट्टी',
  'Tablet · strip of 10': 'टैबलेट · 10 की पट्टी',
  'Tablet · strip of 5': 'टैबलेट · 5 की पट्टी',
  'Tablet · strip of 20': 'टैबलेट · 20 की पट्टी',
  'Tablet · strip of 14': 'टैबलेट · 14 की पट्टी',
  'Tablet · strip of 30': 'टैबलेट · 30 की पट्टी',
  'Capsule · strip of 10': 'कैप्सूल · 10 की पट्टी',
  'Injection · vial with diluent': 'इंजेक्शन · डाइल्यूएंट सहित शीशी',
  'Pre-filled pen · 3 mL': 'प्री-फिल्ड पेन · 3 मि.ली.',
  'Inhaler · 200 metered doses': 'इनहेलर · 200 मीटरयुक्त खुराकें',
  'Rotacaps · pack of 30': 'रोटाकैप्स · 30 का पैक',
  'Sachet · pack of 4': 'सैशे · 4 का पैक',
  'Sachet · pack of 5': 'सैशे · 5 का पैक',
  'Flexible tip · 1 unit': 'लचीली नोक · 1 यूनिट',
  'Pack of 25 strips': '25 स्ट्रिप का पैक',
  'Fingertip · 1 unit': 'फिंगरटिप · 1 यूनिट',
  'Pack of 5': '5 का पैक',
  '70% alcohol · pump bottle': '70% अल्कोहल · पंप बोतल',
};

const CATEGORY_HI = {
  'Pain & fever': 'दर्द और बुखार',
  Gastro: 'गैस्ट्रो',
  Antibiotics: 'एंटीबायोटिक्स',
  Diabetes: 'मधुमेह',
  Cardiac: 'हृदय',
  Respiratory: 'श्वसन',
  Hormonal: 'हार्मोनल',
  Nutraceuticals: 'पोषण-उत्पाद',
  'Medical devices': 'चिकित्सा उपकरण',
};

const STOCK_RAW = [
  ['Paracetamol 650 mg', 'Tablet · strip of 15', 'Pain & fever', 'in'],
  ['Aceclofenac 100 mg + Paracetamol 325 mg', 'Tablet · strip of 10', 'Pain & fever', 'in'],
  ['Pantoprazole 40 mg', 'Tablet · strip of 15', 'Gastro', 'in'],
  ['Ondansetron 4 mg', 'Tablet · strip of 10', 'Gastro', 'low'],
  ['Amoxicillin 500 mg', 'Capsule · strip of 10', 'Antibiotics', 'in'],
  ['Azithromycin 500 mg', 'Tablet · strip of 5', 'Antibiotics', 'low'],
  ['Ceftriaxone 1 g', 'Injection · vial with diluent', 'Antibiotics', 'in'],
  ['Metronidazole 400 mg', 'Tablet · strip of 15', 'Antibiotics', 'in'],
  ['Metformin 500 mg', 'Tablet · strip of 20', 'Diabetes', 'in'],
  ['Glimepiride 2 mg', 'Tablet · strip of 10', 'Diabetes', 'in'],
  ['Insulin glargine 100 IU/mL', 'Pre-filled pen · 3 mL', 'Diabetes', 'low'],
  ['Atorvastatin 10 mg', 'Tablet · strip of 15', 'Cardiac', 'in'],
  ['Telmisartan 40 mg', 'Tablet · strip of 15', 'Cardiac', 'in'],
  ['Amlodipine 5 mg', 'Tablet · strip of 15', 'Cardiac', 'in'],
  ['Aspirin 75 mg', 'Tablet · strip of 14', 'Cardiac', 'low'],
  ['Salbutamol 100 mcg', 'Inhaler · 200 metered doses', 'Respiratory', 'in'],
  ['Budesonide 200 mcg', 'Rotacaps · pack of 30', 'Respiratory', 'low'],
  ['Montelukast 10 mg + Levocetirizine 5 mg', 'Tablet · strip of 10', 'Respiratory', 'in'],
  ['Levothyroxine 50 mcg', 'Tablet · strip of 30', 'Hormonal', 'in'],
  ['Vitamin D3 60,000 IU', 'Sachet · pack of 4', 'Nutraceuticals', 'in'],
  ['Oral rehydration salts 21.8 g', 'Sachet · pack of 5', 'Nutraceuticals', 'in'],
  ['Iron + Folic Acid', 'Tablet · strip of 30', 'Nutraceuticals', 'out'],
  ['Digital thermometer', 'Flexible tip · 1 unit', 'Medical devices', 'in'],
  ['Glucometer test strips', 'Pack of 25 strips', 'Medical devices', 'low'],
  ['Pulse oximeter', 'Fingertip · 1 unit', 'Medical devices', 'out'],
  ['N95 respirator masks', 'Pack of 5', 'Medical devices', 'in'],
  ['Sterile gauze dressing 10 × 10 cm', 'Pack of 5', 'Medical devices', 'in'],
  ['Hand sanitizer 500 mL', '70% alcohol · pump bottle', 'Medical devices', 'in'],
];

export const STOCK = STOCK_RAW.map(([name, form, category, status], index) => ({
  id: `stock-${index + 1}`,
  name,
  form: { en: form, hi: FORM_HI[form] ?? form },
  category: { en: category, hi: CATEGORY_HI[category] ?? category },
  status,
}));

export const STOCK_STATUSES = ['in', 'low', 'out'];

export const STOCK_COUNTS = STOCK.reduce(
  (acc, item) => {
    acc[item.status] += 1;
    acc.all += 1;
    return acc;
  },
  { all: 0, in: 0, low: 0, out: 0 },
);

const PRICES_RAW = [
  ['Arogya Labs Pvt. Ltd.', 'Arogya-P 650', 'Paracetamol 650 mg tablet', 22.4, 26.0],
  ['Arogya Labs Pvt. Ltd.', 'Arogya-Ace SP', 'Aceclofenac 100 mg + Paracetamol 325 mg tablet', 74.0, 86.0],
  ['Ganga Therapeutics', 'Ganga-Pant 40', 'Pantoprazole 40 mg tablet', 68.5, 79.0],
  ['Ganga Therapeutics', 'Ganga-On 4', 'Ondansetron 4 mg tablet', 31.2, 36.0],
  ['Kashi Life Sciences', 'Kashi-Mox 500', 'Amoxicillin 500 mg capsule', 86.0, 99.0],
  ['Kashi Life Sciences', 'Kashi-Zith 500', 'Azithromycin 500 mg tablet', 112.0, 129.0],
  ['Saryu Pharma', 'Saryu-Cef 1g', 'Ceftriaxone 1 g injection', 348.0, 399.0],
  ['Saryu Pharma', 'Saryu-Met 400', 'Metronidazole 400 mg tablet', 24.0, 28.0],
  ['Awadh Biotech', 'Awadh-Met 500', 'Metformin 500 mg tablet', 34.5, 40.0],
  ['Awadh Biotech', 'Awadh-Gli 2', 'Glimepiride 2 mg tablet', 79.0, 92.0],
  ['Awadh Biotech', 'Awadh-Glar 100', 'Insulin glargine 100 IU/mL pen', 690.0, 780.0],
  ['Tulsipur Healthcare', 'Tulsi-Stat 10', 'Atorvastatin 10 mg tablet', 92.0, 105.0],
  ['Tulsipur Healthcare', 'Tulsi-Tel 40', 'Telmisartan 40 mg tablet', 64.0, 74.0],
  ['Tulsipur Healthcare', 'Tulsi-Aml 5', 'Amlodipine 5 mg tablet', 26.0, 30.0],
  ['Gomti Formulations', 'Gomti-Asp 75', 'Aspirin 75 mg tablet', 18.0, 21.0],
  ['Gomti Formulations', 'Gomti-Sal 100', 'Salbutamol 100 mcg inhaler', 138.0, 159.0],
  ['Bundelkhand Labs', 'Bundel-Bud 200', 'Budesonide 200 mcg rotacap', 196.0, 225.0],
  ['Bundelkhand Labs', 'Bundel-Mont LC', 'Montelukast 10 mg + Levocetirizine 5 mg tablet', 142.0, 164.0],
  ['Kashi Life Sciences', 'Kashi-Thy 50', 'Levothyroxine 50 mcg tablet', 118.0, 136.0],
  ['Arogya Labs Pvt. Ltd.', 'Arogya-D3 60K', 'Cholecalciferol 60,000 IU sachet', 39.0, 45.0],
];

export const PRICES = PRICES_RAW.map(([manufacturer, brand, generic, ptr, ptc], index) => ({
  id: `price-${index + 1}`,
  manufacturer,
  brand,
  generic,
  ptr,
  ptc,
}));

export const STOCK_PHARMACIST_COUNT = PHARMACISTS.length;

/** Demo summary used in copy and QA assertions. */
export const DEMO = {
  stockCount: STOCK_COUNTS.all,
  priceCount: PRICES.length,
};
