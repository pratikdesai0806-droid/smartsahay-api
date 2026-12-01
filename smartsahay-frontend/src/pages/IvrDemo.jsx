import { useState } from 'react';
import IvrKeypad from '../components/IvrKeypad';

// Same base URL the rest of the app uses (see src/services/api.js and .env)
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080/smartsahay';

const HEADING = {
  en: {
    title: 'Voice Helpline (Demo)',
    sub: 'Press Call, then use the keypad or your keyboard. Prompts are read aloud.',
  },
  kn: {
    title: 'ಧ್ವನಿ ಸಹಾಯವಾಣಿ (ಡೆಮೊ)',
    sub: 'ಕರೆ ಒತ್ತಿ, ನಂತರ ಕೀಪ್ಯಾಡ್ ಅಥವಾ ಕೀಬೋರ್ಡ್ ಬಳಸಿ. ಸೂಚನೆಗಳನ್ನು ಜೋರಾಗಿ ಓದಲಾಗುತ್ತದೆ.',
  },
};

export default function IvrDemo() {
  // The keypad owns the language toggle and reports changes here so the page heading follows it.
  const [lang, setLang] = useState('en');
  const h = HEADING[lang === 'kn' ? 'kn' : 'en'];

  return (
    <div style={{ padding: '2rem 1rem' }}>
      <h1 style={{ textAlign: 'center', marginBottom: '0.25rem' }}>{h.title}</h1>
      <p style={{ textAlign: 'center', marginBottom: '1.5rem' }}>{h.sub}</p>
      <IvrKeypad apiBase={API_BASE} askExtra={false} onLangChange={setLang} />
    </div>
  );
}