// 3.3 · APPOINTMENTS — book, see, change, cancel.
//
// Five short questions, each with one answer, each answerable by voice or by
// touch: department, doctor, day, time, and then a read-back before anything
// is written. Cancelling is also read back: an appointment is not thrown away
// because a word was misheard.

import { useState } from 'react';
import { useFlow, type Appointment } from './flow';
import { Header2 } from './home';
import { BOOKABLE, dayName, doctor, doctorsIn, matchDoctor, matchPlace, nextDays, place, timeName } from './hospital';
import { Dock, Icon, Screen } from './ui';
import { has } from './voice/parse';
import { useScreenVoice, useVoice } from './voice/VoiceProvider';

/** The four days offered, worked out once per render of a booking screen. */
const DAYS = nextDays(4);

/* ------------------------------------------------------------------ *
 * B0 — What is already booked
 * ------------------------------------------------------------------ */

export function B0() {
  const F = useFlow();
  const v = useVoice();
  const [asking, setAsking] = useState(false);
  const appt: Appointment | undefined = F.s.appointments[0];
  const day = appt?.day || DAYS[0].iso;

  const line = appt
    ? F.line('say.b0', {
        doctor: F.t(doctor(appt.doctor).name),
        dept: F.t(place(appt.dept).name),
        day: dayName(day, F.t),
        time: timeName(appt.time, F.t),
      })
    : F.line('say.b0.none');

  const askCancel = () => {
    if (!appt) return;
    setAsking(true);
    v.say([
      F.line('say.b.cancelAsk', {
        doctor: F.t(doctor(appt.doctor).name),
        day: dayName(day, F.t),
        time: timeName(appt.time, F.t),
      }),
    ]);
  };

  const doCancel = () => {
    F.set({ appointments: [] });
    setAsking(false);
    v.say([F.line('say.b.cancelled')]);
  };

  useScreenVoice([line], (t) => {
    if (asking) {
      if (has(t, 'yes')) return doCancel(), true;
      if (has(t, 'no')) return setAsking(false), v.say([F.line('say.ok')]), true;
      return false;
    }
    if (has(t, 'cancel')) return askCancel(), true;
    if (has(t, 'reschedule')) return F.go('B3'), true;
    if (has(t, 'book') || has(t, 'yes') || has(t, 'next')) return F.go('B1'), true;
    return false;
  });

  return (
    <Screen
      header={<Header2 title={F.t('b0.title')} />}
      dock={<Dock label={F.t('b0.book')} onClick={() => F.go('B1')} />}
    >
      <h1 className="title">{F.t('b0.title')}</h1>

      <div className="section-label">{F.t('b0.upcoming')}</div>
      {!appt && <p className="body">{F.t('b0.none')}</p>}
      {appt && (
        <>
          <div className="card appt-card">
            <span className="row-title">{F.t(doctor(appt.doctor).name)}</span>
            <span className="row-sub">{F.t(place(appt.dept).name)} · {F.t('nav.room', { n: doctor(appt.doctor).room })}</span>
            <span className="appt-when">{dayName(day, F.t)} · {timeName(appt.time, F.t)}</span>
            <span className="row-sub mono">{F.t('b6.ref')}: {appt.ref}</span>
          </div>
          {asking && (
            <p className="info-box"><Icon name="info" size={20} /> {F.t('b.cancelTitle')}</p>
          )}
          <div className="set-row">
            {asking ? (
              <>
                <button className="btn soft" onClick={doCancel}>{F.t('yes')}</button>
                <button className="btn soft" onClick={() => setAsking(false)}>{F.t('no')}</button>
              </>
            ) : (
              <>
                <button className="btn soft" onClick={() => F.go('B3')}>{F.t('b0.resched')}</button>
                <button className="btn soft" onClick={askCancel}>{F.t('b0.cancel')}</button>
              </>
            )}
          </div>
        </>
      )}
    </Screen>
  );
}

/* ------------------------------------------------------------------ *
 * B1 — Which department
 * ------------------------------------------------------------------ */

