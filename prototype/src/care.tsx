// 3.4 · CONSULTATION RECORDING and 3.5 · PAYMENTS.
//
// Two flows that touch things you must never get wrong for a blind patient:
// recording another person, and money.
//
//  * Recording asks for the DOCTOR'S consent before it starts, says where the
//    audio stays, and goes quiet while it runs so it does not talk over the
//    consultation.
//  * Payment is read back with the exact amount and who it goes to, and is then
//    handed to the patient's own UPI app. VaaniCare never holds the money and
//    never approves a payment on the patient's behalf. In this prototype no
//    real payment happens at all, and the screen says so.

import { useEffect, useState } from 'react';
import { useFlow } from './flow';
import { Header2, useGoTo } from './home';
import { BILLS, billTotal } from './hospital';
import { Dock, Icon, Screen } from './ui';
import { has } from './voice/parse';
import { useScreenVoice, useVoice } from './voice/VoiceProvider';

/* ------------------------------------------------------------------ *
 * C1 — Consent, before anything is recorded
 * ------------------------------------------------------------------ */

export function C1() {
  const F = useFlow();

  const start = () => {
    F.set({ recConsent: true });
    F.go('C2');
  };

  useScreenVoice([F.line('say.c1')], (t) => {
    if (has(t, 'yes') || has(t, 'next') || has(t, 'record')) return start(), true;
    if (has(t, 'no') || has(t, 'later')) return F.go('H0'), true;
    if (has(t, 'play')) return F.go('C3'), true;
    return false;
  });

  return (
    <Screen
      header={<Header2 title={F.t('h0.rec')} />}
      dock={
        <Dock
          label={F.t('c1.asked')}
          onClick={start}
          below={
            <>
              <button className="btn link" onClick={() => F.go('H0')}>{F.t('c1.not')}</button>
              {F.s.recordings.length > 0 && <button className="btn link" onClick={() => F.go('C3')}>{F.t('c1.saved')}</button>}
            </>
          }
        />
      }
    >
      <div className="hero-icon blue"><Icon name="mic" size={30} /></div>
      <h1 className="title">{F.t('c1.title')}</h1>
      <p className="body">{F.t('c1.body')}</p>
      <p className="info-box"><Icon name="lock" size={20} /> {F.t('st.privacyVal')}</p>
    </Screen>
  );
}

/* ------------------------------------------------------------------ *
 * C2 — Recording. VaaniCare stays quiet.
 * ------------------------------------------------------------------ */

export function C2() {
  const F = useFlow();
  const v = useVoice();
  const [secs, setSecs] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const stop = () => {
    const mins = Math.max(1, Math.round(secs / 60));
    F.set({ recordings: [mins, ...F.s.recordings] });
    v.say([F.line('say.c2.stopped', { mins })], { listen: false }).then(() => F.go('C3', { replace: true }));
  };

  useScreenVoice([F.line('say.c2')], (t) => {
    if (has(t, 'stop') || has(t, 'no') || has(t, 'next')) return stop(), true;
    return false;
  });

  const mm = String(Math.floor(secs / 60)).padStart(2, '0');
  const ss = String(secs % 60).padStart(2, '0');

  return (
    <Screen header={<Header2 title={F.t('c2.title')} />} dock={<Dock label={F.t('c2.stop')} onClick={stop} arrow={false} />}>
      <div className="hero-icon red pulse"><Icon name="mic" size={30} /></div>
      <h1 className="title">{F.t('c2.title')}</h1>
      <p className="rec-time" aria-live="off">{mm}:{ss}</p>
      <p className="body center">{F.t('c2.hint')}</p>
    </Screen>
  );
}

/* ------------------------------------------------------------------ *
 * C3 — What has been saved
 * ------------------------------------------------------------------ */

export function C3() {
  const F = useFlow();
  const v = useVoice();
  const list = F.s.recordings;

  const remove = (i: number) => F.set({ recordings: list.filter((_, n) => n !== i) });

  useScreenVoice([F.line('say.c3', { n: list.length })], (t) => {
    if (has(t, 'del')) return list.length ? (remove(0), v.say([F.line('say.ok')]), true) : false;
    if (has(t, 'play')) return v.say([F.line('say.ok')]), true;
    if (has(t, 'record')) return F.go('C1', { replace: true }), true;
    return false;
  });

  return (
    <Screen header={<Header2 title={F.t('c3.title')} />} dock={<Dock label={F.t('home')} onClick={() => F.go('H0')} arrow={false} />}>
      <h1 className="title">{F.t('c3.title')}</h1>
      {!list.length && <p className="body">{F.t('c3.none')}</p>}
      {list.map((mins, i) => (
        <div key={i} className="list-row static">
          <span className="icon-chip blue"><Icon name="speaker" size={22} /></span>
          <span className="row-text">
            <span className="row-title">{i + 1}. {F.t('c3.item', { mins })}</span>
          </span>
          <button className="chip-btn" onClick={() => v.say([F.line('say.ok')])}>{F.t('c3.play')}</button>
          <button className="chip-btn" onClick={() => remove(i)}>{F.t('c3.delete')}</button>
        </div>
      ))}
      <p className="fine">{F.t('c3.demoNote')}</p>
    </Screen>
  );
}

