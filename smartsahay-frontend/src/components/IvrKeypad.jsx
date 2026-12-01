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
  },
};

/**
 * Simulated IVR: an on-screen phone keypad that speaks prompts with the browser's
 * speechSynthesis and displays a synchronized live dashboard beside the keypad.
 */

const range = (min, max) => (d) => d !== '' && Number(d) >= min && Number(d) <= max;

function buildQuestions(askExtra) {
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
  return qs;
}

export default function IvrKeypad({ apiBase = '', askExtra = false }) {
  const questions = buildQuestions(askExtra);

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

  // Kannada applies to scheme information only; the eligibility questions are still English (next step).
  const kn = lang === 'kn' && mode === 'scheme';
  const ui = UI[kn ? 'kn' : 'en'];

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
      say('Welcome to Smart Sahay. I will ask a few questions to find schemes for you. ' + questions[0].prompt);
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

  async function submit(value) {
    const q = questions[step];
    if (!q.valid(value)) {
      setBuffer('');
      say('Sorry, that is not valid. ' + q.prompt);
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
    const r = await callApi('/api/ivr/eligibility', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(next),
    });
    setDashMode('ELIGIBILITY_RESULTS');
    setMatchedSchemes(r.results || []);
    setFarmerInputs(r.farmerInputs || {});
    say(r.text + ' Thank you for calling Smart Sahay. Goodbye.');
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
        <div className="ivr-modes" role="radiogroup" aria-label="IVR mode">
          <button type="button" role="radio" aria-checked={mode === 'scheme'} disabled={inCall}
                  className={mode === 'scheme' ? 'ivr-mode active' : 'ivr-mode'}
                  onClick={() => setMode('scheme')}>Scheme information</button>
          <button type="button" role="radio" aria-checked={mode === 'eligibility'} disabled={inCall}
                  className={mode === 'eligibility' ? 'ivr-mode active' : 'ivr-mode'}
                  onClick={() => setMode('eligibility')}>Check eligibility</button>
        </div>

        <div className="ivr-modes" role="radiogroup" aria-label="Voice language">
          <button type="button" role="radio" aria-checked={lang === 'kn'} disabled={inCall}
                  className={lang === 'kn' ? 'ivr-mode active' : 'ivr-mode'}
                  onClick={() => setLang('kn')}>ಕನ್ನಡ</button>
          <button type="button" role="radio" aria-checked={lang === 'en'} disabled={inCall}
                  className={lang === 'en' ? 'ivr-mode active' : 'ivr-mode'}
                  onClick={() => setLang('en')}>English</button>
        </div>
        {lang === 'kn' && mode === 'eligibility' && (
          <p className="ivr-note">Kannada voice for the eligibility questions is coming in the next step; this mode is still English.</p>
        )}
        {kn && noKnVoice && (
          <p className="ivr-note">
            This device has no Kannada voice, so the browser may stay silent or read in English.
            Use Chrome on an Android phone, or install a Kannada voice. The Kannada text still shows on the dashboard.
          </p>
        )}

        <div className="ivr-phone">
          <div className="ivr-screen" aria-live="polite">
            <p className="ivr-prompt">{lastPrompt}</p>
            {inCall && mode === 'eligibility' && questions[step]?.multi && (
              <p className="ivr-buffer">Typing: {buffer || '…'} (press # to confirm, * to clear)</p>
            )}
            {inCall && mode === 'eligibility' && (
              <p className="ivr-step">Question {step + 1} of {questions.length}</p>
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
                      onClick={() => press(k)} aria-label={`Key ${k}`}>{k}</button>
            ))}
          </div>

          <div className="ivr-actions">
            {!inCall
              ? <button type="button" className="ivr-call" onClick={startCall}>📞 Call</button>
              : <button type="button" className="ivr-end" onClick={endCall}>End call</button>}
          </div>
        </div>

        {log.length > 1 && (
          <details className="ivr-log">
            <summary>Call transcript</summary>
            <ol>{log.map((t, i) => <li key={i}>{t}</li>)}</ol>
          </details>
        )}

        <p className="ivr-note">
          Demo mode: this simulates a phone helpline in your browser. It is not a real phone number.
          Results are indicative only; please confirm with your local agriculture office.
        </p>
      </div>

      {/* RIGHT COLUMN: Live Synchronized Dashboard */}
      <aside className="ivr-dashboard" aria-label="Live IVR display">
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
              <p><strong>{ui.detail}</strong> {activeScheme.benefit || 'Details available at agriculture office.'}</p>
              {activeScheme.whereToApply && (
                <p><strong>{ui.apply}</strong> {activeScheme.whereToApply}</p>
              )}
            </div>
          </section>
        )}

        {/* Panel 3: Eligibility Results & Farmer Inputs */}
        {dashMode === 'ELIGIBILITY_RESULTS' && (
          <section className="dash-card">
            <h3>Eligibility Results</h3>

            {Object.keys(farmerInputs).length > 0 && (
              <div className="dash-inputs">
                <span className="dash-inputs-label">Entered farmer details:</span>
                <div className="dash-chips">
                  {Object.entries(farmerInputs).map(([k, v]) => (
                    <span key={k} className="dash-chip">{k}: <strong>{v}</strong></span>
                  ))}
                </div>
              </div>
            )}

            {matchedSchemes.length === 0 ? (
              <p className="dash-muted">No matching schemes found for the entered criteria.</p>
            ) : (
              <div className="dash-results-list">
                <p className="dash-results-count">
                  Found <strong>{matchedSchemes.length}</strong> eligible {matchedSchemes.length === 1 ? 'scheme' : 'schemes'}
                  {matchedSchemes.length > 3 ? ' (top 3 read aloud):' : ':'}
                </p>
                {matchedSchemes.map((s, idx) => (
                  <div key={s.id || idx} className={`dash-result-item ${s.spoken ? 'spoken' : ''}`}>
                    <div className="dash-result-top">
                      <strong>{s.name}</strong>
                      <div className="dash-badges">
                        <span className={`dash-badge ${s.level?.toLowerCase() === 'central' ? 'central' : 'state'}`}>
                          {s.level}
                        </span>
                        {s.spoken && <span className="dash-badge-spoken">🔊 Spoken</span>}
                      </div>
                    </div>
                    {s.benefit && <p className="dash-result-benefit">{s.benefit}</p>}
                    {s.whereToApply && <small className="dash-result-apply">Apply at: {s.whereToApply}</small>}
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