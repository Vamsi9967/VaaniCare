// 4 · HELP — reachable from every screen, because the honest answer to some
// questions is "a person should come to you".
//
// The emergency path is deliberately slow to trigger and impossible to fire by
// accident: a three second hold, then a spoken confirmation, then it sends.
// Everything it sends is stated out loud first — what goes, and to whom.

import { useEffect, useRef, useState } from 'react';
import { useFlow } from './flow';
import { TOKEN, place, placeWhere } from './hospital';
import { Header2 } from './home';
import { Dock, Icon, Screen, SystemAlert } from './ui';
import { useGoTo } from './home';
import { has, spellDigits } from './voice/parse';
import { useScreenVoice, useVoice } from './voice/VoiceProvider';

type Kind = 'guide' | 'read' | 'counter' | 'other';

/* ------------------------------------------------------------------ *
 * HP — What kind of help?
 * ------------------------------------------------------------------ */

export function HP() {
  const F = useFlow();

  const ask = (kind: Kind) => {
    F.set({ helpKind: kind, helpStage: 0 });
    F.go('HA');
  };

  useScreenVoice([F.line('say.hp')], (t) => {
    if (has(t, 'sos')) return F.go('SOS'), true;
    if (has(t, 'nav')) return ask('guide'), true;
    if (has(t, 'prescription')) return ask('read'), true;
    if (has(t, 'pay')) return ask('counter'), true;
    if (has(t, 'first')) return ask('guide'), true;
    if (has(t, 'second')) return ask('read'), true;
    if (has(t, 'third')) return ask('counter'), true;
    if (has(t, 'other')) return ask('other'), true;
    if (has(t, 'pay')) return ask('counter'), true;
    if (has(t, 'help') || has(t, 'yes')) return ask('guide'), true;
    return false;
  });

  const rows = [
    ['person', 'hp.guide', 'guide'],
    ['doc', 'hp.read', 'read'],
    ['target', 'hp.counter', 'counter'],
    ['info', 'hp.other', 'other'],
  ] as const;

  return (
    <Screen
      header={<Header2 title={F.t('h0.qa.help')} />}
      dock={<Dock label={F.t('hp.guide')} onClick={() => ask('guide')} below={<button className="btn link" onClick={() => F.go('SOS')}>{F.t('hp.sos')}</button>} />}
    >
      <h1 className="title">{F.t('hp.title')}</h1>
      {rows.map(([icon, key, kind], i) => (
        <button key={key} className="option" onClick={() => ask(kind as Kind)}>
          <span className="icon-chip blue"><Icon name={icon} size={22} /></span>
          <span className="row-text"><span className="row-title">{i + 1}. {F.t(key)}</span></span>
          <Icon name="arrow" size={20} />
        </button>
      ))}
      <button className="option" onClick={() => F.go('HD')}>
        <span className="icon-chip blue"><Icon name="speaker" size={22} /></span>
        <span className="row-text"><span className="row-title">{F.t('hp.desk')}</span></span>
        <Icon name="arrow" size={20} />
      </button>
      <button className="option danger" onClick={() => F.go('SOS')}>
        <span className="icon-chip red"><Icon name="shield" size={22} /></span>
        <span className="row-text"><span className="row-title">{F.t('hp.sos')}</span></span>
        <Icon name="arrow" size={20} />
      </button>
    </Screen>
  );
}

/* ------------------------------------------------------------------ *
 * HA — Sent → seen → walking to you
 * ------------------------------------------------------------------ */

