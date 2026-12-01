// 1 · HOME, the notifications behind the bell, and settings.
//
// Home is the one screen a patient comes back to all day, so it answers three
// questions before it offers anything: who it thinks you are, where you are in
// today's visit, and what it heard last. The big mic is the whole interface for
// someone who cannot see the list below it; the list is there for someone who
// can see a little, or for a relative holding the phone.

import { useEffect, useState } from 'react';
import { useFlow } from './flow';
import { NOTICES, STAGES, TOKEN, dayName, doctor, matchPlace, place, placeWhere } from './hospital';
import { prewarmOcr } from './ocr';
import { BigMic, Dock, HelpButton, Icon, Screen, SpeakingPill } from './ui';
import { has } from './voice/parse';
import { useScreenVoice, useVoice } from './voice/VoiceProvider';

/** Every "take me somewhere" route in the app comes through here, so the
 *  confirm-back step (N2) can never be skipped by accident. */
export function useGoTo() {
  const F = useFlow();
  return (placeId: string) => {
    F.set({ destId: placeId, navStep: 0, navLost: false });
    F.go('N2');
  };
}

/* ------------------------------------------------------------------ *
 * H0 — Home
 * ------------------------------------------------------------------ */

export function H0() {
  const F = useFlow();
  const v = useVoice();
  const goTo = useGoTo();
  const unread = F.s.noticesRead ? 0 : NOTICES.length;
  const stage = STAGES[F.s.visitStage];
  const appt = F.s.appointments[0];
  const doc = appt ? doctor(appt.doctor) : doctor('rao');
  const name = F.s.name || 'Priya Sharma';
  const initials = name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  // Load the OCR engine while the patient reads the home screen, so the first
  // prescription scan is not the slow one.
  useEffect(() => { prewarmOcr(); }, []);

  useScreenVoice(
    [F.line('say.h0.status', { token: TOKEN.mineSpoken, stage: F.t(stage.name) }), F.line('say.h0.v2')],
    (t) => {
      if (has(t, 'prescription') || has(t, 'scan')) return F.go('P1'), true;
      if (has(t, 'sos')) return F.go('SOS'), true;
      if (has(t, 'help')) return F.go('HP'), true;
      if (has(t, 'token')) return F.go('V2'), true;
      if (has(t, 'visit')) return F.go('V1'), true;
      if (has(t, 'book')) return F.go('B0'), true;
      if (has(t, 'pay')) return F.go('Y1'), true;
      if (has(t, 'record')) return F.go('C1'), true;
      if (has(t, 'notifications')) return F.go('NT'), true;
      if (has(t, 'settings')) return F.go('ST'), true;
      const p = matchPlace(t);
      if (p) return goTo(p.id), true;
      if (has(t, 'nav')) return F.go('N1'), true;
      return false;
    },
  );

  /* The four department tiles from the design, in the same order and colour. */
  const tiles = [
    ['cardio', 'heart', 'rose'],
    ['pharmacy', 'meds', 'mint'],
    ['lab', 'flask', 'sand'],
    ['eye', 'eye', 'sky'],
  ] as const;

  /* "Places near you" — the two cards in the design, with live-sounding detail. */
  const near = [
    { id: 'pharmacy', icon: 'meds', tone: 'mint', note: F.t('h0.openUntil'), noteTone: 'good' },
    { id: 'lab', icon: 'flask', tone: 'sand', note: F.t('h0.waitMin', { n: 12 }), noteTone: 'warn' },
  ] as const;

  return (
    <Screen
      className="home"
      header={
        <div className="home-top">
          <span className="avatar lg">{initials}</span>
          <span className="who">
            <span className="who-greet">{F.t('h0.morning')}</span>
            <span className="who-name">{name}</span>
          </span>
          <button className="round-icon" onClick={() => F.go('HP')} aria-label={F.t('h0.help')}>
            <Icon name="help" size={22} />
          </button>
          <button className="round-icon" onClick={() => F.go('NT')} aria-label={`${F.t('h0.notif')}${unread ? `, ${F.t('h0.unread', { n: unread })}` : ''}`}>
            <Icon name="bell" size={22} />
            {unread > 0 && <span className="bell-pip" />}
          </button>
        </div>
      }
      dock={<TabBar />}
    >
      {/* Search, as drawn: a field and a filter button. Tapping either opens the
          spoken destination search, because typing is not the point here. */}
      <div className="search-row">
        <button className="search-field" onClick={() => F.go('N1')}>
          <Icon name="search" size={20} />
          <span>{F.t('h0.search')}</span>
        </button>
        <button className="filter-btn" onClick={() => F.go('N1')} aria-label={F.t('h0.search')}>
          <Icon name="filter" size={20} />
        </button>
      </div>

      {/* The appointment card — the first thing the design shows, and the first
          thing a patient asks about. */}
      {appt && (
        <div className="appt-hero">
          <div className="appt-hero-top">
            <span className="avatar">{F.t(doc.name).split(' ').slice(-2).map((w) => w[0]).join('').slice(0, 2)}</span>
            <span className="row-text">
              <span className="appt-doc">{F.t(doc.name)}</span>
              <span className="row-sub">{F.t(place(doc.dept).name)} · {F.t('nav.room', { n: doc.room })}</span>
            </span>
            <span className="chip-confirmed">{F.t('h0.confirmed')}</span>
          </div>
          <div className="appt-hero-when">
            <span><Icon name="calendar" size={18} /> {dayName(appt.day || todayIso(), F.t)}</span>
            <span><Icon name="clock" size={18} /> {appt.time}</span>
          </div>
          <button className="btn primary" onClick={() => goTo(doc.dept)}>
            <Icon name="route" size={20} />
            <span>{F.t('h0.directions', { n: doc.room })}</span>
          </button>
        </div>
      )}

      <div className="sec-head">
        <h2 className="sec-title">{F.t('h0.departments')}</h2>
        <button className="sec-link" onClick={() => F.go('N1')}>{F.t('h0.seeAll')}</button>
      </div>
      <div className="tile-row">
        {tiles.map(([id, icon, tone]) => (
          <button key={id} className="tile" onClick={() => goTo(id)}>
            <span className={`tile-chip ${tone}`}><Icon name={icon} size={24} /></span>
            <span className="tile-label">{F.t(place(id).name)}</span>
          </button>
        ))}
      </div>

      <div className="sec-head">
        <h2 className="sec-title">{F.t('h0.near')}</h2>
        <button className="sec-link" onClick={() => F.go('N1')}>{F.t('h0.map')}</button>
      </div>
      <div className="near-row">
        {near.map((n) => {
          const p = place(n.id);
          return (
            <button key={n.id} className="near-card" onClick={() => goTo(n.id)}>
              <span className={`tile-chip ${n.tone}`}><Icon name={n.icon} size={22} /></span>
              <span className="near-name">{F.t(p.name)}</span>
              <span className="row-sub">
                {F.t('h0.floorM', { floor: p.floor === 0 ? F.t('nav.ground') : F.t('nav.floor', { n: p.floor }), m: p.metres })}
              </span>
              <span className={`near-note ${n.noteTone}`}>{n.note}</span>
            </button>
          );
        })}
      </div>

      {/* Everything the tiles do not cover, still one tap and one word away. */}
      <div className="sec-head">
        <h2 className="sec-title">{F.t('h0.all')}</h2>
      </div>
      {([
        ['doc', 'h0.rx', () => F.go('P1')],
        ['target', 'h0.visitRow', () => F.go('V1')],
        ['calendar', 'h0.appt', () => F.go('B0')],
        ['mic', 'h0.rec', () => F.go('C1')],
        ['doc', 'h0.pay', () => F.go('Y1')],
        ['shield', 'h0.settings', () => F.go('ST')],
      ] as const).map(([icon, key, run]) => (
        <button key={key} className="option compact" onClick={run}>
          <span className="icon-chip blue"><Icon name={icon} size={20} /></span>
          <span className="row-text"><span className="row-title">{F.t(key)}</span></span>
          <Icon name="arrow" size={18} />
        </button>
      ))}
      <button className="option compact danger" onClick={() => F.go('SOS')}>
        <span className="icon-chip red"><Icon name="shield" size={20} /></span>
        <span className="row-text"><span className="row-title">{F.t('hp.sos')}</span></span>
        <Icon name="arrow" size={18} />
      </button>
      <p className="fine">{F.t('h0.demoNote')}</p>
    </Screen>
  );
}

