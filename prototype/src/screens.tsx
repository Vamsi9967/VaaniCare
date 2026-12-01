import { useEffect, useRef, useState } from 'react';
import { useFlow, type ScreenId } from './flow';
import { LANGS, langInfo, tr, type Lang } from './i18n';
import { log } from './log';
import { dateFrom, digitsFrom, has, isoDate, nameFrom, spellDigits, type SpokenDate } from './voice/parse';
import { useScreenVoice, useVoice, type Line } from './voice/VoiceProvider';
import { P1, P2, P3, P4 } from './rx';
import { H0, NT, ST } from './home';
import { N1, N2, N3, N4, N5 } from './nav';
import { V1, V2 } from './visit';
import { B0, B1, B2, B3, B4, B5, B6 } from './appt';
import { C1, C2, C3, Y1, Y2, Y3 } from './care';
import { HA, HD, HP, SOS } from './help';
import { Dock, Header, Icon, Logo, Radio, Screen, SystemAlert, Toggle } from './ui';

const KNOWN_NUMBER = 'SRH20240718'; // demo record: Priya Sharma
const DEMO_CODE = '481726';
const NEW_USER_ID = 'SRH-2025-1142';

const formatApp = (d: string) => `SRH-${d.slice(0, 4)}${d.length > 4 ? '-' + d.slice(4, 8) : ''}`;
const appDigits = (s: string) => s.replace(/^SRH/i, '').replace(/\D/g, '').slice(0, 8);

function useTimer(fn: () => void, ms: number) {
  const f = useRef(fn);
  f.current = fn;
  useEffect(() => {
    const id = setTimeout(() => f.current(), ms);
    return () => clearTimeout(id);
  }, [ms]);
}

/* ---------------- Start (moderator) ---------------- */
export function Start() {
  const F = useFlow();
  const v = useVoice();
  return (
    <div className="screen center start">
      <Logo size={64} />
      <h1 className="brand">VaaniCare</h1>
      <p className="muted">Onboarding prototype · voice in English, Telugu, Hindi and Tamil</p>
      <button
        className="btn primary start-btn"
        onClick={() => {
          v.unlock(); // browsers only allow audio after a tap
          log('session', 'start');
          F.go('L0', { replace: true });
        }}
      >
        <span>Start session</span>
        <Icon name="arrow" size={22} />
      </button>
      <p className="fine">Turn the volume up. VaaniCare asks a question, then listens for your answer. You can also hold the mic button to talk.</p>
    </div>
  );
}

/* ---------------- L0 Launch ---------------- */
export function L0() {
  const F = useFlow();
  useScreenVoice(null);
  useTimer(() => F.go('A0', { replace: true }), 2200);
  return (
    <div className="screen center">
      <div className="launch">
        <Logo size={64} />
        <h1 className="brand">VaaniCare</h1>
        <p className="muted">{F.t('tagline')}</p>
      </div>
      <div className="launch-progress">
        <div className="bar" role="progressbar" aria-label={F.t('loading')}><i /></div>
        <span className="fine">{F.t('loading')}</span>
      </div>
    </div>
  );
}

/* ---------------- A0 Language & voice ---------------- */
export function A0() {
  const F = useFlow();
  const v = useVoice();
  // All four languages are offered up front, each one inviting the patient in
  // their own language. Offering only some of them first means a Hindi or Tamil
  // speaker hears nothing they recognise and has no idea the app is for them.
  const ask: Line[] = [
    { lang: 'en', text: tr('en', 'say.a0.intro.en') },
    { lang: 'te', text: tr('te', 'say.a0.intro.native') },
    { lang: 'hi', text: tr('hi', 'say.a0.intro.native') },
    { lang: 'ta', text: tr('ta', 'say.a0.intro.native') },
  ];
  // On silence, the same invitation again — short, and still in all four.
  const askMore: Line[] = [
    { lang: 'te', text: tr('te', 'say.a0.intro.native') },
    { lang: 'hi', text: tr('hi', 'say.a0.intro.native') },
    { lang: 'ta', text: tr('ta', 'say.a0.intro.native') },
    { lang: 'en', text: tr('en', 'say.a0.intro.again') },
  ];
  // The language VaaniCare heard and is checking with the user ("Shall we continue in Telugu?").
  const pending = useRef<Lang | null>(null);
  const [, rerender] = useState(0);

  /** Switch everything to this language and check with the user, in that language. */
  const confirm = (l: Lang) => {
    pending.current = l;
    rerender((n) => n + 1);
    v.setLang(l);
    log('intent', `language ${l}: confirming`);
    v.say([{ lang: l, text: tr(l, 'say.a0.confirm') }]);
  };
  /** Language agreed: say so in that language, then move on. Everything after this is in that language. */
  const accept = (l: Lang) => {
    pending.current = null;
    v.setLang(l);
    log('intent', `language ${l}: accepted`);
    if (!langInfo(l).voice) return F.go('A0b');
    v.say([{ lang: l, text: tr(l, 'say.a0.chosen') }], { listen: false }).then((done) => done && F.go('A0b'));
  };
  const askAgain = () => {
    pending.current = null;
    rerender((n) => n + 1);
    v.setLang('en');
    v.say(ask);
  };
  // Tapping a language only selects it and says so; the patient continues with the button.
  const choose = (l: Lang) => {
    pending.current = null;
    v.setLang(l);
    if (langInfo(l).voice) return v.say([{ lang: l, text: tr(l, 'say.a0.chosen') }], { listen: false });
    v.stop();
    return Promise.resolve(false);
  };
  const sample = () => v.say([{ lang: v.lang, text: tr(v.lang, 'say.sample') }]);
  const said = (t: string) => has(t, 'yes') || has(t, 'next');

  useScreenVoice(
    ask,
    (t) => {
      const picked = (['en', 'te', 'hi', 'ta', 'kn'] as Lang[]).find((l) => has(t, `lang_${l}` as const));
      if (picked) {
        // "Yes, I'm okay with Telugu" answers in one go; "Telugu" alone gets a quick check.
        if (said(t) || !langInfo(picked).voice) accept(picked);
        else confirm(picked);
        return true;
      }
      if (pending.current) {
        if (said(t)) return accept(pending.current), true;
        if (has(t, 'no')) return askAgain(), true;
        return false;
      }
      if (has(t, 'female') || has(t, 'male')) {
        const g = has(t, 'female') ? 'female' : 'male';
        v.setGender(g);
        setTimeout(sample, 50);
        return true;
      }
      if (has(t, 'sample')) return sample(), true;
      if (said(t)) return accept(v.lang), true;
      return false;
    },
    (n) => {
      // Nobody answered: ask once more (Hindi and Tamil, or repeat the check), then wait quietly.
      if (n > 1) return false;
      if (pending.current) v.say([{ lang: pending.current, text: tr(pending.current, 'say.a0.confirm') }]);
      else v.say(askMore);
      return true;
    },
  );

  return (
    <Screen
      header={<Header back={false} />}
      dock={<Dock label={F.t('continue')} onClick={() => F.go('A0b')} />}
    >
      <h1 className="title">{F.t('a0.title')}</h1>
      <p className="body">{F.t('a0.body')}</p>
      <div className="list" role="radiogroup" aria-label={F.t('a0.title')}>
        {LANGS.map((l) => (
          <button key={l.id} role="radio" aria-checked={v.lang === l.id} className="list-row" onClick={() => choose(l.id)}>
            <Radio on={v.lang === l.id} />
            <span className="row-text">
              <span className="row-title">{l.name}</span>
              <span className="row-sub" lang={l.locale}>{l.native} · {l.voice ? F.t('voiceAndText') : F.t('textOnly')}</span>
            </span>
            {v.lang === l.id && <Icon name="check" className="row-check" />}
          </button>
        ))}
      </div>
      <div className="section-label">{F.t('a0.voice')}</div>
      <div className="segmented" role="radiogroup">
        {(['female', 'male'] as const).map((g) => (
          <button key={g} role="radio" aria-checked={v.gender === g} className={v.gender === g ? 'on' : ''} onClick={() => v.setGender(g)}>
            {g === 'female' ? F.t('calmFemale') : F.t('calmMale')}
          </button>
        ))}
      </div>
      {langInfo(v.lang).voice && (
        <button className="btn soft" onClick={sample}>
          <span>{F.t('hearSample')}{v.lang === 'en' ? '' : ` · ${langInfo(v.lang).native}`}</span>
          <Icon name="speaker" size={20} />
        </button>
      )}
    </Screen>
  );
}

