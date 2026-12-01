// 2 · NAVIGATE — the part of the app a blind patient uses while walking.
//
// Three rules shape these screens:
//   1. One instruction at a time. Never a paragraph of directions.
//   2. Nothing starts until it has been confirmed back (N2).
//   3. When the app does not know where the patient is, it SAYS so (N3) and
//      offers a person instead. It never guesses a position and walks someone
//      into a staircase.

import { useEffect, useRef, useState } from 'react';
import { useFlow } from './flow';
import { Header2 } from './home';
import { AROUND, DOCTORS, PLACES, doctor, matchDoctor, matchPlace, place, placeWhere, routeFor } from './hospital';
import { Dock, Icon, Screen } from './ui';
import { has } from './voice/parse';
import { useScreenVoice, useVoice } from './voice/VoiceProvider';

/* ------------------------------------------------------------------ *
 * N1 — Where do you want to go?
 * ------------------------------------------------------------------ */

export function N1() {
  const F = useFlow();
  const v = useVoice();

  const pick = (id: string) => {
    F.set({ destId: id, navStep: 0, navLost: false });
    F.go('N2');
  };

  useScreenVoice([F.line('say.n1')], (t) => {
    const p = matchPlace(t);
    if (p) return pick(p.id), true;
    // "Doctor Rao" is a destination too: the design lets a patient search by
    // the name on their slip and be taken to that doctor's room.
    const d = matchDoctor(t, DOCTORS);
    if (d) {
      v.say([F.line('say.n1.doctor', { doctor: F.t(d.name), where: `${F.t('nav.room', { n: d.room })}, ${F.t('nav.floor', { n: d.floor })}` })]);
      return pick(d.dept), true;
    }
    if (has(t, 'help')) return F.go('HP'), true;
    // Not a place we know. Say so honestly rather than guessing a department.
    if (has(t, 'nav')) {
      v.say([F.line('say.n1.unknown')]);
      return true;
    }
    return false;
  });

  const groups = [
    ['n1.depts', PLACES.filter((p) => p.kind === 'dept')],
    ['n1.counters', PLACES.filter((p) => p.kind === 'counter')],
    ['n1.facilities', PLACES.filter((p) => p.kind === 'facility')],
  ] as const;

  const recent = F.s.recent.map((id) => place(id));

  return (
    <Screen header={<Header2 title={F.t('n1.title')} />} dock={<Dock label={F.t('h0.qa.help')} onClick={() => F.go('HP')} arrow={false} />}>
      <h1 className="title">{F.t('n1.title')}</h1>
      <p className="body">{F.t('n1.body')}</p>

      {recent.length > 0 && (
        <>
          <div className="section-label">{F.t('n1.recent')}</div>
          {recent.map((p) => (
            <button key={`recent-${p.id}`} className="option" onClick={() => pick(p.id)}>
              <span className="icon-chip green"><Icon name="replay" size={22} /></span>
              <span className="row-text">
                <span className="row-title">{F.t(p.name)}</span>
                <span className="row-sub">{placeWhere(p, F.t)}</span>
              </span>
              <Icon name="arrow" size={20} />
            </button>
          ))}
        </>
      )}

      <div className="section-label">{F.t('n1.doctors')}</div>
      {DOCTORS.map((d) => (
        <button key={d.id} className="option" onClick={() => pick(d.dept)}>
          <span className="icon-chip blue"><Icon name="person" size={22} /></span>
          <span className="row-text">
            <span className="row-title">{F.t(d.name)}</span>
            <span className="row-sub">{F.t(place(d.dept).name)} · {F.t('nav.room', { n: d.room })}</span>
          </span>
          <Icon name="arrow" size={20} />
        </button>
      ))}

      {groups.map(([label, list]) => (
        <div key={label}>
          <div className="section-label">{F.t(label)}</div>
          {list.map((p) => (
            <button key={p.id} className="option" onClick={() => pick(p.id)}>
              <span className="icon-chip blue"><Icon name={p.icon} size={22} /></span>
              <span className="row-text">
                <span className="row-title">{F.t(p.name)}</span>
                <span className="row-sub">{placeWhere(p, F.t)} · {F.t('nav.metres', { m: p.metres })}</span>
              </span>
              <Icon name="arrow" size={20} />
            </button>
          ))}
        </div>
      ))}
    </Screen>
  );
}

/* ------------------------------------------------------------------ *
 * N2 — Destination details, and the confirm-back before we move
 * ------------------------------------------------------------------ */

