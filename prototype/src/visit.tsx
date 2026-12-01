// 3.1 and 3.2 — the visit journey, and the token the whole wait depends on.
//
// A sighted patient reads the queue display on the wall. This is that display,
// spoken: where you are in the visit, which number is being called, how many
// people are in front of you, and how long that is likely to be.

import { useFlow } from './flow';
import { Header2, TabBar, useGoTo } from './home';
import { STAGES, TOKEN, dayName, doctor, place, placeWhere, stageState } from './hospital';
import { Dock, Icon, Screen } from './ui';
import { has } from './voice/parse';
import { useScreenVoice, useVoice } from './voice/VoiceProvider';

/* ------------------------------------------------------------------ *
 * V1 — The visit journey: five counters, in order
 * ------------------------------------------------------------------ */

export function V1() {
  const F = useFlow();
  const goTo = useGoTo();
  const cur = F.s.visitStage;
  const now = STAGES[cur];
  const next = STAGES[cur + 1];

  useScreenVoice(
    [
      F.line('say.v1', {
        done: cur,
        now: F.t(now.name),
        where: placeWhere(place(now.placeId), F.t),
        next: next ? F.t(next.name) : F.t('n5.title'),
      }),
    ],
    (t) => {
      if (has(t, 'token')) return F.go('V2'), true;
      if (has(t, 'nav') || has(t, 'yes')) return goTo(now.placeId), true;
      if (has(t, 'pay')) return F.go('Y1'), true;
      return false;
    },
  );

  // Times already behind us, so the finished steps read like a record.
  const doneAt = ['10:08 AM', '10:15 AM', '', '', ''];

  return (
    <Screen className="visit" header={<Header2 title={F.t('v1.today')} />} dock={<TabBar />}>
      <h1 className="title">{F.t('v1.today')}</h1>
      <p className="body sub">{F.t('v1.where', { day: dayName(todayIso(), F.t) })}</p>

      <div className="token-strip">
        <span className="token-left">
          <span className="token-cap">{F.t('v1.yourToken')}</span>
          <b className="token-num">{TOKEN.mine}</b>
        </span>
        <span className="token-right">
          <b>{F.t('v2.ahead', { n: TOKEN.ahead })}</b>
          <span className="row-sub">{F.t('v1.aheadNote', { n: TOKEN.minutes })}</span>
        </span>
      </div>

      <div className="section-label">{F.t('v1.steps')}</div>
      <ol className="track">
        {STAGES.map((st, i) => {
          const state = stageState(i, cur);
          const p = place(st.placeId);
          return (
            <li key={st.id} className={`track-row ${state}`}>
              <span className="track-mark" aria-hidden="true">
                {state === 'done' ? <Icon name="check" size={14} stroke={2.4} /> : state === 'now' ? <span className="dot" /> : null}
              </span>
              {state === 'now' ? (
                <div className="track-now">
                  <span className="row-title">{F.t(st.name)}</span>
                  <span className="row-sub">{F.t(doctor('rao').name)} · {placeWhere(p, F.t)}</span>
                  <span className="track-state now">{F.t('v1.nowAhead', { n: TOKEN.ahead })}</span>
                  <button className="btn primary" onClick={() => goTo(st.placeId)}>
                    <Icon name="route" size={20} />
                    <span>{F.t('h0.directions', { n: p.room ?? p.counter ?? 0 })}</span>
                  </button>
                </div>
              ) : (
                <div className="track-text">
                  <span className="row-title">{F.t(st.name)}</span>
                  <span className="row-sub">{placeWhere(p, F.t)}</span>
                  <span className={`track-state ${state}`}>
                    {state === 'done' ? F.t('v1.doneAt', { t: doneAt[i] }) : F.t(state === 'next' ? 'v1.next' : 'v1.later')}
                  </span>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </Screen>
  );
}

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/* ------------------------------------------------------------------ *
 * V2 — Token monitoring
 * ------------------------------------------------------------------ */

export function V2() {
  const F = useFlow();
  const v = useVoice();
  const goTo = useGoTo();

  const arm = () => {
    F.set({ tokenAlert: true });
    if (F.s.vibrate && 'vibrate' in navigator) navigator.vibrate?.(40);
    v.say([F.line('say.v2.alertOn')]);
  };

  useScreenVoice(
    [F.line('say.v2', { mine: TOKEN.mineSpoken, serving: TOKEN.nowServingSpoken, n: TOKEN.ahead, mins: TOKEN.minutes })],
    (t) => {
      if (has(t, 'nav')) return goTo(TOKEN.placeId), true;
      if (has(t, 'yes')) return arm(), true;
      if (has(t, 'no')) return F.go('H0'), true;
      if (has(t, 'visit')) return F.go('V1'), true;
      return false;
    },
  );

  return (
    <Screen
      header={<Header2 title={F.t('v2.title')} />}
      dock={
        <Dock
          label={F.s.tokenAlert ? F.t('v2.go') : F.t('v2.alert')}
          onClick={() => (F.s.tokenAlert ? goTo(TOKEN.placeId) : arm())}
          arrow={false}
          below={<button className="btn link" onClick={() => goTo(TOKEN.placeId)}>{F.t('v2.go')}</button>}
        />
      }
    >
      <h1 className="title">{F.t('v2.title')}</h1>

      <div className="token-card">
        <span className="row-sub">{F.t('v2.mine')}</span>
        <span className="token-big">{TOKEN.mine}</span>
        <span className="row-sub">{F.t('v2.serving')}: <b>{TOKEN.nowServing}</b></span>
      </div>

      <div className="card">
        {([
          ['person', F.t('v2.ahead', { n: TOKEN.ahead })],
          ['calendar', F.t('v2.wait', { n: TOKEN.minutes })],
          ['pin', placeWhere(place(TOKEN.placeId), F.t)],
        ] as const).map(([icon, text]) => (
          <div key={text} className="record-row">
            <span className="record-key"><Icon name={icon} size={20} /> {text}</span>
          </div>
        ))}
      </div>

      {F.s.tokenAlert && (
        <p className="info-box"><Icon name="checkCircle" size={20} /> {F.t('v2.alertOn')}</p>
      )}
    </Screen>
  );
}