/* ---------------- A0b Choose my voice ----------------
 *
 * The app speaks all day to someone who cannot see it, so whose voice it is
 * matters. The design never asked; testers did. It is offered right after the
 * language, demonstrated in the voice itself rather than described, and it can
 * be changed later in settings.
 */
export function A0b() {
  const F = useFlow();
  const v = useVoice();
  const choices = v.deviceVoices[v.lang] ?? [];
  // Nothing to choose between on a phone with a single voice for this language:
  // say so and move on rather than offering a choice that changes nothing.
  const canChoose = v.engineKind === 'server' || choices.length > 1;

  // Set the voice, then demonstrate it IN that voice. The sample has to wait
  // for the new choice to be committed, or it plays in the old voice and the
  // patient hears the opposite of what they just asked for.
  const [picked, setPicked] = useState<'female' | 'male' | null>(null);
  useEffect(() => {
    if (!picked) return;
    v.say([F.line('say.vc.sample')], { listen: false }).then((done) => done && F.go('VS1'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked]);

  const choose = (g: 'female' | 'male') => {
    v.setGender(g);
    setPicked(g);
  };

  useScreenVoice([F.line(canChoose ? 'say.vc' : 'say.vc.none')], (t) => {
    if (!canChoose) return has(t, 'next') || has(t, 'yes') ? (F.go('VS1'), true) : false;
    if (has(t, 'female')) return choose('female'), true;
    if (has(t, 'male')) return choose('male'), true;
    if (has(t, 'yes') || has(t, 'next')) return F.go('VS1'), true;
    return false;
  });

  if (!canChoose) {
    return (
      <Screen header={<Header />} dock={<Dock label={F.t('continue')} onClick={() => F.go('VS1')} />}>
        <div className="hero-icon blue"><Icon name="speaker" size={30} /></div>
        <h1 className="title">{F.t('vc.title')}</h1>
        <p className="body">{F.t('say.vc.none')}</p>
      </Screen>
    );
  }

  return (
    <Screen header={<Header />} dock={<Dock label={F.t('continue')} onClick={() => F.go('VS1')} />}>
      <div className="hero-icon blue"><Icon name="speaker" size={30} /></div>
      <h1 className="title">{F.t('vc.title')}</h1>
      <p className="body">{F.t('vc.body')}</p>
      {(['female', 'male'] as const).map((g) => (
        <button key={g} className={`option ${v.gender === g ? 'on' : ''}`} onClick={() => choose(g)} aria-pressed={v.gender === g}>
          <span className="icon-chip blue"><Icon name="person" size={22} /></span>
          <span className="row-text">
            <span className="row-title">{F.t(g === 'female' ? 'vc.female' : 'vc.male')}</span>
          </span>
          <span className={`radio ${v.gender === g ? 'on' : ''}`}><Radio on={v.gender === g} /></span>
        </button>
      ))}
    </Screen>
  );
}

/* ---------------- VS1 Voice setup intro ---------------- */
export function VS1() {
  const F = useFlow();
  const v = useVoice();
  const later = () => {
    v.setAutoSpeak(false);
    v.setMicEnabled(false);
    F.go('A5');
  };
  // Touch only switches the voice off for the rest of setup, so a spoken "later" is always checked first.
  // (In Telugu and Tamil the word for "later" also means "next".)
  const checkingLater = useRef(false);
  useScreenVoice([F.line('say.vs1')], (t) => {
    if (checkingLater.current) {
      checkingLater.current = false;
      if (has(t, 'start') || has(t, 'no')) return F.go('VS2'), true;
      if (has(t, 'yes') || has(t, 'later')) return later(), true;
    }
    if (has(t, 'start') || has(t, 'next')) return F.go('VS2'), true;
    if (has(t, 'later')) {
      checkingLater.current = true;
      v.say([F.line('say.vs1.later')]);
      return true;
    }
    if (has(t, 'yes')) return F.go('VS2'), true;
    return false;
  });
  const items = [
    { icon: 'mic', tone: 'blue', t: 'vs1.i1', s: 'vs1.i1s' },
    { icon: 'speaker', tone: 'green', t: 'vs1.i2', s: 'vs1.i2s' },
    { icon: 'target', tone: 'amber', t: 'vs1.i3', s: 'vs1.i3s' },
    { icon: 'eye', tone: 'plain', t: 'vs1.i4', s: 'vs1.i4s' },
  ] as const;
  return (
    <Screen
      header={<Header back={false} />}
      dock={<Dock label={F.t('vs1.start')} onClick={() => F.go('VS2')} below={<button className="btn link" onClick={later}>{F.t('vs1.later')}</button>} />}
    >
      <h1 className="title">{F.t('vs1.title')}</h1>
      <p className="body">{F.t('vs1.body')}</p>
      <div className="list">
        {items.map((i) => (
          <div key={i.t} className="list-row static">
            <span className={`icon-chip ${i.tone}`}><Icon name={i.icon} size={22} /></span>
            <span className="row-text">
              <span className="row-title">{F.t(i.t)}</span>
              <span className="row-sub">{F.t(i.s)}</span>
            </span>
          </div>
        ))}
      </div>
    </Screen>
  );
}

function Bullets({ keys }: { keys: Parameters<ReturnType<typeof useFlow>['t']>[0][] }) {
  const F = useFlow();
  return (
    <ul className="bullets">
      {keys.map((k) => (
        <li key={k}><Icon name="checkCircle" size={22} /> <span>{F.t(k)}</span></li>
      ))}
    </ul>
  );
}

/* ---------------- VS2 Microphone ---------------- */
async function requestMic(): Promise<boolean> {
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: true });
    s.getTracks().forEach((t) => t.stop());
    return true;
  } catch {
    return false;
  }
}