export function N2() {
  const F = useFlow();
  const p = place(F.s.destId || 'reg');
  const steps = routeFor(p.id);
  const mins = Math.max(1, Math.round(p.metres / 45));

  const go = () => F.go('N3');

  useScreenVoice(
    [F.line('say.n2', { place: F.t(p.name), where: placeWhere(p, F.t), m: p.metres })],
    (t) => {
      if (has(t, 'yes') || has(t, 'next') || has(t, 'nav')) return go(), true;
      if (has(t, 'no') || has(t, 'back')) return F.go('N1', { replace: true }), true;
      return false;
    },
  );

  const facts = [
    ['n2.dist', F.t('nav.metres', { m: p.metres })],
    ['n2.walk', F.t('n2.mins', { n: mins })],
    ['n2.floors', p.floor === 0 ? 'G' : `G → ${p.floor}`],
    ['n2.access', F.t('n2.accessVal')],
  ] as const;

  return (
    <Screen
      className="mapped"
      header={<Header2 title={F.t(p.name)} />}
      dock={<Dock label={F.t('n2.start')} onClick={go} below={<button className="btn link" onClick={() => F.go('N1', { replace: true })}>{F.t('n2.other')}</button>} />}
    >
      <FloorPlan here dest={F.t(p.name)} room={p.room} />

      <div className="sheet">
        <span className="sheet-label">{F.t('n2.routeLabel')}</span>
        <h1 className="sheet-title">{F.t('n2.to', { place: `${p.room ? F.t('nav.room', { n: p.room }) + ' · ' : ''}${F.t(p.name)}` })}</h1>
        <p className="sheet-sub">{F.t('n2.via')} · {steps.length} {F.t('n4.stepOf', { n: steps.length, m: steps.length }).split(' ')[0].toLowerCase()}</p>
        <div className="fact-grid">
          {facts.map(([k, val]) => (
            <div key={k} className="fact">
              <span className="fact-key">{F.t(k)}</span>
              <span className="fact-val">{val}</span>
            </div>
          ))}
        </div>
      </div>
    </Screen>
  );
}

/**
 * The little floor plan from the design. It is decoration for a sighted
 * companion — everything it shows is also spoken — so it is hidden from
 * assistive technology rather than described badly.
 */