/** Today, as an ISO date — the demo appointment has no stored day until booked. */
function todayIso() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * The bottom bar from the design: Home · Map · Visit, and the mic as the
 * floating button beside them. The mic is the biggest target on the screen
 * and always in the same place, which is the whole point for a blind user.
 */
export function TabBar() {
  const F = useFlow();
  const tabs = [
    ['home', 'tab.home', 'H0'],
    ['route', 'tab.map', 'N1'],
    ['calendar', 'tab.visit', 'V1'],
  ] as const;
  return (
    <div className="tabbar">
      <div className="tabs">
        {tabs.map(([icon, label, id]) => (
          <button
            key={id}
            className={`tab ${F.screen === id ? 'on' : ''}`}
            aria-current={F.screen === id ? 'page' : undefined}
            onClick={() => F.go(id)}
          >
            <Icon name={icon} size={22} />
            <span>{F.t(label)}</span>
          </button>
        ))}
      </div>
      <BigMic compact />
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * NT — Notifications
 * ------------------------------------------------------------------ */

export function NT() {
  const F = useFlow();
  const v = useVoice();

  const ago = (n: number) => (n < 60 ? F.t('nt.minsAgo', { n }) : F.t('nt.hoursAgo', { n: Math.round(n / 60) }));

  const open = (i: number) => {
    F.set({ noticesRead: true });
    F.go(NOTICES[i].goto);
  };

  // Read them out, numbered, so "open two" works without seeing the screen.
  const lines = [
    F.line('say.nt', { n: NOTICES.length }),
    ...NOTICES.map((n, i) => ({ text: `${i + 1}. ${F.t(n.title)}. ${F.t(n.body)}`, lang: v.lang })),
  ];

  useScreenVoice(lines, (t) => {
    if (has(t, 'first')) return open(0), true;
    if (has(t, 'second')) return open(1), true;
    if (has(t, 'third')) return open(2), true;
    if (has(t, 'fourth')) return open(3), true;
    if (has(t, 'token')) return open(0), true;
    if (has(t, 'book')) return open(1), true;
    if (has(t, 'pay')) return open(2), true;
    if (has(t, 'prescription')) return open(3), true;
    if (has(t, 'no') || has(t, 'stop')) return F.set({ noticesRead: true }), F.go('H0'), true;
    return false;
  });

  const read = F.s.noticesRead;

  return (
    <Screen
      header={<Header2 title={F.t('nt.title')} />}
      dock={
        <Dock
          label={read ? F.t('home') : F.t('nt.clear')}
          onClick={() => (read ? F.go('H0') : F.set({ noticesRead: true }))}
          arrow={false}
        />
      }
    >
      <h1 className="title">{F.t('nt.title')}</h1>
      {read && <p className="body faint-line">{F.t('nt.none')}</p>}
      {NOTICES.map((n, i) => (
        <button
          key={n.id}
          className={`notice ${n.urgent && !read ? 'urgent' : ''} ${read ? 'read' : ''}`}
          onClick={() => open(i)}
          aria-label={`${F.t('nt.open')}: ${F.t(n.title)}. ${F.t(n.body)}`}
        >
          <span className={`icon-chip ${n.urgent && !read ? 'amber' : 'blue'}`}><Icon name={n.icon} size={22} /></span>
          <span className="row-text">
            <span className="row-title">{i + 1}. {F.t(n.title)}</span>
            <span className="row-sub">{F.t(n.body)}</span>
            <span className="row-sub faint">{ago(n.ago)}</span>
          </span>
          <Icon name="arrow" size={20} />
        </button>
      ))}
    </Screen>
  );
}

/* ------------------------------------------------------------------ *
 * ST — Settings
 * ------------------------------------------------------------------ */

export function ST() {
  const F = useFlow();
  const v = useVoice();
  const [a11y, setA11y] = useState(false);
  // Same reason as A0b: the sample must play after the new voice is committed.
  const [preview, setPreview] = useState(0);
  useEffect(() => {
    if (preview) v.say([F.line('say.vc.sample')], { listen: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preview]);
  const pickVoice = (g: 'female' | 'male') => {
    v.setGender(g);
    setPreview((n) => n + 1);
  };

  useScreenVoice([F.line('say.st')], (t) => {
    if (has(t, 'lang_te')) return v.setLang('te'), true;
    if (has(t, 'lang_hi')) return v.setLang('hi'), true;
    if (has(t, 'lang_ta')) return v.setLang('ta'), true;
    if (has(t, 'lang_en')) return v.setLang('en'), true;
    if (has(t, 'female')) return pickVoice('female'), true;
    if (has(t, 'male')) return pickVoice('male'), true;
    if (has(t, 'quiet')) return v.setRate(Math.max(0.5, v.rate - 0.1)), true;
    if (has(t, 'back') || has(t, 'no')) return F.back(), true;
    return false;
  });

  const langs = [
    ['en', 'English'],
    ['te', 'తెలుగు'],
    ['hi', 'हिंदी'],
    ['ta', 'தமிழ்'],
  ] as const;

  return (
    <Screen header={<Header2 title={F.t('st.title')} />} dock={<Dock label={F.t('home')} onClick={() => F.go('H0')} arrow={false} />}>
      <h1 className="title">{F.t('st.title')}</h1>

      <div className="section-label">{F.t('st.lang')}</div>
      <div className="qa-row">
        {langs.map(([id, label]) => (
          <button key={id} className={`qa ${v.lang === id ? 'on' : ''}`} onClick={() => v.setLang(id)} aria-pressed={v.lang === id}>
            <span>{label}</span>
          </button>
        ))}
      </div>

      <div className="section-label">{F.t('st.voice')}</div>
      <div className="segmented">
        {(['female', 'male'] as const).map((g) => (
          <button
            key={g}
            className={v.gender === g ? 'on' : ''}
            aria-pressed={v.gender === g}
            onClick={() => pickVoice(g)}
          >
            {F.t(g === 'female' ? 'vc.female' : 'vc.male')}
          </button>
        ))}
      </div>

      <div className="section-label">{F.t('st.speed')}</div>
      <div className="set-row">
        <button className="btn soft" onClick={() => v.setRate(Math.max(0.5, Math.round((v.rate - 0.05) * 100) / 100))}>{F.t('st.slower')}</button>
        <span className="set-val">{v.rate.toFixed(2)}×</span>
        <button className="btn soft" onClick={() => v.setRate(Math.min(1.2, Math.round((v.rate + 0.05) * 100) / 100))}>{F.t('st.faster')}</button>
      </div>

      <div className="section-label">{F.t('st.detail')}</div>
      <div className="segmented">
        {(['short', 'full'] as const).map((k) => (
          <button key={k} className={F.s.verbosity === k ? 'on' : ''} onClick={() => F.set({ verbosity: k })} aria-pressed={F.s.verbosity === k}>
            {F.t(k === 'short' ? 'st.short' : 'st.full')}
          </button>
        ))}
      </div>

      <div className="list">
        <div className="list-row static">
          <span className="row-text"><span className="row-title">{F.t('st.vibrate')}</span></span>
          <button className={`toggle ${F.s.vibrate ? 'on' : ''}`} onClick={() => F.set({ vibrate: !F.s.vibrate })} aria-pressed={F.s.vibrate} aria-label={F.t('st.vibrate')} />
        </div>
        {([
          ['st.contact', 'st.contactVal'],
          ['st.centre', 'st.centreVal'],
          ['st.privacy', 'st.privacyVal'],
        ] as const).map(([k, val]) => (
          <div key={k} className="list-row static">
            <span className="row-text">
              <span className="row-title">{F.t(k)}</span>
              <span className="row-sub">{F.t(val)}</span>
            </span>
          </div>
        ))}
        <button
          className="list-row"
          onClick={() => {
            setA11y((x) => !x);
            if (!a11y) v.say([F.line('st.a11yText')]);
          }}
          aria-expanded={a11y}
        >
          <span className="row-text">
            <span className="row-title">{F.t('st.a11y')}</span>
            {a11y && <span className="row-sub">{F.t('st.a11yText')}</span>}
          </span>
          <Icon name={a11y ? 'minus' : 'plus'} size={20} />
        </button>
      </div>
    </Screen>
  );
}

/** A header with a title, for the screens that are not part of a numbered flow. */
export function Header2({ title }: { title: string }) {
  const F = useFlow();
  const v = useVoice();
  return (
    <div className="header">
      {F.canGoBack ? (
        <button className="icon-btn" onClick={F.back} aria-label={F.t('back')}><Icon name="back" /></button>
      ) : (
        <span />
      )}
      {v.speaking ? <SpeakingPill /> : <span className="head-title">{title}</span>}
      <HelpButton />
    </div>
  );
}