export function HA() {
  const F = useFlow();
  const v = useVoice();
  const stage = F.s.helpStage;
  const where = placeWhere(place(TOKEN.placeId), F.t);
  const kindKey = { guide: 'hp.guide', read: 'hp.read', counter: 'hp.counter', other: 'hp.other' } as const;
  const timers = useRef<number[]>([]);

  // The staff side of the demo: the request is seen, then someone sets off.
  useEffect(() => {
    timers.current.push(
      window.setTimeout(() => {
        F.set({ helpStage: 1 });
        v.say([F.line('say.ha.ack')], { listen: false });
      }, 4000),
      window.setTimeout(() => {
        F.set({ helpStage: 2 });
        v.say([F.line('say.ha.onway')], { listen: false });
      }, 9000),
    );
    return () => timers.current.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useScreenVoice([F.line('say.ha.sent')], (t) => {
    if (has(t, 'sos')) return F.go('SOS'), true;
    // Asking for help again while still waiting: say where it stands, and offer
    // the help desk rather than silently sending a second request.
    if (has(t, 'help')) return stage === 0 ? (v.say([F.line('say.ha.noreply')]), true) : (F.go('HD'), true);
    if (has(t, 'no') || has(t, 'stop')) return F.go('H0'), true;
    return false;
  });

  const steps = [
    ['ha.sent', 0],
    ['ha.ack', 1],
    ['ha.onway', 2],
  ] as const;

  return (
    <Screen
      header={<Header2 title={F.t('ha.title')} />}
      dock={<Dock label={F.t('hp.desk')} onClick={() => F.go('HD')} arrow={false} below={<button className="btn link" onClick={() => F.go('H0')}>{F.t('home')}</button>} />}
    >
      <div className="hero-icon blue"><Icon name="person" size={30} /></div>
      <h1 className="title">{F.t('ha.title')}</h1>
      <p className="body">{F.t(kindKey[F.s.helpKind ?? 'guide'])}</p>

      <ol className="journey">
        {steps.map(([key, n]) => (
          <li key={key} className={`journey-row ${stage > n ? 'done' : stage === n ? 'now' : 'later'}`}>
            <span className="journey-mark" aria-hidden="true">
              {stage >= n ? <Icon name="check" size={16} stroke={2.2} /> : n + 1}
            </span>
            <span className="row-text"><span className="row-title">{F.t(key)}</span></span>
          </li>
        ))}
      </ol>

      {stage === 0 && <p className="body faint-line">{F.t('ha.noreply')}</p>}
      <p className="info-box"><Icon name="pin" size={20} /> {F.t('ha.where', { where })}</p>
    </Screen>
  );
}

/* ------------------------------------------------------------------ *
 * HD — 4.3 Call the help desk
 *
 * The end of the line when no one answers the request. The number is read out
 * digit by digit, because a phone number heard once as a whole is a phone
 * number lost.
 * ------------------------------------------------------------------ */

const DESK_NUMBER = '04040001234';

export function HD() {
  const F = useFlow();
  const goTo = useGoTo();
  const pretty = '040 4000 1234';

  useScreenVoice([F.line('say.hd', { number: spellDigits(DESK_NUMBER, 3) })], (t) => {
    if (has(t, 'nav')) return goTo('reg'), true;
    if (has(t, 'yes') || has(t, 'next')) return (window.location.href = `tel:${DESK_NUMBER}`), true;
    if (has(t, 'no') || has(t, 'stop')) return F.go('H0'), true;
    return false;
  });

  return (
    <Screen
      header={<Header2 title={F.t('hd.title')} />}
      dock={
        <Dock
          label={F.t('hd.call')}
          onClick={() => { window.location.href = `tel:${DESK_NUMBER}`; }}
          arrow={false}
          below={<button className="btn link" onClick={() => goTo('reg')}>{F.t('hd.goThere')}</button>}
        />
      }
    >
      <div className="hero-icon blue"><Icon name="speaker" size={30} /></div>
      <h1 className="title">{F.t('hd.title')}</h1>
      <p className="body">{F.t('hd.body')}</p>
      <div className="card id-card">
        <span className="row-sub">{F.t('hd.number')}</span>
        <span className="id-value">{pretty}</span>
      </div>
    </Screen>
  );
}

/* ------------------------------------------------------------------ *
 * SOS — hold three seconds, then confirm, then send
 * ------------------------------------------------------------------ */

export function SOS() {
  const F = useFlow();
  const v = useVoice();
  const [held, setHeld] = useState(0);
  const [asking, setAsking] = useState(false);
  const timer = useRef<number | null>(null);
  const saidOnce = useRef(false);

  const stopHold = () => {
    if (timer.current) window.clearInterval(timer.current);
    timer.current = null;
    setHeld(0);
  };

  const startHold = () => {
    if (asking || F.s.sosSent) return;
    stopHold();
    let n = 0;
    timer.current = window.setInterval(() => {
      n += 1;
      setHeld(n);
      if (n >= 3) {
        stopHold();
        confirm();
      }
    }, 1000);
  };

  const confirm = () => {
    setAsking(true);
    if (F.s.vibrate && 'vibrate' in navigator) navigator.vibrate?.([30, 60, 30]);
    v.say([F.line('say.sos.confirm')]);
  };

  const send = () => {
    setAsking(false);
    F.set({ sosSent: true });
    if (F.s.vibrate && 'vibrate' in navigator) navigator.vibrate?.([60, 40, 60, 40, 120]);
    v.say([F.line('say.sos.sent')], { listen: false });
  };

  useEffect(() => () => stopHold(), []);

  useScreenVoice([F.line('say.sos')], (t) => {
    if (asking) {
      if (has(t, 'yes') || has(t, 'sos')) return send(), true;
      if (has(t, 'no') || has(t, 'cancel')) return setAsking(false), v.say([F.line('say.ok')]), true;
      return false;
    }
    if (F.s.sosSent) {
      if (has(t, 'no') || has(t, 'stop')) return F.go('H0'), true;
      return false;
    }
    // Saying "emergency" once asks; saying it again confirms. Never one word away from sending.
    if (has(t, 'sos')) {
      if (!saidOnce.current) {
        saidOnce.current = true;
        confirm();
        return true;
      }
      send();
      return true;
    }
    if (has(t, 'help')) return F.go('HP'), true;
    if (has(t, 'no')) return F.go('H0'), true;
    return false;
  });

  if (F.s.sosSent) {
    return (
      <Screen header={<Header2 title={F.t('sos.sentTitle')} />} dock={<Dock label={F.t('home')} onClick={() => F.go('H0')} arrow={false} />}>
        <span className="hero-icon green"><Icon name="check" size={32} stroke={2} /></span>
        <h1 className="title">{F.t('sos.sentTitle')}</h1>
        <p className="body">{F.t('say.sos.sent')}</p>
      </Screen>
    );
  }

  return (
    <Screen header={<Header2 title={F.t('sos.title')} />} dock={<Dock label={F.t('hp.title')} onClick={() => F.go('HP')} arrow={false} />}>
      <h1 className="title">{F.t('sos.title')}</h1>
      <p className="body">{F.t('sos.body')}</p>

      <button
        className={`sos-btn ${held ? 'holding' : ''}`}
        onPointerDown={startHold}
        onPointerUp={stopHold}
        onPointerLeave={stopHold}
        onPointerCancel={stopHold}
        aria-label={F.t('sos.hold')}
      >
        <Icon name="shield" size={40} stroke={1.8} />
        <span>{held ? F.t('sos.holding', { n: 3 - held }) : F.t('sos.hold')}</span>
      </button>

      {asking && (
        <SystemAlert
          title={F.t('sos.confirmTitle')}
          body={F.t('sos.confirmBody')}
          actions={[
            { label: F.t('cancel'), onClick: () => setAsking(false) },
            { label: F.t('sos.send'), onClick: send, bold: true },
          ]}
        />
      )}
    </Screen>
  );
}