function FloorPlan({ here = false, dest, room, walking = false }: { here?: boolean; dest?: string; room?: number; walking?: boolean }) {
  const F = useFlow();
  return (
    <div className="plan" aria-hidden="true">
      <div className="plan-grid">
        <span className="plan-room" />
        <span className="plan-room" />
        <span className={`plan-room ${dest ? 'dest' : ''}`}>
          {dest && (
            <>
              <b>{room ? F.t('nav.room', { n: room }) : dest}</b>
              <i>{dest}</i>
            </>
          )}
        </span>
        <span className="plan-room" />
        <span className="plan-room wide" />
        <span className="plan-room" />
      </div>
      <span className={`plan-line ${walking ? 'walking' : ''}`} />
      {here && <span className="plan-here">{F.t('n2.youAreHere')}</span>}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * N3 — Where are you standing?
 *
 * The honest branch. Indoor positioning needs a beacon or a QR code at the
 * entrance; if location was refused during onboarding we cannot place the
 * patient at all, and we say exactly that instead of pretending.
 * ------------------------------------------------------------------ */

export function N3() {
  const F = useFlow();
  const v = useVoice();
  const located = F.s.location !== 'denied';
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => {
      if (located) {
        v.say([F.line('say.n3.ok')], { listen: false }).then(() => F.go('N4', { replace: true }));
      } else {
        setFailed(true);
      }
    }, 1600);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useScreenVoice(failed ? null : [F.line('say.n3')], (t) => {
    if (!failed) return false;
    if (has(t, 'help')) return F.go('HP'), true;
    if (has(t, 'yes') || has(t, 'next') || has(t, 'nav')) return F.go('N4', { replace: true }), true;
    return false;
  });

  if (failed) {
    return (
      <Screen
        header={<Header2 title={F.t('n3.failTitle')} />}
        dock={
          <Dock
            label={F.t('n3.fromEntry')}
            onClick={() => F.go('N4', { replace: true })}
            below={<button className="btn link" onClick={() => F.go('HP')}>{F.t('n3.callStaff')}</button>}
          />
        }
      >
        <div className="hero-icon amber"><Icon name="info" size={30} /></div>
        <h1 className="title">{F.t('n3.failTitle')}</h1>
        <p className="body">{F.t('n3.failBody')}</p>
      </Screen>
    );
  }

  return (
    <Screen header={<Header2 title={F.t('n3.title')} />}>
      <div className="hero-icon blue"><Icon name="pin" size={30} /></div>
      <h1 className="title">{F.t('n3.title')}</h1>
      <p className="body center">{F.t('n3.body')}</p>
      <div className="progress indeterminate" role="progressbar" aria-label={F.t('n3.title')}><span /></div>
    </Screen>
  );
}

/* ------------------------------------------------------------------ *
 * N4 — Walking, one step at a time
 * ------------------------------------------------------------------ */

export function N4() {
  const F = useFlow();
  const v = useVoice();
  const p = place(F.s.destId || 'reg');
  const steps = routeFor(p.id);
  const i = Math.min(F.s.navStep, steps.length - 1);
  const step = steps[i];
  const spoken = (n: number) => F.line(steps[n].key, steps[n].vars);
  const around = useRef(0);
  const left = Math.max(5, Math.round(p.metres * (1 - i / steps.length)));
  const mins = Math.max(1, Math.round(left / 45));
  const eta = new Date(Date.now() + mins * 60000).toTimeString().slice(0, 5);

  // A short buzz with each new instruction, the way the design asks for.
  useEffect(() => {
    if (F.s.vibrate && 'vibrate' in navigator) navigator.vibrate?.(40);
  }, [i, F.s.vibrate]);

  const next = () => {
    if (i + 1 >= steps.length) return F.go('N5', { replace: true });
    F.set({ navStep: i + 1, navLost: false });
    v.say([spoken(i + 1)]);
  };

  const restart = () => {
    F.set({ navStep: 0, navLost: true });
    v.say([F.line('say.n4.lost'), spoken(0)]);
  };

  const whereAmI = () => {
    const floor = p.floor === 0 ? F.t('nav.ground') : F.t('nav.floor', { n: p.floor });
    v.say([F.line('say.n4.where', { floor, m: left, place: F.t(p.name) })]);
  };

  useScreenVoice([F.line('say.n4.intro', { place: F.t(p.name) }), spoken(i)], (t) => {
    if (has(t, 'lost')) return restart(), true;
    if (has(t, 'whereAmI')) return whereAmI(), true;
    if (has(t, 'around')) return v.say([F.line(AROUND[around.current++ % AROUND.length])]), true;
    if (has(t, 'stop')) {
      v.say([F.line('say.n4.stopped')], { listen: false }).then(() => F.go('H0'));
      return true;
    }
    if (has(t, 'arrived')) return F.go('N5', { replace: true }), true;
    if (has(t, 'next') || has(t, 'yes')) return next(), true;
    return false;
  });

  const rest = steps.slice(i + 1, i + 3);

  return (
    <Screen
      className="mapped"
      header={
        <div className="header walk-top">
          <button className="round-icon sm" onClick={() => { v.say([F.line('say.n4.stopped')], { listen: false }).then(() => F.go('H0')); }} aria-label={F.t('n4.stop')}>
            <Icon name="del" size={20} />
          </button>
          <span className="step-pill">{F.t('n4.stepOf', { n: i + 1, m: steps.length })}</span>
          <button className="round-icon sm" onClick={v.replay} aria-label={F.t('repeat')}>
            <Icon name="speaker" size={20} />
          </button>
        </div>
      }
      dock={<Dock label={i + 1 >= steps.length ? F.t('n5.title') : F.t('n4.nextInstr')} onClick={next} arrow={false} />}
    >
      <FloorPlan walking dest={F.t(p.name)} room={p.room} />

      <div className="sheet">
        <span className="turn-chip"><Icon name="arrow" size={24} /></span>
        <h1 className="sheet-title">{F.t(step.key, step.vars)}</h1>
        <p className="sheet-sub">{F.t('n4.sim')}</p>

        <div className="stat-row">
          <div><b>{F.t('nav.metres', { m: left })}</b><span>{F.t('n4.left')}</span></div>
          <div><b>{F.t('n2.mins', { n: mins })}</b><span>{F.t('n4.toGo')}</span></div>
          <div><b>{eta}</b><span>{F.t('n4.arrive')}</span></div>
        </div>

        {rest.length > 0 && (
          <>
            <span className="sheet-label">{F.t('n4.then')}</span>
            <ul className="then-list">
              {rest.map((r2, n) => (
                <li key={`${r2.key}-${n}`}><Icon name="pin" size={18} /> {F.t(r2.key, r2.vars)}</li>
              ))}
            </ul>
          </>
        )}

        <div className="nav-asks">
          <button className="chip-btn" onClick={whereAmI}>{F.t('n4.whereAmI')}</button>
          <button className="chip-btn" onClick={() => v.say([F.line(AROUND[around.current++ % AROUND.length])])}>{F.t('n4.around')}</button>
          <button className="chip-btn" onClick={restart}>{F.t('n4.lost')}</button>
        </div>
      </div>
    </Screen>
  );
}

/* ------------------------------------------------------------------ *
 * N5 — Arrival, and the next thing
 * ------------------------------------------------------------------ */

export function N5() {
  const F = useFlow();
  const p = place(F.s.destId || 'reg');

  // Remember it, so N1 can offer "where you went before" next time.
  useEffect(() => {
    F.set({ recent: [p.id, ...F.s.recent.filter((id) => id !== p.id)].slice(0, 3) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useScreenVoice([F.line('say.n5', { place: F.t(p.name) })], (t) => {
    if (has(t, 'token')) return F.go('V2'), true;
    if (has(t, 'visit')) return F.go('V1'), true;
    if (has(t, 'yes') || has(t, 'next')) return F.go('V2'), true;
    if (has(t, 'no')) return F.go('H0'), true;
    return false;
  });

  return (
    <Screen
      header={<Header2 title={F.t('n5.title')} />}
      dock={
        <Dock
          label={F.t('v2.title')}
          onClick={() => F.go('V2')}
          below={<button className="btn link" onClick={() => F.go('H0')}>{F.t('home')}</button>}
        />
      }
    >
      <span className="hero-icon green"><Icon name="check" size={32} stroke={2} /></span>
      <h1 className="title">{F.t('n5.title')}</h1>
      <p className="body">{F.t('n5.body', { place: F.t(p.name) })}</p>
      <p className="body">{F.t('n5.next')}</p>
    </Screen>
  );
}
