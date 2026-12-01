import { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import './IvrKeypad.css';
import './IvrDashboard.css';

// Fixed on-screen / fallback strings. Spoken menu text and scheme text come from the server (?lang=kn).
// DRAFT Kannada wording: have a native speaker review it before the final demo.
const UI = {
  en: {
    nowSpeaking: 'Now speaking', repeat: '🔊 Repeat',
    detail: 'Key Benefit:', apply: 'Where to Apply:', schemeWord: 'Scheme',
    central: 'Central', state: 'State',
    pressCall: 'Press Call to start listening and see live captions here.',
    choose: 'Choose a mode and press Call.', wait: 'Please wait…',
    menuMain: 'Main menu', menuRepeat: 'Repeat this menu',
    badKey: 'That key is not on the menu. ',
    unavailable: 'Sorry, the service is not available right now. Please try again later.',
    unreachable: 'Sorry, I could not reach the Smart Sahay server.',
    wrong: 'Sorry, something went wrong.',
    welcomeElig: 'Welcome to Smart Sahay. I will ask a few questions to find schemes for you. ',
    invalid: 'Sorry, that is not valid. ',
    goodbye: ' Thank you for calling Smart Sahay. Goodbye.',
    typing: (b) => `Typing: ${b || '…'} (press # to confirm, * to clear)`,
    questionOf: (n, t) => `Question ${n} of ${t}`,
    eligTitle: 'Eligibility Results', eligInputs: 'Entered farmer details:',
    noMatch: 'No matching schemes found for the entered criteria.',
    found: (n, top3) => `Found ${n} eligible ${n === 1 ? 'scheme' : 'schemes'}${top3 ? ' (top 3 read aloud):' : ':'}`,
    spoken: '🔊 Spoken', applyAt: 'Apply at:', officialSite: 'Visit official website ↗',
    modeScheme: 'Scheme information', modeElig: 'Check eligibility',
    call: '📞 Call', endCall: 'End call', transcript: 'Call transcript',
    demoNote: 'Demo mode: this simulates a phone helpline in your browser. It is not a real phone number. ' +
              'Results are indicative only; please confirm with your local agriculture office.',
    noDetails: 'Details available at agriculture office.',
    noVoice: 'This device has no Kannada voice, so the browser may stay silent or read in English. ' +
             'Use Chrome on an Android phone, or install a Kannada voice. The Kannada text still shows on the dashboard.',
    ariaMode: 'IVR mode', ariaLang: 'Voice language', ariaDash: 'Live IVR display',
    ariaKey: (k) => `Key ${k}`,
  },
  kn: {
    nowSpeaking: 'ಈಗ ಮಾತನಾಡುತ್ತಿದೆ', repeat: '🔊 ಮತ್ತೆ ಕೇಳಿ',
    detail: 'ವಿವರ:', apply: 'ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ಸ್ಥಳ:', schemeWord: 'ಯೋಜನೆ',
    central: 'ಕೇಂದ್ರ', state: 'ರಾಜ್ಯ',
    pressCall: 'ಕರೆ ಬಟನ್ ಒತ್ತಿ, ಇಲ್ಲಿ ಪಠ್ಯ ಕಾಣಿಸುತ್ತದೆ.',
    choose: 'ಮೋಡ್ ಆಯ್ಕೆಮಾಡಿ ಮತ್ತು ಕರೆ ಒತ್ತಿ.', wait: 'ದಯವಿಟ್ಟು ಕಾಯಿರಿ…',
    menuMain: 'ಮುಖ್ಯ ಮೆನು', menuRepeat: 'ಈ ಮೆನುವನ್ನು ಮತ್ತೆ ಕೇಳಿ',
    badKey: 'ಆ ಕೀ ಮೆನುವಿನಲ್ಲಿ ಇಲ್ಲ. ',
    unavailable: 'ಕ್ಷಮಿಸಿ, ಸೇವೆ ಈಗ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ನಂತರ ಪ್ರಯತ್ನಿಸಿ.',
    unreachable: 'ಕ್ಷಮಿಸಿ, ಸ್ಮಾರ್ಟ್ ಸಹಾಯ್ ಸರ್ವರ್ ಸಂಪರ್ಕಕ್ಕೆ ಸಿಗಲಿಲ್ಲ.',
    wrong: 'ಕ್ಷಮಿಸಿ, ಏನೋ ತಪ್ಪಾಯಿತು.',
    welcomeElig: 'ಸ್ಮಾರ್ಟ್ ಸಹಾಯ್‌ಗೆ ಸ್ವಾಗತ. ನಿಮಗೆ ಸೂಕ್ತವಾದ ಯೋಜನೆಗಳನ್ನು ಹುಡುಕಲು ನಾನು ಕೆಲವು ಪ್ರಶ್ನೆಗಳನ್ನು ಕೇಳುತ್ತೇನೆ. ',
    invalid: 'ಕ್ಷಮಿಸಿ, ಅದು ಸರಿಯಾಗಿಲ್ಲ. ',
    goodbye: ' ಸ್ಮಾರ್ಟ್ ಸಹಾಯ್‌ಗೆ ಕರೆ ಮಾಡಿದ್ದಕ್ಕೆ ಧನ್ಯವಾದಗಳು. ನಮಸ್ಕಾರ.',
    typing: (b) => `ಟೈಪಿಂಗ್: ${b || '…'} (ದೃಢೀಕರಿಸಲು # ಒತ್ತಿ, ಅಳಿಸಲು * ಒತ್ತಿ)`,
    questionOf: (n, t) => `ಪ್ರಶ್ನೆ ${n} / ${t}`,
    eligTitle: 'ಅರ್ಹತೆಯ ಫಲಿತಾಂಶ', eligInputs: 'ನಮೂದಿಸಿದ ವಿವರಗಳು:',
    noMatch: 'ನಮೂದಿಸಿದ ವಿವರಗಳಿಗೆ ಹೊಂದುವ ಯೋಜನೆಗಳು ಸಿಗಲಿಲ್ಲ.',
    found: (n, top3) => `ಅರ್ಹವಾದ ${n} ${n === 1 ? 'ಯೋಜನೆ' : 'ಯೋಜನೆಗಳು'} ಸಿಕ್ಕಿವೆ${top3 ? ' (ಮೊದಲ 3 ಓದಲಾಗಿದೆ):' : ':'}`,
    spoken: '🔊 ಓದಲಾಗಿದೆ', applyAt: 'ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ಸ್ಥಳ:', officialSite: 'ಅಧಿಕೃತ ವೆಬ್‌ಸೈಟ್ ನೋಡಿ ↗',
    modeScheme: 'ಯೋಜನೆ ಮಾಹಿತಿ', modeElig: 'ಅರ್ಹತೆ ಪರಿಶೀಲಿಸಿ',
    call: '📞 ಕರೆ ಮಾಡಿ', endCall: 'ಕರೆ ಕೊನೆಗೊಳಿಸಿ', transcript: 'ಕರೆಯ ಪಠ್ಯ',
    demoNote: 'ಡೆಮೊ ಮೋಡ್: ಇದು ನಿಮ್ಮ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಫೋನ್ ಸಹಾಯವಾಣಿಯನ್ನು ಅನುಕರಿಸುತ್ತದೆ. ಇದು ನಿಜವಾದ ಫೋನ್ ಸಂಖ್ಯೆ ಅಲ್ಲ. ' +
              'ಫಲಿತಾಂಶಗಳು ಕೇವಲ ಸೂಚಕ; ದಯವಿಟ್ಟು ನಿಮ್ಮ ಸ್ಥಳೀಯ ಕೃಷಿ ಕಚೇರಿಯಲ್ಲಿ ದೃಢಪಡಿಸಿಕೊಳ್ಳಿ.',
    noDetails: 'ವಿವರಗಳಿಗೆ ಕೃಷಿ ಕಚೇರಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ.',
    noVoice: 'ಈ ಸಾಧನದಲ್ಲಿ ಕನ್ನಡ ಧ್ವನಿ ಇಲ್ಲ, ಆದ್ದರಿಂದ ಬ್ರೌಸರ್ ಮೌನವಾಗಿರಬಹುದು ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಓದಬಹುದು. ' +
             'ಆಂಡ್ರಾಯ್ಡ್ ಫೋನ್‌ನಲ್ಲಿ Chrome ಬಳಸಿ ಅಥವಾ ಕನ್ನಡ ಧ್ವನಿಯನ್ನು ಸ್ಥಾಪಿಸಿ. ಕನ್ನಡ ಪಠ್ಯ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ನಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ.',
    ariaMode: 'ಮೋಡ್', ariaLang: 'ಧ್ವನಿ ಭಾಷೆ', ariaDash: 'ನೇರ ಪ್ರದರ್ಶನ',
    ariaKey: (k) => `ಕೀ ${k}`,
  },
};

/**
 * Simulated IVR: an on-screen phone keypad that speaks prompts with the browser's
 * speechSynthesis and displays a synchronized live dashboard beside the keypad.
 */

const range = (min, max) => (d) => d !== '' && Number(d) >= min && Number(d) <= max;

// Kannada keypad prompts, keyed by question key. DRAFT wording: have a native speaker review it.
const PROMPTS_KN = {
  state: 'ನಿಮ್ಮ ಜಮೀನು ಕರ್ನಾಟಕದಲ್ಲಿದ್ದರೆ 1 ಒತ್ತಿ, ಬೇರೆ ರಾಜ್ಯದಲ್ಲಿದ್ದರೆ 2 ಒತ್ತಿ.',
  age: 'ನಿಮ್ಮ ವಯಸ್ಸನ್ನು ವರ್ಷಗಳಲ್ಲಿ ನಮೂದಿಸಿ, ನಂತರ ಹ್ಯಾಶ್ ಒತ್ತಿ.',
  category: 'ಸಾಮಾನ್ಯ ವರ್ಗಕ್ಕೆ 1, ಎಸ್‌ಸಿಗೆ 2, ಎಸ್‌ಟಿಗೆ 3, ಒಬಿಸಿಗೆ 4, ಅಲ್ಪಸಂಖ್ಯಾತರಿಗೆ 5 ಒತ್ತಿ.',
  acres: 'ನಿಮ್ಮ ಜಮೀನನ್ನು ಪೂರ್ಣ ಎಕರೆಗಳಲ್ಲಿ ನಮೂದಿಸಿ, ನಂತರ ಹ್ಯಾಶ್ ಒತ್ತಿ. ಜಮೀನು ಇಲ್ಲದಿದ್ದರೆ 0 ಒತ್ತಿ.',
  income: 'ಕುಟುಂಬದ ವಾರ್ಷಿಕ ಆದಾಯ. ಒಂದು ಲಕ್ಷಕ್ಕಿಂತ ಕಡಿಮೆ ಇದ್ದರೆ 1, ಒಂದರಿಂದ ಮೂರು ಲಕ್ಷಕ್ಕೆ 2, ' +
    'ಮೂರರಿಂದ ಆರು ಲಕ್ಷಕ್ಕೆ 3, ಆರರಿಂದ ಎಂಟು ಲಕ್ಷಕ್ಕೆ 4, ಎಂಟು ಲಕ್ಷಕ್ಕಿಂತ ಹೆಚ್ಚು ಇದ್ದರೆ 5 ಒತ್ತಿ.',
  crop: 'ಮುಖ್ಯ ಬೆಳೆ. ಮುಂಗಾರಿಗೆ 1, ಹಿಂಗಾರಿಗೆ 2, ಸಿರಿಧಾನ್ಯಗಳಿಗೆ 3, ಇತರೆಗೆ 4 ಒತ್ತಿ.',
  fruits: 'ನಿಮ್ಮ ಬಳಿ ಫ್ರೂಟ್ಸ್ ಐಡಿ ಇದ್ದರೆ 1 ಒತ್ತಿ, ಇಲ್ಲದಿದ್ದರೆ 2 ಒತ್ತಿ.',
  bank: 'ನಿಮ್ಮ ಬ್ಯಾಂಕ್ ಖಾತೆ ಆಧಾರ್‌ಗೆ ಲಿಂಕ್ ಆಗಿದ್ದರೆ 1 ಒತ್ತಿ, ಇಲ್ಲದಿದ್ದರೆ 2 ಒತ್ತಿ.',
};

function buildQuestions(askExtra, kn = false) {
  const qs = [
    { key: 'state', multi: false, valid: range(1, 2),
      prompt: 'Press 1 if your farm is in Karnataka, or press 2 for another state.' },
    { key: 'age', multi: true, valid: range(18, 100),
      prompt: 'Enter your age in years, then press hash.' },
    { key: 'category', multi: false, valid: range(1, 5),
      prompt: 'Press 1 for General, 2 for S C, 3 for S T, 4 for O B C, or 5 for Minority.' },
    { key: 'acres', multi: true, valid: range(0, 500),
      prompt: 'Enter your land in whole acres, then press hash. Press 0 if you have no land.' },
    { key: 'income', multi: false, valid: range(1, 5),
      prompt: 'Yearly family income. Press 1 for below 1 lakh, 2 for 1 to 3 lakh, 3 for 3 to 6 lakh, ' +
              '4 for 6 to 8 lakh, or 5 for above 8 lakh.' },
    { key: 'crop', multi: false, valid: range(1, 4),
      prompt: 'Main crop. Press 1 for Kharif, 2 for Rabi, 3 for millets, or 4 for other.' },
  ];
  if (askExtra) {
    qs.push(
      { key: 'fruits', multi: false, valid: range(1, 2),
        prompt: 'Do you have a FRUITS ID? Press 1 for yes, or 2 for no.' },
      { key: 'bank', multi: false, valid: range(1, 2),
        prompt: 'Is your bank account linked with Aadhaar? Press 1 for yes, or 2 for no.' },
    );
  }
  if (kn) qs.forEach((q) => { q.prompt = PROMPTS_KN[q.key] || q.prompt; });
  return qs;
}

// Kannada for the "where to apply" text (not translated in the database). DRAFT: have a native speaker review it.
const KN_WHERE = {
  'PM-KISAN Portal or Common Service Centres (CSCs)': 'ಪಿಎಂ-ಕಿಸಾನ್ ಪೋರ್ಟಲ್ ಅಥವಾ ಸಾಮಾನ್ಯ ಸೇವಾ ಕೇಂದ್ರಗಳು (CSC)',
  'PMFBY Portal, Banks, or CSCs': 'ಪಿಎಂಎಫ್‌ಬಿವೈ ಪೋರ್ಟಲ್, ಬ್ಯಾಂಕ್‌ಗಳು ಅಥವಾ ಸಾಮಾನ್ಯ ಸೇವಾ ಕೇಂದ್ರಗಳು',
  'Commercial Banks, Cooperative Banks, Regional Rural Banks': 'ವಾಣಿಜ್ಯ ಬ್ಯಾಂಕ್‌ಗಳು, ಸಹಕಾರಿ ಬ್ಯಾಂಕ್‌ಗಳು, ಪ್ರಾದೇಶಿಕ ಗ್ರಾಮೀಣ ಬ್ಯಾಂಕ್‌ಗಳು',
  'State Agriculture/Horticulture Department portals': 'ರಾಜ್ಯ ಕೃಷಿ/ತೋಟಗಾರಿಕೆ ಇಲಾಖೆಯ ಪೋರ್ಟಲ್‌ಗಳು',
  'Local Agriculture Office / Village Panchayat': 'ಸ್ಥಳೀಯ ಕೃಷಿ ಕಚೇರಿ / ಗ್ರಾಮ ಪಂಚಾಯಿತಿ',
  'District Agriculture Office': 'ಜಿಲ್ಲಾ ಕೃಷಿ ಕಚೇರಿ',
  'agrimachinery.nic.in (or state equivalent portal)': 'agrimachinery.nic.in (ಅಥವಾ ರಾಜ್ಯದ ಸಮಾನ ಪೋರ್ಟಲ್)',
  'State Nodal Agencies for Renewable Energy': 'ನವೀಕರಿಸಬಹುದಾದ ಇಂಧನದ ರಾಜ್ಯ ನೋಡಲ್ ಸಂಸ್ಥೆಗಳು',
  'Raitha Samparka Kendra (RSK)': 'ರೈತ ಸಂಪರ್ಕ ಕೇಂದ್ರ (ಆರ್‌ಎಸ್‌ಕೆ)',
  'State Scholarship Portal (SSP) Karnataka': 'ಕರ್ನಾಟಕ ರಾಜ್ಯ ವಿದ್ಯಾರ್ಥಿವೇತನ ಪೋರ್ಟಲ್ (SSP)',
  'Raitha Samparka Kendra / Online Portal': 'ರೈತ ಸಂಪರ್ಕ ಕೇಂದ್ರ / ಆನ್‌ಲೈನ್ ಪೋರ್ಟಲ್',
  'Primary Agricultural Credit Cooperative Society (PACS)': 'ಪ್ರಾಥಮಿಕ ಕೃಷಿ ಪತ್ತಿನ ಸಹಕಾರ ಸಂಘ (PACS)',
  'Local Agriculture Department': 'ಸ್ಥಳೀಯ ಕೃಷಿ ಇಲಾಖೆ',
  'NMNF Portal': 'ಎನ್‌ಎಂಎನ್‌ಎಫ್ ಪೋರ್ಟಲ್',
  'Samrakshane Portal, Grama One, or Banks': 'ಸಂರಕ್ಷಣೆ ಪೋರ್ಟಲ್, ಗ್ರಾಮ ಒನ್ ಅಥವಾ ಬ್ಯಾಂಕ್‌ಗಳು',
  'Respective SC/ST/OBC/Minorities Development Corporations': 'ಆಯಾ ಎಸ್‌ಸಿ/ಎಸ್‌ಟಿ/ಒಬಿಸಿ/ಅಲ್ಪಸಂಖ್ಯಾತರ ಅಭಿವೃದ್ಧಿ ನಿಗಮಗಳು',
  'Agriculture Department / Raitha Samparka Kendra': 'ಕೃಷಿ ಇಲಾಖೆ / ರೈತ ಸಂಪರ್ಕ ಕೇಂದ್ರ',
};
const knWhere = (text) => KN_WHERE[(text || '').trim()] || text;

// ── Kannada fallback for eligibility results ────────────────────────────────
// Used only when the server answers an eligibility check in English although Kannada was asked for
// (for example an older backend build). It rebuilds the chips and the spoken sentence in Kannada.
const KN_CATEGORY = ['ಸಾಮಾನ್ಯ', 'ಎಸ್‌ಸಿ', 'ಎಸ್‌ಟಿ', 'ಒಬಿಸಿ', 'ಅಲ್ಪಸಂಖ್ಯಾತ'];
const KN_INCOME = ['₹1 ಲಕ್ಷದವರೆಗೆ', '₹1–3 ಲಕ್ಷ', '₹3–6 ಲಕ್ಷ', '₹6–8 ಲಕ್ಷ', '₹8 ಲಕ್ಷಕ್ಕಿಂತ ಹೆಚ್ಚು'];
const KN_CROP = ['ಮುಂಗಾರು', 'ಹಿಂಗಾರು', 'ಸಿರಿಧಾನ್ಯ', 'ಇತರೆ'];

function knFarmerInputs(a) {
  const m = {};
  if (a.state >= 1 && a.state <= 2) m['ರಾಜ್ಯ'] = a.state === 1 ? 'ಕರ್ನಾಟಕ' : 'ಇತರೆ';
  if (a.age >= 1 && a.age <= 120) m['ವಯಸ್ಸು'] = `${a.age} ವರ್ಷ`;
  if (a.category >= 1 && a.category <= 5) m['ವರ್ಗ'] = KN_CATEGORY[a.category - 1];
  if (a.acres >= 0 && a.acres <= 500) m['ಜಮೀನು'] = a.acres === 0 ? 'ಜಮೀನು ಇಲ್ಲ' : `${a.acres} ಎಕರೆ`;
  if (a.income >= 1 && a.income <= 5) m['ಆದಾಯ'] = KN_INCOME[a.income - 1];
  if (a.crop >= 1 && a.crop <= 4) m['ಬೆಳೆ'] = KN_CROP[a.crop - 1];
  return m;
}

function knEligibilityText(results) {
  const n = results.length;
  if (n === 0) {
    return 'ನಿಮ್ಮ ಉತ್ತರಗಳ ಆಧಾರದ ಮೇಲೆ ಹೊಂದುವ ಯೋಜನೆ ಸಿಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ನಿಮ್ಮ ಸ್ಥಳೀಯ ಕೃಷಿ ಕಚೇರಿಗೆ ಭೇಟಿ ನೀಡಿ.';
  }
  const shown = Math.min(3, n);
  let t = `ನಿಮ್ಮ ಉತ್ತರಗಳ ಆಧಾರದ ಮೇಲೆ ನೀವು ${n}${n === 1 ? ' ಯೋಜನೆಗೆ' : ' ಯೋಜನೆಗಳಿಗೆ'} ಅರ್ಹರಾಗಿರಬಹುದು. `;
  t += n === 1 ? 'ಅದು ' : (n > shown ? 'ಅವುಗಳಲ್ಲಿ ' : 'ಅವು ');
  for (let i = 0; i < shown; i++) {
    if (i > 0) t += i === shown - 1 ? ' ಮತ್ತು ' : ', ';
    t += results[i].name;
  }
  t += n > shown ? ' ಸೇರಿವೆ. ' : '. ';
  t += 'ಇದು ಕೇವಲ ಮಾರ್ಗದರ್ಶನ. ದಯವಿಟ್ಟು ನಿಮ್ಮ ಸ್ಥಳೀಯ ಕೃಷಿ ಕಚೇರಿಯಲ್ಲಿ ದೃಢಪಡಿಸಿಕೊಳ್ಳಿ.';
  return t.replace(/\u20B9/g, 'ರೂಪಾಯಿ ').replace(/%/g, ' ಶೇಕಡಾ').replace(/&/g, ' ಮತ್ತು ').replace(/\s+/g, ' ').trim();
}

export default function IvrKeypad({ apiBase = '', askExtra = false, onLangChange }) {
  const { lang: siteLang } = useLanguage();
  const [lang, setLang] = useState(siteLang === 'kn' ? 'kn' : 'en');   // IVR voice language: 'kn' | 'en'
  const [noKnVoice, setNoKnVoice] = useState(false);  // true when the browser has no Kannada voice
  const [mode, setMode] = useState('scheme');       // 'scheme' | 'eligibility'
  const [inCall, setInCall] = useState(false);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [buffer, setBuffer] = useState('');
  const [answers, setAnswers] = useState({});
  const [log, setLog] = useState([]);

  // Scheme-information menu state
  const [group, setGroup] = useState(null);         // null = main menu, 1 = Central, 2 = Karnataka state
  const [page, setPage] = useState(0);
  const [options, setOptions] = useState([]);       // [{key, label}] for the menu on screen
  const [menuText, setMenuText] = useState('');     // spoken text of the current menu, for repeating

  // Live Dashboard state
  const [spokenText, setSpokenText] = useState('');
  const [charIndex, setCharIndex] = useState(-1);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [dashMode, setDashMode] = useState('MENU'); // 'MENU' | 'SCHEME_INFO' | 'ELIGIBILITY_RESULTS'
  const [activeScheme, setActiveScheme] = useState(null);
  const [matchedSchemes, setMatchedSchemes] = useState([]);
  const [farmerInputs, setFarmerInputs] = useState({});
  const [linkById, setLinkById] = useState({});   // scheme id -> official website, for the "Visit official website" links

  const kn = lang === 'kn';
  const ui = UI[kn ? 'kn' : 'en'];

  // Load id -> official website once (from the schemes table, official_link), so every scheme card can link to it.
  useEffect(() => {
    let cancelled = false;
    fetch(`${apiBase}/api/schemes`)
      .then((res) => (res.ok ? res.json() : []))
      .then((list) => {
        if (cancelled || !Array.isArray(list)) return;
        const map = {};
        list.forEach((x) => {
          if (x.id != null && typeof x.officialLink === 'string' && /^https?:\/\//i.test(x.officialLink.trim())) {
            map[x.id] = x.officialLink.trim();
          }
        });
        setLinkById(map);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [apiBase]);
  const questions = buildQuestions(askExtra, kn);

  function speakSynced(text) {
    setSpokenText(text);
    setCharIndex(-1);
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    if (!text) {
      setIsSpeaking(false);
      return;
    }

    const u = new SpeechSynthesisUtterance(text);
    const wanted = kn ? 'kn-IN' : 'en-IN';
    const prefix = kn ? 'kn' : 'en';
    const voices = window.speechSynthesis.getVoices();
    // Some Android builds report 'kn_IN' with an underscore, so normalise before comparing.
    const norm = (v) => v.lang.replace('_', '-');
    const voice = voices.find((v) => norm(v) === wanted) || voices.find((v) => norm(v).startsWith(prefix));
    if (voice) u.voice = voice;
    u.lang = voice ? norm(voice) : wanted;
    u.rate = kn ? 0.9 : 1;
    if (kn) setNoKnVoice(voices.length > 0 && !voice);

    u.onstart = () => setIsSpeaking(true);
    u.onboundary = (e) => {
      if (e.name === 'word') setCharIndex(e.charIndex);
    };
    u.onend = () => {
      setIsSpeaking(false);
      setCharIndex(-1);
    };
    u.onerror = () => {
      setIsSpeaking(false);
      setCharIndex(-1);
    };

    window.speechSynthesis.speak(u);
  }

  function say(text) {
    setLog((l) => [...l, text]);
    speakSynced(text);
  }

  // Returns { text, options, level, mode, scheme, results, farmer_inputs }. Never throws.
  async function callApi(path, init) {
    setBusy(true);
    try {
      const res = await fetch(`${apiBase}${path}`, init);
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        return { text: ui.unavailable, options: null };
      }
      return {
        text: data?.gather_prompt?.text || ui.wrong,
        options: data?.options || null,
        level: data?.level || null,
        dashMode: data?.mode || 'MENU',
        scheme: data?.scheme || null,
        results: data?.results || [],
        farmerInputs: data?.farmer_inputs || {},
        lang: data?.lang || null,
      };
    } catch {
      return { text: ui.unreachable, options: null };
    } finally {
      setBusy(false);
    }
  }

  // Load a menu from the server and make it the current one.
  async function loadMenu(nextGroup, nextPage) {
    const parts = [];
    if (nextGroup != null) parts.push(`group=${nextGroup}`, `page=${nextPage}`);
    if (kn) parts.push('lang=kn');
    const query = parts.length ? `?${parts.join('&')}` : '';
    const r = await callApi(`/api/ivr/menu${query}`);
    setDashMode('MENU');
    setActiveScheme(null);
    if (r.options) {
      const isMain = r.level !== 'list';
      setGroup(isMain ? null : nextGroup);
      setPage(isMain ? 0 : nextPage);
      setOptions(r.options);
      setMenuText(r.text);
    }
    say(r.text);
  }

  function startCall() {
    setInCall(true);
    setLog([]);
    setBuffer('');
    setAnswers({});
    setStep(0);
    setGroup(null);
    setPage(0);
    setOptions([]);
    setDashMode('MENU');
    setActiveScheme(null);
    setMatchedSchemes([]);
    setFarmerInputs({});
    if (mode === 'scheme') {
      loadMenu(null, 0);
    } else {
      say(ui.welcomeElig + questions[0].prompt);
    }
  }

  function endCall() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setCharIndex(-1);
    setInCall(false);
    setBuffer('');
  }

  async function pressScheme(k) {
    const offered = options.some((o) => o.key === k);

    if (group == null) {                                   // main menu
      if (k === '0') { say(menuText); return; }            // repeat
      if (offered) { await loadMenu(Number(k), 0); return; }
    } else {                                               // list of schemes
      if (k === '0') { await loadMenu(null, 0); return; }  // back to main menu
      if (k === '9' && offered) { await loadMenu(group, page + 1); return; }
      if (offered) {
        const r = await callApi(`/api/ivr/scheme?group=${group}&page=${page}&digits=${k}${kn ? '&lang=kn' : ''}`);
        if (r.scheme) {
          setDashMode('SCHEME_INFO');
          setActiveScheme(r.scheme);
        }
        say(r.text);
        return;
      }
    }
    say(ui.badKey + menuText);
  }

  // If the server replied in English although Kannada was chosen, rebuild the result in Kannada here:
  // scheme names and descriptions come from the existing /api/schemes?lang=kn endpoint.
  async function toKannadaEligibility(r, answers) {
    try {
      const res = await fetch(`${apiBase}/api/schemes?lang=kn`);
      if (!res.ok) console.warn('Kannada fallback: /api/schemes?lang=kn returned', res.status);
      const list = res.ok ? await res.json() : [];
      const byId = new Map((Array.isArray(list) ? list : []).map((x) => [x.id, x]));
      const results = (r.results || []).map((x) => {
        const t = byId.get(x.id);
        return t ? { ...x, name: t.name || x.name, benefit: t.description || x.benefit } : x;
      });
      return { ...r, results, farmerInputs: knFarmerInputs(answers), text: knEligibilityText(results) };
    } catch (e) {
      console.warn('Kannada fallback failed', e);
      return r;
    }
  }

  async function submit(value) {
    const q = questions[step];
    if (!q.valid(value)) {
      setBuffer('');
      say(ui.invalid + q.prompt);
      return;
    }
    const next = { ...answers, [q.key]: Number(value) };
    setBuffer('');
    if (step + 1 < questions.length) {
      setAnswers(next);
      setStep(step + 1);
      say(questions[step + 1].prompt);
      return;
    }
    // Last answer: send everything in a POST body (never in the URL).
    let r = await callApi(`/api/ivr/eligibility${kn ? '?lang=kn' : ''}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(next),
    });
    if (kn && r.dashMode === 'ELIGIBILITY_RESULTS' && r.lang !== 'kn') {
      r = await toKannadaEligibility(r, next);
    }
    setDashMode('ELIGIBILITY_RESULTS');
    setMatchedSchemes(r.results || []);
    setFarmerInputs(r.farmerInputs || {});
    say(r.text + ui.goodbye);
    setInCall(false);
  }

  function press(k) {
    if (!inCall || busy) return;
    if (mode === 'scheme') {
      pressScheme(k);
      return;
    }
    const q = questions[step];
    if (q.multi) {
      if (/^[0-9]$/.test(k)) setBuffer((b) => (b + k).slice(0, 3));
      else if (k === '*') setBuffer('');
      else if (k === '#') submit(buffer);
    } else if (/^[0-9]$/.test(k)) {
      submit(k);
    }
  }

  // Physical keyboard works while a call is active.
  useEffect(() => {
    if (!inCall) return undefined;
    const onKey = (e) => {
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (/^[0-9*#]$/.test(e.key)) press(e.key);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Tell the page (IvrDemo) which language is chosen, so its heading follows the toggle.
  useEffect(() => {
    if (onLangChange) onLangChange(lang);
  }, [lang]); // eslint-disable-line react-hooks/exhaustive-deps

  // Chrome loads the voice list lazily; ask once so it is ready when the call starts.
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.getVoices();
  }, []);

  // Stop speaking when leaving the page.
  useEffect(() => () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
  }, []);

  function renderHighlightedSpeech() {
    if (!spokenText) {
      return <span className="dash-muted">{ui.pressCall}</span>;
    }
    if (!isSpeaking || charIndex < 0) {
      return <span className={isSpeaking ? 'dash-sentence-active' : ''}>{spokenText}</span>;
    }
    const before = spokenText.slice(0, charIndex);
    const rest = spokenText.slice(charIndex);
    const match = rest.match(/^(\S+)([\s\S]*)/);
    if (!match) return <span>{spokenText}</span>;

    return (
      <>
        <span>{before}</span>
        <mark className="dash-word-active">{match[1]}</mark>
        <span>{match[2]}</span>
      </>
    );
  }

  const lastPrompt = log.length ? log[log.length - 1] : ui.choose;
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];

  return (
    <div className="ivr-workspace">
      {/* LEFT COLUMN: Existing IVR Phone Keypad */}
      <div className="ivr">
        <div className="ivr-modes" role="radiogroup" aria-label={ui.ariaMode}>
          <button type="button" role="radio" aria-checked={mode === 'scheme'} disabled={inCall}
                  className={mode === 'scheme' ? 'ivr-mode active' : 'ivr-mode'}
                  onClick={() => setMode('scheme')}>{ui.modeScheme}</button>
          <button type="button" role="radio" aria-checked={mode === 'eligibility'} disabled={inCall}
                  className={mode === 'eligibility' ? 'ivr-mode active' : 'ivr-mode'}
                  onClick={() => setMode('eligibility')}>{ui.modeElig}</button>
        </div>

        <div className="ivr-modes" role="radiogroup" aria-label={ui.ariaLang}>
          <button type="button" role="radio" aria-checked={lang === 'kn'} disabled={inCall}
                  className={lang === 'kn' ? 'ivr-mode active' : 'ivr-mode'}
                  onClick={() => setLang('kn')}>ಕನ್ನಡ</button>
          <button type="button" role="radio" aria-checked={lang === 'en'} disabled={inCall}
                  className={lang === 'en' ? 'ivr-mode active' : 'ivr-mode'}
                  onClick={() => setLang('en')}>English</button>
        </div>
        {kn && noKnVoice && <p className="ivr-note">{ui.noVoice}</p>}

        <div className="ivr-phone">
          <div className="ivr-screen" aria-live="polite">
            <p className="ivr-prompt">{lastPrompt}</p>
            {inCall && mode === 'eligibility' && questions[step]?.multi && (
              <p className="ivr-buffer">{ui.typing(buffer)}</p>
            )}
            {inCall && mode === 'eligibility' && (
              <p className="ivr-step">{ui.questionOf(step + 1, questions.length)}</p>
            )}
            {busy && <p className="ivr-step">{ui.wait}</p>}
          </div>

          {mode === 'scheme' && inCall && options.length > 0 && (
            <ul className="ivr-menu">
              {options.map((o) => <li key={o.key}><strong>{o.key}</strong> {o.label}</li>)}
              <li><strong>0</strong> {group == null ? ui.menuRepeat : ui.menuMain}</li>
            </ul>
          )}

          <div className="ivr-keys">
            {keys.map((k) => (
              <button type="button" key={k} className="ivr-key" disabled={!inCall || busy}
                      onClick={() => press(k)} aria-label={ui.ariaKey(k)}>{k}</button>
            ))}
          </div>

          <div className="ivr-actions">
            {!inCall
              ? <button type="button" className="ivr-call" onClick={startCall}>{ui.call}</button>
              : <button type="button" className="ivr-end" onClick={endCall}>{ui.endCall}</button>}
          </div>
        </div>

        {log.length > 1 && (
          <details className="ivr-log">
            <summary>{ui.transcript}</summary>
            <ol>{log.map((t, i) => <li key={i}>{t}</li>)}</ol>
          </details>
        )}

        <p className="ivr-note">
          {ui.demoNote}
        </p>
      </div>

      {/* RIGHT COLUMN: Live Synchronized Dashboard */}
      <aside className="ivr-dashboard" aria-label={ui.ariaDash}>
        {/* Panel 1: Now Speaking */}
        <section className="dash-card">
          <div className="dash-card-head">
            <div className="dash-title-row">
              <span className={`dash-pulse ${isSpeaking ? 'speaking' : ''}`} />
              <h3>{ui.nowSpeaking}</h3>
            </div>
            {spokenText && (
              <button type="button" className="dash-replay" onClick={() => speakSynced(spokenText)}>
                {ui.repeat}
              </button>
            )}
          </div>
          <p className="dash-caption">{renderHighlightedSpeech()}</p>
        </section>

        {/* Panel 2: Scheme Information Card */}
        {dashMode === 'SCHEME_INFO' && activeScheme && (
          <section className="dash-card dash-scheme-card">
            <div className="dash-scheme-top">
              <h3>{activeScheme.name}</h3>
              <span className={`dash-badge ${activeScheme.level?.toLowerCase() === 'central' ? 'central' : 'state'}`}>
                {kn
                  ? `${activeScheme.level?.toLowerCase() === 'central' ? ui.central : ui.state} ${ui.schemeWord}`
                  : `${activeScheme.level} ${ui.schemeWord}`}
              </span>
            </div>
            <div className="dash-scheme-details">
              <p><strong>{ui.detail}</strong> {activeScheme.benefit || ui.noDetails}</p>
              {activeScheme.whereToApply && (
                <p><strong>{ui.apply}</strong> {kn ? knWhere(activeScheme.whereToApply) : activeScheme.whereToApply}</p>
              )}
              {linkById[activeScheme.id] && (
                <p>
                  <a className="dash-result-link" href={linkById[activeScheme.id]} target="_blank" rel="noopener noreferrer">
                    {ui.officialSite}
                  </a>
                </p>
              )}
            </div>
          </section>
        )}

        {/* Panel 3: Eligibility Results & Farmer Inputs */}
        {dashMode === 'ELIGIBILITY_RESULTS' && (
          <section className="dash-card">
            <h3>{ui.eligTitle}</h3>

            {Object.keys(farmerInputs).length > 0 && (
              <div className="dash-inputs">
                <span className="dash-inputs-label">{ui.eligInputs}</span>
                <div className="dash-chips">
                  {Object.entries(farmerInputs).map(([k, v]) => (
                    <span key={k} className="dash-chip">{k}: <strong>{v}</strong></span>
                  ))}
                </div>
              </div>
            )}

            {matchedSchemes.length === 0 ? (
              <p className="dash-muted">{ui.noMatch}</p>
            ) : (
              <div className="dash-results-list">
                <p className="dash-results-count">
                  {ui.found(matchedSchemes.length, matchedSchemes.length > 3)}
                </p>
                {matchedSchemes.map((s, idx) => (
                  <div key={s.id || idx} className={`dash-result-item ${s.spoken ? 'spoken' : ''}`}>
                    <div className="dash-result-top">
                      <strong>{s.name}</strong>
                      <div className="dash-badges">
                        <span className={`dash-badge ${s.level?.toLowerCase() === 'central' ? 'central' : 'state'}`}>
                          {kn ? (s.level?.toLowerCase() === 'central' ? ui.central : ui.state) : s.level}
                        </span>
                        {s.spoken && <span className="dash-badge-spoken">{ui.spoken}</span>}
                      </div>
                    </div>
                    {s.benefit && <p className="dash-result-benefit">{s.benefit}</p>}
                    {s.whereToApply && <small className="dash-result-apply">{ui.applyAt} {kn ? knWhere(s.whereToApply) : s.whereToApply}</small>}
                    {linkById[s.id] && (
                      <a className="dash-result-link" href={linkById[s.id]} target="_blank" rel="noopener noreferrer">
                        {ui.officialSite}
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </aside>
    </div>
  );
}