/** Opens a permission alert and reads it out, then listens for "Allow" / "Don't allow". */
function useAlertVoice(setAlert: (b: boolean) => void, title: 'vs2.alertTitle' | 'vs3.alertTitle' | 'vs6.alertTitle') {
  const F = useFlow();
  const v = useVoice();
  return () => {
    setAlert(true);
    v.say([F.line(title), F.line('say.alert')]);
  };
}

export function VS2() {
  const F = useFlow();
  const v = useVoice();
  const [alert, setAlert] = useState(false);
  const allow = async () => {
    setAlert(false);
    const ok = await requestMic(); // the real browser prompt
    F.set({ mic: ok ? 'allowed' : 'denied' });
    if (!ok) v.setMicEnabled(false);
    F.go(ok ? 'VS3' : 'VS2b');
  };
  const deny = () => {
    setAlert(false);
    F.set({ mic: 'denied' });
    v.setMicEnabled(false);
    F.go('VS2b');
  };
  useScreenVoice([F.line('say.vs2')], (t) => {
    if (alert) {
      if (has(t, 'deny') || has(t, 'no')) return deny(), true;
      if (has(t, 'allow') || has(t, 'yes')) return void allow(), true;
      return false;
    }
    if (has(t, 'allow') || has(t, 'yes') || has(t, 'next')) return openAlert(), true;
    return false;
  });
  const openAlert = useAlertVoice(setAlert, 'vs2.alertTitle');
  return (
    <Screen header={<Header step={[1, 5]} />} dock={<Dock label={F.t('vs2.cta')} onClick={openAlert} />}>
      <span className="hero-icon blue"><Icon name="mic" size={32} /></span>
      <h1 className="title">{F.t('vs2.title')}</h1>
      <p className="body">{F.t('vs2.body')}</p>
      <Bullets keys={['vs2.b1', 'vs2.b2', 'vs2.b3']} />
      {alert && (
        <SystemAlert
          title={F.t('vs2.alertTitle')}
          body={F.t('vs2.alertBody')}
          actions={[
            { label: F.t('dontAllow'), onClick: deny },
            { label: F.t('allow'), onClick: allow, bold: true },
          ]}
        />
      )}
    </Screen>
  );
}

/* ---------------- VS2b Microphone off ---------------- */
export function VS2b() {
  const F = useFlow();
  const v = useVoice();
  const retry = async () => {
    const ok = await requestMic();
    if (ok) {
      F.set({ mic: 'allowed' });
      v.setMicEnabled(true);
      F.go('VS3', { replace: true });
    }
  };
  useScreenVoice([F.line('say.vs2b')]);
  return (
    <Screen
      header={<Header step={[1, 5]} />}
      dock={<Dock label={F.t('vs2b.skip')} onClick={() => F.go('VS6')} below={<button className="btn link" onClick={retry}>{F.t('tryAgain')}</button>} />}
    >
      <span className="hero-icon amber"><Icon name="mic" size={32} /></span>
      <h1 className="title">{F.t('vs2b.title')}</h1>
      <p className="body">{F.t('vs2b.body')}</p>
      <ol className="steps">
        {(['vs2b.s1', 'vs2b.s2', 'vs2b.s3'] as const).map((k, i) => (
          <li key={k}><span className="num">{i + 1}</span>{F.t(k)}</li>
        ))}
      </ol>
    </Screen>
  );
}

/* ---------------- VS3 Speech recognition ---------------- */
export function VS3() {
  const F = useFlow();
  const v = useVoice();
  const [alert, setAlert] = useState(false);
  const decide = (ok: boolean) => {
    setAlert(false);
    F.set({ speech: ok ? 'allowed' : 'denied' });
    if (!ok) v.setMicEnabled(false);
    F.go('VS4');
  };
  useScreenVoice([F.line('say.vs3')], (t) => {
    if (alert) {
      if (has(t, 'deny') || has(t, 'no')) return decide(false), true;
      if (has(t, 'allow') || has(t, 'yes')) return decide(true), true;
      return false;
    }
    if (has(t, 'allow') || has(t, 'next') || has(t, 'yes')) return openAlert(), true;
    if (has(t, 'repeat') || has(t, 'back')) return false;
    // Any greeting (or really, any speech) proves recognition works.
    v.say([F.line('say.vs3.hello')]);
    return true;
  });
  const openAlert = useAlertVoice(setAlert, 'vs3.alertTitle');
  return (
    <Screen header={<Header step={[2, 5]} />} dock={<Dock label={F.t('vs3.cta')} onClick={openAlert} />}>
      <span className="hero-icon blue"><Icon name="doc" size={32} /></span>
      <h1 className="title">{F.t('vs3.title')}</h1>
      <p className="body">{F.t('vs3.body')}</p>
      <Bullets keys={['vs3.b1', 'vs3.b2', 'vs3.b3']} />
      {alert && (
        <SystemAlert
          title={F.t('vs3.alertTitle')}
          body={F.t('vs3.alertBody')}
          actions={[
            { label: F.t('dontAllow'), onClick: () => decide(false) },
            { label: F.t('allow'), onClick: () => decide(true), bold: true },
          ]}
        />
      )}
    </Screen>
  );
}