export function B1() {
  const F = useFlow();

  const pick = (dept: string) => {
    F.set({ booking: { ...F.s.booking, dept, doctor: '' } });
    F.go('B2');
  };

  useScreenVoice([F.line('say.b1')], (t) => {
    // The same words the navigation search understands: "heart", "గుండె", "दिल".
    const p = matchPlace(t);
    if (p && BOOKABLE.some((b) => b.id === p.id)) return pick(p.id), true;
    return false;
  });

  return (
    <Screen header={<Header2 title={F.t('b1.title')} />} dock={<Dock label={F.t('back')} onClick={F.back} arrow={false} />}>
      <h1 className="title">{F.t('b1.title')}</h1>
      {BOOKABLE.map((p) => (
        <button key={p.id} className="option" onClick={() => pick(p.id)}>
          <span className="icon-chip blue"><Icon name={p.icon} size={22} /></span>
          <span className="row-text">
            <span className="row-title">{F.t(p.name)}</span>
            <span className="row-sub">
              {doctorsIn(p.id).length === 1 ? F.t('b1.oneDoctor') : F.t('b1.doctors', { n: doctorsIn(p.id).length })}
            </span>
          </span>
          <Icon name="arrow" size={20} />
        </button>
      ))}
    </Screen>
  );
}

/* ------------------------------------------------------------------ *
 * B2 — Which doctor
 * ------------------------------------------------------------------ */

export function B2() {
  const F = useFlow();
  const dept = F.s.booking.dept || 'cardio';
  const list = doctorsIn(dept);

  const pick = (id: string) => {
    F.set({ booking: { ...F.s.booking, doctor: id } });
    F.go('B3');
  };

  useScreenVoice(
    [F.line('say.b2', { dept: F.t(place(dept).name), list: list.map((d) => F.t(d.name)).join(', ') })],
    (t) => {
      const d = matchDoctor(t, list);
      if (d) return pick(d.id), true;
      if (has(t, 'first')) return pick(list[0].id), true;
      if (has(t, 'second') && list[1]) return pick(list[1].id), true;
      if (has(t, 'third') && list[2]) return pick(list[2].id), true;
      return false;
    },
  );

  return (
    <Screen header={<Header2 title={F.t('b2.title')} />} dock={<Dock label={F.t('back')} onClick={F.back} arrow={false} />}>
      <h1 className="title">{F.t('b2.title')}</h1>
      {list.map((d, i) => (
        <button key={d.id} className="option" onClick={() => pick(d.id)}>
          <span className="icon-chip blue"><Icon name="person" size={22} /></span>
          <span className="row-text">
            <span className="row-title">{i + 1}. {F.t(d.name)}</span>
            <span className="row-sub">{F.t('b2.room', { dept: F.t(place(d.dept).name), n: d.room })}</span>
          </span>
          <Icon name="arrow" size={20} />
        </button>
      ))}
    </Screen>
  );
}

/* ------------------------------------------------------------------ *
 * B3 — Which day
 * ------------------------------------------------------------------ */