/* ------------------------------------------------------------------ *
 * Y1 — What is due
 * ------------------------------------------------------------------ */

export function Y1() {
  const F = useFlow();
  const goTo = useGoTo();
  const money = (n: number) => F.t('money', { n: n.toLocaleString('en-IN') });

  useScreenVoice(
    F.s.paid
      ? [F.line('y1.none')]
      : [F.line('say.y1', {
          a: `${F.t(BILLS[0].what)}, ${money(BILLS[0].rupees)}`,
          b: `${F.t(BILLS[1].what)}, ${money(BILLS[1].rupees)}`,
          total: money(billTotal),
        })],
    (t) => {
      if (has(t, 'pay') || has(t, 'yes')) return F.s.paid ? false : (F.go('Y2'), true);
      if (has(t, 'nav') || has(t, 'no')) return goTo('billing'), true;
      return false;
    },
  );

  if (F.s.paid) {
    return (
      <Screen header={<Header2 title={F.t('y1.title')} />} dock={<Dock label={F.t('home')} onClick={() => F.go('H0')} arrow={false} />}>
        <span className="hero-icon green"><Icon name="check" size={32} stroke={2} /></span>
        <h1 className="title">{F.t('y1.none')}</h1>
      </Screen>
    );
  }

  return (
    <Screen
      header={<Header2 title={F.t('y1.title')} />}
      dock={
        <Dock
          label={F.t('y1.pay')}
          onClick={() => F.go('Y2')}
          below={<button className="btn link" onClick={() => goTo('billing')}>{F.t('y1.counter')}</button>}
        />
      }
    >
      <h1 className="title">{F.t('y1.title')}</h1>
      <div className="card">
        {BILLS.map((b) => (
          <div key={b.id} className="record-row">
            <span className="record-key">{F.t(b.what)}</span>
            <span className="record-val">{money(b.rupees)}</span>
          </div>
        ))}
        <div className="record-row total">
          <span className="record-key"><b>{F.t('y1.total')}</b></span>
          <span className="record-val"><b>{money(billTotal)}</b></span>
        </div>
      </div>
    </Screen>
  );
}

/* ------------------------------------------------------------------ *
 * Y2 — Hand it to the patient's own UPI app
 * ------------------------------------------------------------------ */

export function Y2() {
  const F = useFlow();
  const money = F.t('money', { n: billTotal.toLocaleString('en-IN') });

  const paid = () => {
    F.set({ paid: true });
    F.go('Y3', { replace: true });
  };

  useScreenVoice([F.line('say.y2', { amount: money })], (t) => {
    if (has(t, 'yes') || has(t, 'next') || has(t, 'pay')) return paid(), true;
    if (has(t, 'no') || has(t, 'cancel') || has(t, 'back')) return F.back(), true;
    return false;
  });

  return (
    <Screen
      header={<Header2 title={F.t('y1.pay')} />}
      dock={<Dock label={F.t('y2.open')} onClick={paid} below={<button className="btn link" onClick={F.back}>{F.t('cancel')}</button>} />}
    >
      <div className="hero-icon blue"><Icon name="lock" size={30} /></div>
      <h1 className="title">{F.t('y2.title', { amount: money })}</h1>
      <p className="body">{F.t('y2.to')}</p>
      <p className="body">{F.t('y2.body')}</p>
      <p className="fine">{F.t('y2.demoNote')}</p>
    </Screen>
  );
}

/* ------------------------------------------------------------------ *
 * Y3 — Paid
 * ------------------------------------------------------------------ */

export function Y3() {
  const F = useFlow();
  const money = F.t('money', { n: billTotal.toLocaleString('en-IN') });
  const ref = 'R 4 9 2 1';

  useScreenVoice([F.line('say.y3', { amount: money, ref })], (t) => {
    if (has(t, 'yes') || has(t, 'next')) return F.go('H0'), true;
    return false;
  });

  return (
    <Screen header={<Header2 title={F.t('y3.title')} />} dock={<Dock label={F.t('home')} onClick={() => F.go('H0')} arrow={false} />}>
      <span className="hero-icon green"><Icon name="check" size={32} stroke={2} /></span>
      <h1 className="title">{F.t('y3.title')}</h1>
      <p className="body">{F.t('y3.body', { amount: money })}</p>
      <div className="card id-card">
        <span className="row-sub">{F.t('y3.receipt')}</span>
        <span className="id-value">{ref}</span>
      </div>
    </Screen>
  );
}