/* ---------------- VS4 Voice data ---------------- */
export function VS4() {
  const F = useFlow();
  useScreenVoice([F.line('say.vs4')], (t) => {
    if (has(t, 'yes') || has(t, 'next')) return F.go('VS5'), true;
    return false;
  });
  const rows = [
    { t: 'vs4.t1', s: 'vs4.t1s', on: true, locked: true, set: undefined },
    { t: 'vs4.t2', s: 'vs4.t2s', on: F.s.keepQuestions, set: (b: boolean) => F.set({ keepQuestions: b }) },
    { t: 'vs4.t3', s: 'vs4.t3s', on: F.s.wakeWord, set: (b: boolean) => F.set({ wakeWord: b }) },
    { t: 'vs4.t4', s: 'vs4.t4s', on: F.s.shareCare, set: (b: boolean) => F.set({ shareCare: b }) },
  ] as const;
  return (
    <Screen header={<Header step={[3, 5]} />} dock={<Dock label={F.t('vs4.cta')} onClick={() => F.go('VS5')} />}>
      <h1 className="title">{F.t('vs4.title')}</h1>
      <p className="body">{F.t('vs4.body')}</p>
      <div className="list">
        {rows.map((r) => (
          <div key={r.t} className="list-row static">
            <span className="row-text">
              <span className="row-title">{F.t(r.t)}</span>
              <span className="row-sub">{F.t(r.s)}</span>
              {'locked' in r && <span className="tag">{F.t('required')}</span>}
            </span>
            <Toggle on={r.on} onChange={r.set} label={F.t(r.t)} locked={'locked' in r} />
          </div>
        ))}
      </div>
      <p className="note"><Icon name="shield" size={20} /> {F.t('vs4.note')}</p>
    </Screen>
  );
}

/* ---------------- VS5 Can you hear me? ---------------- */
export function VS5() {
  const F = useFlow();
  const v = useVoice();
  const quote = F.line('say.vs5');
  const louder = () => {
    v.setVolume(v.volume + 0.15);
    setTimeout(() => v.say([quote]), 30);
  };
  useScreenVoice([quote], (t) => {
    if (has(t, 'quiet')) return louder(), true;
    if (has(t, 'hear') || has(t, 'yes') || has(t, 'next')) return F.go('VS6'), true;
    if (has(t, 'no')) return louder(), true;
    return false;
  });
  return (
    <Screen
      header={<Header step={[4, 5]} pillLabel={F.t('speaking')} />}
      dock={<Dock label={F.t('vs5.yes')} arrow={false} onClick={() => F.go('VS6')} above={<button className="btn secondary" onClick={louder}>{F.t('vs5.quiet')}</button>} />}
    >
      <div className="voice-check">
        <Logo size={72} />
        <p className="quote">“{quote.text}”</p>
        <div className={`wave ${v.speaking ? 'live' : ''}`} aria-hidden="true">
          {[6, 10, 16, 12, 22, 30, 18, 34, 26, 14, 30, 38, 24, 16, 28, 36, 20, 12, 24, 16, 10, 14, 8, 6].map((h, i) => (
            <i key={i} style={{ height: h, animationDelay: `${(i % 6) * 0.09}s` }} />
          ))}
        </div>
      </div>
      <div className="volume card">
        <button className="round-btn" onClick={() => v.setVolume(v.volume - 0.15)} aria-label={F.t('volumeDown')}><Icon name="minus" /></button>
        <div className="vol-track" role="meter" aria-valuenow={Math.round(v.volume * 100)} aria-valuemin={0} aria-valuemax={100}>
          <i style={{ width: `${v.volume * 100}%` }} />
        </div>
        <button className="round-btn" onClick={() => v.setVolume(v.volume + 0.15)} aria-label={F.t('volumeUp')}><Icon name="plus" /></button>
      </div>
      <div className="card toggle-row">
        <span className="row-text">
          <span className="row-title">{F.t('vs5.silent')}</span>
          <span className="row-sub">{F.t('vs5.silentS')}</span>
        </span>
        <Toggle on={F.s.speakSilent} onChange={(b) => F.set({ speakSilent: b })} label={F.t('vs5.silent')} />
      </div>
    </Screen>
  );
}

/* ---------------- VS6 Location ---------------- */
export function VS6() {
  const F = useFlow();
  const [alert, setAlert] = useState(false);
  const openAlert = useAlertVoice(setAlert, 'vs6.alertTitle');
  const pick = (loc: 'while' | 'once' | 'denied') => {
    setAlert(false);
    F.set({ location: loc });
    F.go('VS7');
  };
  useScreenVoice([F.line('say.vs6')], (t) => {
    if (alert) {
      if (has(t, 'deny') || has(t, 'no')) return pick('denied'), true;
      if (has(t, 'allow') || has(t, 'yes')) return pick('while'), true;
      return false;
    }
    if (has(t, 'allow') || has(t, 'yes') || has(t, 'next')) return openAlert(), true;
    return false;
  });
  return (
    <Screen header={<Header step={[5, 5]} />} dock={<Dock label={F.t('vs6.cta')} onClick={openAlert} />}>
      <span className="hero-icon amber"><Icon name="pin" size={32} /></span>
      <h1 className="title">{F.t('vs6.title')}</h1>
      <p className="body">{F.t('vs6.body')}</p>
      <Bullets keys={['vs6.b1', 'vs6.b2', 'vs6.b3']} />
      {alert && (
        <SystemAlert
          title={F.t('vs6.alertTitle')}
          body={F.t('vs6.alertBody')}
          actions={[
            { label: F.t('allowOnce'), onClick: () => pick('once') },
            { label: F.t('allowWhile'), onClick: () => pick('while'), bold: true },
            { label: F.t('dontAllow'), onClick: () => pick('denied') },
          ]}
        />
      )}
    </Screen>
  );
}