export function B3() {
  const F = useFlow();
  const d = doctor(F.s.booking.doctor || 'rao');
  const day = F.s.booking.day || DAYS[0].iso;
  const [time, setTime] = useState(F.s.booking.time || d.slots[0]);

  // Two of the six slots are gone, so the screen shows what a real diary looks
  // like rather than a grid where everything is free.
  const all = ['09:30', '10:00', '10:30', '11:00', '11:30', '12:00'];
  const free = (t: string) => d.slots.includes(t) || ['10:00', '11:00', '12:00'].includes(t);

  const pickDay = (iso: string) => F.set({ booking: { ...F.s.booking, day: iso } });
  const pickTime = (t: string) => {
    if (!free(t)) return;
    setTime(t);
    F.set({ booking: { ...F.s.booking, time: t } });
  };
  const book = () => {
    F.set({ booking: { ...F.s.booking, day, time } });
    F.go('B5');
  };

  useScreenVoice(
    [F.line('say.b3', { doctor: F.t(d.name), dept: F.t(place(d.dept).name), day: dayName(day, F.t), time: timeName(time, F.t) })],
    (t) => {
      if (has(t, 'book') || has(t, 'yes') || has(t, 'next')) return book(), true;
      if (has(t, 'tomorrow') || has(t, 'first')) return pickDay(DAYS[0].iso), true;
      if (has(t, 'second')) return pickDay(DAYS[1].iso), true;
      if (has(t, 'third')) return pickDay(DAYS[2].iso), true;
      const digits = t.replace(/\D+/g, '');
      const slot = all.find((x) => free(x) && digits.includes(x.replace(':', '')));
      if (slot) return pickTime(slot), true;
      const dayHit = DAYS.find((x) => dayName(x.iso, F.t).toLowerCase().split(/[\s,]+/).some((w) => w.length > 2 && t.toLowerCase().includes(w)));
      if (dayHit) return pickDay(dayHit.iso), true;
      return false;
    },
  );

  const initials = F.t(d.name).split(' ').slice(-2).map((w) => w[0]).join('').slice(0, 2);

  return (
    <Screen
      className="booking"
      header={<Header2 title={F.t('b3.title')} />}
      dock={
        <div className="pay-dock">
          <span className="fee">
            <span className="row-sub">{F.t('b3.fee')}</span>
            <b>₹800</b>
          </span>
          <Dock label={F.t('b3.bookAt', { time })} onClick={book} arrow={false} />
        </div>
      }
    >
      <div className="doc-head">
        <span className="avatar xl">{initials}</span>
        <span className="row-text">
          <span className="doc-name">{F.t(d.name)}</span>
          <span className="row-sub">{F.t(place(d.dept).name)} · MD, DM</span>
          <span className="stars">★ 4.8 <i>{F.t('b3.reviews', { n: 212 })}</i></span>
        </span>
      </div>

      <div className="doc-stats">
        <div><b>{F.t('b3.years', { n: 14 })}</b><span>{F.t('b3.exp')}</span></div>
        <div><b>2,400+</b><span>{F.t('b3.patients')}</span></div>
        <div><b>{F.t('nav.room', { n: d.room })}</b><span>{F.t('nav.floor', { n: d.floor })}</span></div>
      </div>

      <div className="sec-head">
        <h2 className="sec-title">{F.t('b3.chooseDay')}</h2>
      </div>
      <div className="day-row">
        {DAYS.map((x) => {
          const [, m, dd] = x.iso.split('-').map(Number);
          const dow = dayName(x.iso, F.t).split(',')[0].slice(0, 3);
          return (
            <button key={x.iso} className={`day-chip ${day === x.iso ? 'on' : ''}`} onClick={() => pickDay(x.iso)} aria-pressed={day === x.iso}>
              <span>{dow}</span>
              <b>{dd}</b>
              <i>{m}</i>
            </button>
          );
        })}
      </div>

      <div className="sec-head">
        <h2 className="sec-title">{F.t('b3.times')}</h2>
      </div>
      <div className="time-grid">
        {all.map((t) => (
          <button
            key={t}
            className={`time-pill ${time === t ? 'on' : ''} ${free(t) ? '' : 'gone'}`}
            onClick={() => pickTime(t)}
            disabled={!free(t)}
            aria-pressed={time === t}
            aria-label={free(t) ? timeName(t, F.t) : `${timeName(t, F.t)}, ${F.t('b3.taken')}`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="opd-card">
        <span className="opd-map" aria-hidden="true"><Icon name="pin" size={18} /></span>
        <span className="row-text">
          <span className="row-title">{F.t('b3.opd', { dept: F.t(place(d.dept).name) })}</span>
          <span className="row-sub">{F.t('nav.floor', { n: d.floor })}</span>
        </span>
      </div>
    </Screen>
  );
}

/* ------------------------------------------------------------------ *
 * B4 — What time
 * ------------------------------------------------------------------ */

export function B4() {
  const F = useFlow();
  const d = doctor(F.s.booking.doctor || 'rao');

  const pick = (time: string) => {
    F.set({ booking: { ...F.s.booking, time } });
    F.go('B5');
  };

  useScreenVoice(
    [F.line('say.b4', { doctor: F.t(d.name), list: d.slots.map((s) => timeName(s, F.t)).join(', ') })],
    (t) => {
      if (has(t, 'first')) return pick(d.slots[0]), true;
      if (has(t, 'second') && d.slots[1]) return pick(d.slots[1]), true;
      if (has(t, 'third') && d.slots[2]) return pick(d.slots[2]), true;
      // "ten thirty", "10 30", "nine"
      const digits = t.replace(/\D+/g, '');
      const hit = d.slots.find((s) => digits.includes(s.replace(':', '')) || digits === s.split(':')[0].replace(/^0/, ''));
      if (hit) return pick(hit), true;
      return false;
    },
  );

  return (
    <Screen header={<Header2 title={F.t('b4.title')} />} dock={<Dock label={F.t('back')} onClick={F.back} arrow={false} />}>
      <h1 className="title">{F.t('b4.title')}</h1>
      <p className="body">{F.t(d.name)}</p>
      {d.slots.map((s, i) => (
        <button key={s} className="option" onClick={() => pick(s)}>
          <span className="icon-chip blue"><Icon name="calendar" size={22} /></span>
          <span className="row-text">
            <span className="row-title">{i + 1}. {s}</span>
            <span className="row-sub">{timeName(s, F.t)}</span>
          </span>
          <Icon name="arrow" size={20} />
        </button>
      ))}
    </Screen>
  );
}

/* ------------------------------------------------------------------ *
 * B5 — Read it back before booking anything
 * ------------------------------------------------------------------ */

export function B5() {
  const F = useFlow();
  const b = F.s.booking;
  const d = doctor(b.doctor || 'rao');
  const day = b.day || DAYS[0].iso;
  const time = b.time || d.slots[0];

  const book = () => {
    const ref = 'A ' + String(100 + Math.floor(Math.random() * 899)).split('').join(' ');
    F.set({ appointments: [{ dept: b.dept || d.dept, doctor: d.id, day, time, ref }] });
    F.go('B6', { replace: true });
  };

  useScreenVoice(
    [F.line('say.b5', { doctor: F.t(d.name), dept: F.t(place(b.dept || d.dept).name), day: dayName(day, F.t), time: timeName(time, F.t) })],
    (t) => {
      if (has(t, 'yes') || has(t, 'next') || has(t, 'book')) return book(), true;
      if (has(t, 'no') || has(t, 'cancel') || has(t, 'back')) return F.back(), true;
      return false;
    },
  );

  const rows = [
    ['b5.doctor', F.t(d.name)],
    ['b5.dept', F.t(place(b.dept || d.dept).name)],
    ['b5.day', dayName(day, F.t)],
    ['b5.time', timeName(time, F.t)],
  ] as const;

  return (
    <Screen
      header={<Header2 title={F.t('b5.title')} />}
      dock={<Dock label={F.t('confirm')} onClick={book} below={<button className="btn link" onClick={F.back}>{F.t('back')}</button>} />}
    >
      <h1 className="title">{F.t('b5.title')}</h1>
      <div className="card">
        {rows.map(([k, val]) => (
          <div key={k} className="record-row">
            <span className="record-key">{F.t(k)}</span>
            <span className="record-val">{val}</span>
          </div>
        ))}
      </div>
    </Screen>
  );
}

/* ------------------------------------------------------------------ *
 * B6 — Booked
 * ------------------------------------------------------------------ */

export function B6() {
  const F = useFlow();
  const a = F.s.appointments[0];
  const d = doctor(a?.doctor || 'rao');
  const where = `${F.t(place(d.dept).name)}, ${F.t('nav.room', { n: d.room })}`;

  useScreenVoice(
    [F.line('say.b6', { doctor: F.t(d.name), day: dayName(a?.day || DAYS[0].iso, F.t), time: timeName(a?.time || d.slots[0], F.t), where, ref: a?.ref || '' })],
    (t) => {
      if (has(t, 'yes') || has(t, 'next')) return F.go('H0'), true;
      return false;
    },
  );

  return (
    <Screen header={<Header2 title={F.t('b6.title')} />} dock={<Dock label={F.t('home')} onClick={() => F.go('H0')} arrow={false} />}>
      <span className="hero-icon green"><Icon name="check" size={32} stroke={2} /></span>
      <h1 className="title">{F.t('b6.title')}</h1>
      <p className="body">{F.t('b6.body', { doctor: F.t(d.name), day: dayName(a?.day || DAYS[0].iso, F.t), time: timeName(a?.time || d.slots[0], F.t), where })}</p>
      <div className="card id-card">
        <span className="row-sub">{F.t('b6.ref')}</span>
        <span className="id-value">{a?.ref}</span>
      </div>
    </Screen>
  );
}