/* ---------------- VS7 Summary ---------------- */
export function VS7() {
  const F = useFlow();
  const s = F.s;
  useScreenVoice([F.line('say.vs7')], (t) => {
    if (has(t, 'yes') || has(t, 'next') || has(t, 'start')) return F.go('A1'), true;
    return false;
  });
  const perm = (p: string) => (p === 'allowed' ? F.t('allowed') : F.t('notAllowed'));
  const rows: [string, string, boolean][] = [
    [F.t('microphone'), perm(s.mic), s.mic === 'allowed'],
    [F.t('speechRec'), perm(s.speech), s.speech === 'allowed'],
    [F.t('speakSilent'), s.speakSilent ? F.t('on') : F.t('off'), s.speakSilent],
    [F.t('location'), s.location === 'while' ? F.t('whileUsing') : s.location === 'once' ? F.t('once') : F.t('notAllowed'), s.location === 'while' || s.location === 'once'],
    [F.t('savedQ'), s.keepQuestions ? F.t('on') : F.t('off'), s.keepQuestions],
  ];
  return (
    <Screen header={<Header back={false} />} dock={<Dock label={F.t('vs7.cta')} onClick={() => F.go('A1')} />}>
      <h1 className="title">{F.t('vs7.title')}</h1>
      <p className="body">{F.t('vs7.body')}</p>
      <div className="list">
        {rows.map(([k, val, good]) => (
          <div key={k} className="list-row static compact">
            <span className="row-title">{k}</span>
            <span className={`value ${good ? 'good' : ''}`}>{good && <Icon name="check" size={18} />}{val}</span>
          </div>
        ))}
        <div className="list-row static compact">
          <span className="row-title">{F.t('notifications')}</span>
          {s.notif === 'allowed' ? (
            <span className="value good"><Icon name="check" size={18} />{F.t('allowed')}</span>
          ) : (
            <button className="chip-btn" onClick={() => F.set({ notif: 'allowed' })}>{F.t('turnOn')}</button>
          )}
        </div>
      </div>
    </Screen>
  );
}

/* ---------------- A5 Permissions (touch-only path) ---------------- */
export function A5() {
  const F = useFlow();
  useScreenVoice([F.line('a5.title'), F.line('a5.body')], (t) => {
    if (has(t, 'next') || has(t, 'later')) return F.go('A1'), true;
    return false;
  });
  const row = (icon: string, title: string, sub: string, granted: boolean, grant: () => void) => (
    <div className="list-row static">
      <span className="icon-chip plain"><Icon name={icon} size={22} /></span>
      <span className="row-text">
        <span className="row-title">{title}</span>
        <span className="row-sub">{sub}</span>
      </span>
      {granted ? <span className="value good"><Icon name="check" size={18} />{F.t('allowed')}</span> : <button className="chip-btn" onClick={grant}>{F.t('allow')}</button>}
    </div>
  );
  return (
    <Screen
      header={<Header back={false} />}
      dock={<Dock label={F.t('continue')} onClick={() => F.go('A1')} below={<button className="btn link" onClick={() => F.go('A1')}>{F.t('skip')}</button>} />}
    >
      <h1 className="title">{F.t('a5.title')}</h1>
      <p className="body">{F.t('a5.body')}</p>
      <div className="list">
        {row('pin', F.t('a5.loc'), F.t('a5.locS'), F.s.location === 'while', () => F.set({ location: 'while' }))}
        {row('bell', F.t('notifications'), F.t('a5.notS'), F.s.notif === 'allowed', () => F.set({ notif: 'allowed' }))}
      </div>
    </Screen>
  );
}

/* ---------------- A1 Welcome ---------------- */
export function A1() {
  const F = useFlow();
  const v = useVoice();
  const [pick, setPick] = useState<'yes' | 'no' | null>(null);
  const next = (p: 'yes' | 'no') => F.go(p === 'yes' ? 'A2' : 'A6');
  useScreenVoice([F.line('say.a1')], (t) => {
    if (has(t, 'first') || has(t, 'no')) {
      setPick('no');
      v.say([F.line('say.ok')]).then((d) => d && next('no'));
      return true;
    }
    if (has(t, 'yes')) {
      setPick('yes');
      v.say([F.line('say.ok')]).then((d) => d && next('yes'));
      return true;
    }
    if (pick && has(t, 'next')) return next(pick), true;
    return false;
  });
  const opt = (id: 'yes' | 'no', icon: string, title: string, sub: string) => (
    <button role="radio" aria-checked={pick === id} className={`option ${pick === id ? 'on' : ''}`} onClick={() => setPick(id)}>
      <span className="icon-chip round"><Icon name={icon} size={22} /></span>
      <span className="row-text">
        <span className="row-title">{title}</span>
        <span className="row-sub">{sub}</span>
      </span>
      <span className={`tick ${pick === id ? 'on' : ''}`}>{pick === id && <Icon name="check" size={16} stroke={2} />}</span>
    </button>
  );
  return (
    <Screen header={null} dock={<Dock label={F.t('continue')} disabled={!pick} onClick={() => pick && next(pick)} />}>
      <div className="welcome-top">
        <Logo size={48} />
        <button className="lang-chip" onClick={() => F.go('A0')}>
          <Icon name="globe" size={20} /> {langInfo(v.lang).native}
        </button>
      </div>
      <h1 className="title">{F.t('a1.title')}</h1>
      <p className="body">{F.t('a1.body')}</p>
      <div className="spacer" />
      <div className="section-label">{F.t('a1.q')}</div>
      <div className="options" role="radiogroup" aria-label={F.t('a1.q')}>
        {opt('yes', 'doc', F.t('a1.yes'), F.t('a1.yesS'))}
        {opt('no', 'person', F.t('a1.no'), F.t('a1.noS'))}
      </div>
    </Screen>
  );
}

/* ---------------- A2 / A2b Application number ---------------- */
export function AppNumber({ notFound = false }: { notFound?: boolean }) {
  const F = useFlow();
  const v = useVoice();
  const [value, setValue] = useState(notFound ? F.s.appNumber : '');
  const confirming = useRef(false);
  const digits = appDigits(value);
  const ready = digits.length === 8;

  const find = (val = value) => {
    const d = appDigits(val);
    if (d.length !== 8) return;
    const formatted = formatApp(d);
    F.set({ appNumber: formatted });
    if ('SRH' + d === KNOWN_NUMBER) F.go('A2c');
    else F.go('A2b', notFound ? { replace: true } : undefined);
  };
  const fill = (d: string) => {
    const formatted = formatApp(d);
    setValue(formatted);
    confirming.current = true;
    v.say([F.line('say.readback', { n: 'S R H, ' + spellDigits(d) })]);
  };

  const opening: Line[] = notFound
    ? [F.line('say.a2b', { n: spellDigits(appDigits(F.s.appNumber)) })]
    : [F.line('say.a2')];

  useScreenVoice(opening, (t) => {
    const d = digitsFrom(t);
    if (d.length >= 6) {
      if (d.length < 8) return v.say([F.line('say.need8')]), true;
      fill(d.slice(0, 8));
      return true;
    }
    if (confirming.current && has(t, 'yes')) {
      confirming.current = false;
      find();
      return true;
    }
    if (confirming.current && has(t, 'no')) {
      confirming.current = false;
      setValue('');
      v.say([F.line('say.sayAgain')]);
      return true;
    }
    if (notFound && has(t, 'first')) return F.go('A6'), true;
    if (has(t, 'scan')) return fill(appDigits(KNOWN_NUMBER)), true;
    if (has(t, 'next') && ready) return find(), true;
    if (d.length > 0) return v.say([F.line('say.need8')]), true;
    return false;
  });

  const onType = (raw: string) => {
    const d = appDigits(raw.toUpperCase());
    setValue(d.length ? formatApp(d) : raw.toUpperCase().slice(0, 4));
  };

  return (
    <Screen
      header={<Header step={[1, 2]} />}
      dock={
        <Dock
          label={notFound ? F.t('tryAgain') : F.t('a2.find')}
          disabled={!ready}
          onClick={() => find()}
          above={
            notFound ? (
              <button className="btn secondary" onClick={() => F.go('A6')}>{F.t('a2b.new')}</button>
            ) : (
              <button className="btn soft" onClick={() => fill(appDigits(KNOWN_NUMBER))}>
                <span>{F.t('a2.scan')}</span>
                <Icon name="scan" size={20} />
              </button>
            )
          }
        />
      }
    >
      <h1 className="title">{F.t('a2.title')}</h1>
      <p className="body">{F.t('a2.body')}</p>
      <label className="field-label" htmlFor="appnum">{F.t('a2.label')}</label>
      <input
        id="appnum"
        className={`field big ${notFound && value === F.s.appNumber ? 'invalid' : ''}`}
        value={value}
        placeholder="SRH-2024-0718"
        autoComplete="off"
        inputMode="text"
        onChange={(e) => onType(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && find()}
        aria-describedby="appnum-hint"
      />
      {notFound && value === F.s.appNumber ? (
        <p id="appnum-hint" className="field-error"><Icon name="info" size={18} /> {F.t('a2b.err', { n: F.s.appNumber })}</p>
      ) : (
        <p id="appnum-hint" className="field-hint">{F.t('a2.hint')}</p>
      )}
      {notFound ? (
        <div className="card help">
          <div className="row-title">{F.t('a2b.still')}</div>
          <div className="row-sub">{F.t('a2b.stillS')}</div>
        </div>
      ) : (
        <div className="card slip" aria-hidden="true">
          <div className="section-label">{F.t('a2.slip')}</div>
          <i className="line w70" /><i className="line w50" />
          <div className="slip-num"><mark>SRH-2024-0718</mark><span>{F.t('a2.yourNumber')}</span></div>
          <div className="barcode">{Array.from({ length: 34 }, (_, i) => <i key={i} style={{ width: [1, 2, 1, 3, 1, 2][i % 6] }} />)}</div>
        </div>
      )}
    </Screen>
  );
}

/* ---------------- A2c Verify code ---------------- */
export function A2c() {
  const F = useFlow();
  const v = useVoice();
  const [code, setCode] = useState('');
  const [sms, setSms] = useState(false);
  const [left, setLeft] = useState(24);
  const verify = (c = code) => c.length === 6 && F.go('L1');

  useEffect(() => {
    const sid = setTimeout(() => setSms(true), 1800);
    const tid = setInterval(() => setLeft((n) => (n > 0 ? n - 1 : 0)), 1000);
    return () => {
      clearTimeout(sid);
      clearInterval(tid);
    };
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) setCode((c) => (c + e.key).slice(0, 6));
      else if (e.key === 'Backspace') setCode((c) => c.slice(0, -1));
      else if (e.key === 'Enter') verify();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useScreenVoice([F.line('say.a2c')], (t) => {
    const d = digitsFrom(t);
    if (d.length >= 6) {
      const c = d.slice(0, 6);
      setCode(c);
      v.say([F.line('say.ok')]).then((done) => done && verify(c));
      return true;
    }
    if (d.length > 0) return v.say([F.line('say.need6')]), true;
    return false;
  });

  return (
    <Screen
      header={<Header step={[2, 2]} />}
      dock={<Dock label={F.t('a2c.verify')} disabled={code.length < 6} onClick={() => verify()} above={code.length < 6 ? <p className="field-hint center">{F.t('a2c.need6')}</p> : undefined} />}
    >
      {sms && (
        <button className="sms" onClick={() => { setCode(DEMO_CODE); setSms(false); }}>
          <span className="sms-app">Messages</span>
          <span>{F.t('a2c.sms', { c: DEMO_CODE })}</span>
          <span className="sms-tap">{F.t('a2c.smsTap')}</span>
        </button>
      )}
      <h1 className="title">{F.t('a2c.title')}</h1>
      <p className="body">{F.t('a2c.body')}</p>
      <div className="field-label">{F.t('a2c.label')}</div>
      <div className="otp" role="group" aria-label={F.t('a2c.label')}>
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className={`otp-box ${i === code.length ? 'active' : ''}`}>{code[i] ?? ''}</span>
        ))}
      </div>
      <p className="field-hint">
        {F.t('a2c.didnt')}{' '}
        {left > 0 ? F.t('a2c.resendIn', { s: String(left).padStart(2, '0') }) : <button className="inline-link" onClick={() => { setLeft(24); setSms(true); }}>{F.t('a2c.resend')}</button>}
      </p>
      <div className="keypad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((k) =>
          k === '' ? <span key="blank" /> : (
            <button key={k} onClick={() => setCode((c) => (k === 'del' ? c.slice(0, -1) : (c + k).slice(0, 6)))} aria-label={k === 'del' ? F.t('delete') : k}>
              {k === 'del' ? <Icon name="del" /> : k}
            </button>
          ),
        )}
      </div>
    </Screen>
  );
}

/* ---------------- L1 Finding records ---------------- */
export function L1() {
  const F = useFlow();
  const [stage, setStage] = useState(1);
  useScreenVoice([F.line('say.l1')]);
  useEffect(() => {
    const a = setTimeout(() => setStage(2), 1400);
    const b = setTimeout(() => setStage(3), 2800);
    const c = setTimeout(() => F.go('A3', { replace: true }), 4000);
    return () => [a, b, c].forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const steps = ['l1.s1', 'l1.s2', 'l1.s3'] as const;
  return (
    <Screen header={<Header back={false} />} dock={<div className="dock"><button className="btn secondary" onClick={F.back}>{F.t('cancel')}</button></div>}>
      <div className="spinner" aria-hidden="true" />
      <h1 className="title">{F.t('l1.title')}</h1>
      <p className="body">{F.t('l1.body')}</p>
      <div className="list">
        {steps.map((k, i) => {
          const st = i + 1 < stage ? 'done' : i + 1 === stage ? 'doing' : 'wait';
          return (
            <div key={k} className="list-row static compact">
              <span className={`stage-dot ${st}`}>{st === 'done' && <Icon name="check" size={14} stroke={2} />}</span>
              <span className="row-title grow">{F.t(k)}</span>
              <span className={`value ${st === 'done' ? 'good' : ''}`}>{st === 'done' ? F.t('done') : st === 'doing' ? F.t('inProgress') : F.t('waiting')}</span>
            </div>
          );
        })}
      </div>
    </Screen>
  );
}

/* ---------------- A3 Records found ---------------- */
export function A3() {
  const F = useFlow();
  const v = useVoice();
  useScreenVoice([F.line('say.a3')], (t) => {
    if (has(t, 'no')) return v.say([F.line('say.a3.no')]), true;
    if (has(t, 'yes') || has(t, 'next')) return F.go('H0'), true;
    return false;
  });
  const rows = [
    ['calendar', 'visits', 'a3.visits'],
    ['person', 'doctors', 'a3.doctors'],
    ['meds', 'medicines', 'a3.meds'],
  ] as const;
  return (
    <Screen header={<Header />} dock={<Dock label={F.t('a3.cta')} onClick={() => F.go('H0')} />}>
      <span className="badge good"><Icon name="checkCircle" size={18} /> {F.t('a3.badge')}</span>
      <h1 className="title">{F.t('a3.title')}</h1>
      <p className="body">{F.t('a3.body')}</p>
      <div className="card record">
        <div className="record-head">
          <span className="avatar">PS</span>
          <span className="row-text">
            <span className="row-title">Priya Sharma</span>
            <span className="row-sub mono">SRH-2024-0718</span>
            <span className="row-sub">{F.t('a3.meta')}</span>
          </span>
        </div>
        {rows.map(([icon, k, val]) => (
          <div key={k} className="record-row">
            <span className="record-key"><Icon name={icon} size={20} /> {F.t(k)}</span>
            <span className="record-val">{F.t(val)}</span>
          </div>
        ))}
      </div>
      <p className="info-box"><Icon name="info" size={20} /> {F.t('a3.note')}</p>
    </Screen>
  );
}

/* ---------------- A6 New patient ---------------- */
export function A6() {
  const F = useFlow();
  const v = useVoice();
  const s = F.s;
  const slot = useRef<'name' | 'nameCheck' | 'mobile' | 'mobileCheck' | 'dob' | 'dobCheck' | 'sex' | 'consent' | 'done'>('name');
  const heardDob = useRef<SpokenDate | null>(null);
  const heardName = useRef('');
  const heardMobile = useRef('');
  const valid = s.name.trim().length > 1 && s.mobile.replace(/\D/g, '').length === 10 && !!s.dob && !!s.sex && s.consent;
  const create = () => valid && F.go('A4');

  // Read a date back in the patient's language, with the month as a word so day and month can't be confused.
  const sayDate = (x: SpokenDate) =>
    new Intl.DateTimeFormat(langInfo(v.lang).locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(x.y, x.m - 1, x.d));

  /** Ask for the next thing still missing. `now` holds values set in this same turn (state updates later). */
  const askNext = (now: Partial<typeof s> = {}) => {
    const cur = { ...s, ...now };
    if (!cur.dob) {
      slot.current = 'dob';
      return v.say([F.line('say.a6.dob')]);
    }
    if (!cur.sex) {
      slot.current = 'sex';
      return v.say([F.line('say.a6.sex')]);
    }
    if (!cur.consent) {
      slot.current = 'consent';
      return v.say([F.line('say.a6.consent')]);
    }
    slot.current = 'done';
    v.say([F.line('say.ok')], { listen: false }).then((d) => d && F.go('A4'));
  };
  const checkDob = (x: SpokenDate) => {
    heardDob.current = x;
    slot.current = 'dobCheck';
    v.say([F.line('say.a6.dobBack', { date: sayDate(x) })]);
  };

  // "repeat" and "back" are commands, not answers. Without this they would be
  // taken as the patient's name and the screen would move on with a name of
  // "Repeat", and the global repeat/back handlers would never run.
  const isCommand = (t: string) => has(t, 'repeat') || has(t, 'back');

  const askName = () => {
    slot.current = 'name';
    heardName.current = '';
    v.say([F.line('say.a6.nameAgain')]);
  };
  const checkName = (name: string) => {
    heardName.current = name;
    slot.current = 'nameCheck';
    v.say([F.line('say.a6.nameBack', { name })]);
  };
  const askMobile = () => {
    slot.current = 'mobile';
    heardMobile.current = '';
    v.say([F.line('say.a6.mobileAgain')]);
  };
  const checkMobile = (d: string) => {
    heardMobile.current = d;
    slot.current = 'mobileCheck';
    v.say([F.line('say.a6.mobileBack', { n: spellDigits(d, 5) })]);
  };

  useScreenVoice([F.line('say.a6.name')], (t) => {
    if (isCommand(t)) return false; // let repeat / back through to the global handlers

    if (slot.current === 'name') {
      const name = nameFrom(t);
      // A single letter or a stray word is not a name; ask rather than accept it.
      if (!name || name.replace(/[^\p{L}]/gu, '').length < 2) return false;
      checkName(name);
      return true;
    }
    if (slot.current === 'nameCheck') {
      if (has(t, 'yes')) {
        const name = heardName.current;
        F.set({ name });
        slot.current = 'mobile';
        v.say([F.line('say.a6.mobile', { name: name.split(' ')[0] })]);
        return true;
      }
      if (has(t, 'no')) return askName(), true;
      // Anything else is treated as a correction: "no, Vamsi Uddanda", or just the name again.
      const name = nameFrom(t);
      if (name && name.replace(/[^\p{L}]/gu, '').length >= 2) return checkName(name), true;
      return false;
    }
    if (slot.current === 'mobile') {
      const d = digitsFrom(t).replace(/^91(?=\d{10}$)/, '');
      if (d.length !== 10) return v.say([F.line('say.a6.need10')]), true;
      checkMobile(d);
      return true;
    }
    if (slot.current === 'mobileCheck') {
      const d = digitsFrom(t).replace(/^91(?=\d{10}$)/, '');
      if (d.length === 10) return checkMobile(d), true; // a corrected number
      if (has(t, 'yes')) {
        const mobile = heardMobile.current;
        F.set({ mobile });
        askNext({ mobile });
        return true;
      }
      if (has(t, 'no')) return askMobile(), true;
      return false;
    }
    if (slot.current === 'dob' || slot.current === 'dobCheck') {
      const x = dateFrom(t);
      if (x) return checkDob(x), true; // a new date, also while checking ("no, 27 October")
      if (slot.current === 'dobCheck' && heardDob.current) {
        if (has(t, 'yes')) {
          const dob = isoDate(heardDob.current);
          F.set({ dob });
          askNext({ dob });
          return true;
        }
        if (has(t, 'no')) {
          slot.current = 'dob';
          v.say([F.line('say.a6.dobAgain')]);
          return true;
        }
        return false;
      }
      v.say([F.line('say.a6.dobAgain')]);
      return true;
    }
    if (slot.current === 'sex') {
      const sex = has(t, 'female') ? 'female' : has(t, 'male') ? 'male' : has(t, 'other') ? 'other' : null;
      if (!sex) return false;
      F.set({ sex });
      askNext({ sex });
      return true;
    }
    if (slot.current === 'consent') {
      if (has(t, 'yes') || has(t, 'next')) {
        F.set({ consent: true });
        askNext({ consent: true });
        return true;
      }
      if (has(t, 'no')) return v.say([F.line('say.a6.needConsent')]), true;
      return false;
    }
    if (has(t, 'yes') || has(t, 'next')) {
      if (valid) create();
      else askNext();
      return true;
    }
    return false;
  });

  return (
    <Screen header={<Header step={[1, 2]} />} dock={<Dock label={F.t('a6.cta')} disabled={!valid} onClick={create} />}>
      <h1 className="title">{F.t('a6.title')}</h1>
      <p className="body">{F.t('a6.body')}</p>
      <label className="field-label" htmlFor="name">{F.t('fullName')}</label>
      <input id="name" className="field" value={s.name} placeholder="Rahul Kumar" autoComplete="name" onChange={(e) => F.set({ name: e.target.value })} />
      <label className="field-label" htmlFor="mobile">{F.t('mobile')}</label>
      <div className="field phone-field">
        <span>+91</span>
        <input id="mobile" value={s.mobile} inputMode="numeric" placeholder="98765 43210" autoComplete="tel-national" onChange={(e) => F.set({ mobile: e.target.value.replace(/\D/g, '').slice(0, 10) })} />
      </div>
      <label className="field-label" htmlFor="dob">{F.t('dob')}</label>
      <input id="dob" className="field" type="date" value={s.dob} max={new Date().toISOString().slice(0, 10)} onChange={(e) => F.set({ dob: e.target.value })} />
      <div className="field-label">{F.t('gender')}</div>
      <div className="segmented three" role="radiogroup" aria-label={F.t('gender')}>
        {(['female', 'male', 'other'] as const).map((g) => (
          <button key={g} role="radio" aria-checked={s.sex === g} className={s.sex === g ? 'on' : ''} onClick={() => F.set({ sex: g })}>{F.t(g)}</button>
        ))}
      </div>
      <label className="consent">
        <input type="checkbox" checked={s.consent} onChange={(e) => F.set({ consent: e.target.checked })} />
        <span>{F.t('consent')} <a href="#notice" onClick={(e) => e.preventDefault()}>{F.t('readNotice')}</a></span>
      </label>
    </Screen>
  );
}

/* ---------------- A4 Profile ready ---------------- */
export function A4() {
  const F = useFlow();
  const first = F.s.name.split(' ')[0] || 'Rahul';
  useScreenVoice([F.line('say.a4', { name: first, id: 'S R H, ' + spellDigits('20251142') })], (t) => {
    if (has(t, 'yes') || has(t, 'next')) return F.go('H0'), true;
    return false;
  });
  const items = [
    ['calendar', 'a4.c1', 'a4.c1s'],
    ['route', 'a4.c2', 'a4.c2s'],
    ['mic', 'a4.c3', 'a4.c3s'],
  ] as const;
  return (
    <Screen header={<Header back={false} />} dock={<Dock label={F.t('a4.cta')} onClick={() => F.go('H0')} />}>
      <span className="hero-icon green"><Icon name="check" size={32} stroke={2} /></span>
      <h1 className="title">{F.t('a4.title', { name: first })}</h1>
      <p className="body">{F.t('a4.body')}</p>
      <div className="card id-card">
        <span className="row-sub">{F.t('a4.id')}</span>
        <span className="id-value">{NEW_USER_ID}</span>
      </div>
      <div className="section-label">{F.t('a4.can')}</div>
      <div className="list">
        {items.map(([icon, t, s]) => (
          <div key={t} className="list-row static">
            <span className="icon-chip blue"><Icon name={icon} size={22} /></span>
            <span className="row-text">
              <span className="row-title">{F.t(t)}</span>
              <span className="row-sub">{F.t(s)}</span>
            </span>
          </div>
        ))}
      </div>
    </Screen>
  );
}

/* ---------------- End ---------------- */
export function End() {
  const F = useFlow();
  useScreenVoice([F.line('say.end')]);
  return (
    <div className="screen center">
      <Logo size={64} />
      <h1 className="title center">{F.t('end.title')}</h1>
      <p className="body center">{F.t('end.body')}</p>
      <div className="dock end-dock">
        <button className="btn primary" onClick={F.restart}><span>{F.t('end.again')}</span></button>
      </div>
    </div>
  );
}

export const SCREEN_COMPONENTS: Record<ScreenId, () => JSX.Element> = {
  start: Start,
  L0,
  A0,
  A0b,
  VS1,
  VS2,
  VS2b,
  VS3,
  VS4,
  VS5,
  VS6,
  VS7,
  A5,
  A1,
  A2: () => <AppNumber />,
  A2b: () => <AppNumber notFound />,
  A2c,
  L1,
  A3,
  A6,
  A4,
  H0,
  P1,
  P2,
  P3,
  P4,
  NT,
  ST,
  N1,
  N2,
  N3,
  N4,
  N5,
  V1,
  V2,
  B0,
  B1,
  B2,
  B3,
  B4,
  B5,
  B6,
  C1,
  C2,
  C3,
  Y1,
  Y2,
  Y3,
  HP,
  HA,
  HD,
  SOS,
  END: End,
};
