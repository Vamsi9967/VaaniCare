// The prescription reader: P1 → P2 → P3 → P4, reached from home (see home.tsx).
//
// The confirm-back rule is kept here the same way the onboarding screens keep
// it: nothing happens on a spoken command until VaaniCare has repeated it back
// and heard "yes" (P1). Nothing medical is ever invented — see prescription.ts.

import { useEffect, useRef, useState } from 'react';
import { useFlow } from './flow';
import {
  announce,
  answer,
  parsePrescription,
  samplePrescription,
  type Prescription,
} from './prescription';
import { Dock, Header, Icon, Screen } from './ui';
import { grabFrame, MIN_CONFIDENCE, readImage, startCamera, stopCamera } from './ocr';
import { has } from './voice/parse';
import { useScreenVoice, useVoice, type Line } from './voice/VoiceProvider';

/** The captured frame, handed from P2 to P3. Not in Session: it is a canvas, not data. */
let captured: HTMLCanvasElement | null = null;
export const setCaptured = (c: HTMLCanvasElement | null) => { captured = c; };
export const takeCaptured = () => { const c = captured; captured = null; return c; };

/* ------------------------------------------------------------------ *
 * P1 — Confirm back before doing anything
 * ------------------------------------------------------------------ */

export function P1() {
  const F = useFlow();
  const v = useVoice();

  const no = () => v.say([F.line('say.p1.no')], { listen: false }).then((d) => d && F.go('H0', { replace: true }));

  useScreenVoice([F.line('say.p1')], (t) => {
    if (has(t, 'yes') || has(t, 'next') || has(t, 'prescription')) return F.go('P2'), true;
    if (has(t, 'no')) return no(), true;
    return false;
  });

  return (
    <Screen
      header={<Header />}
      dock={
        <Dock
          label={F.t('p1.yes')}
          onClick={() => F.go('P2')}
          below={<button className="btn link" onClick={no}>{F.t('p1.no')}</button>}
        />
      }
    >
      <div className="hero-icon blue"><Icon name="doc" size={30} /></div>
      <h1 className="title">{F.t('p1.title')}</h1>
      <p className="body">{F.t('p1.body')}</p>
    </Screen>
  );
}

/* ------------------------------------------------------------------ *
 * P2 — Point the camera
 * ------------------------------------------------------------------ */

export function P2() {
  const F = useFlow();
  const video = useRef<HTMLVideoElement | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let dead = false;
    startCamera()
      .then((s) => {
        if (dead) return stopCamera(s);
        stream.current = s;
        if (video.current) {
          video.current.srcObject = s;
          video.current.play().catch(() => {});
        }
        setReady(true);
      })
      .catch(() => !dead && setFailed(true));
    return () => {
      dead = true;
      stopCamera(stream.current);
      stream.current = null;
    };
  }, []);

  const useSample = () => {
    setCaptured(null);
    F.go('P3');
  };

  const capture = () => {
    if (!video.current || !ready) return useSample();
    setCaptured(grabFrame(video.current));
    F.go('P3');
  };

  useScreenVoice([F.line('say.p2')], (t) => {
    if (has(t, 'sample')) return useSample(), true;
    if (has(t, 'photo') || has(t, 'scan') || has(t, 'yes') || has(t, 'next')) return capture(), true;
    return false;
  });

  return (
    <Screen
      header={<Header />}
      dock={
        <Dock
          label={failed ? F.t('p2.sample') : F.t('p2.capture')}
          onClick={failed ? useSample : capture}
          arrow={false}
          below={failed ? undefined : <button className="btn link" onClick={useSample}>{F.t('p2.sample')}</button>}
        />
      }
    >
      <h1 className="title sm">{F.t('p2.title')}</h1>
      <div className="camera-frame">
        {!failed ? (
          <video ref={video} playsInline muted autoPlay className="camera-video" aria-label={F.t('p2.title')} />
        ) : (
          <div className="camera-off"><Icon name="eye" size={30} /><p>{F.t('p2.noCamera')}</p></div>
        )}
        <span className="camera-guide" aria-hidden="true" />
      </div>
      {!failed && <p className="body center">{F.t('p2.hint')}</p>}
    </Screen>
  );
}

/* ------------------------------------------------------------------ *
 * P3 — Reading it (OCR), with an honest failure state
 * ------------------------------------------------------------------ */

export function P3() {
  const F = useFlow();
  const v = useVoice();
  const [pct, setPct] = useState(0);
  const [problem, setProblem] = useState<'none' | 'low' | 'empty'>('none');
  const started = useRef(false);

  const finish = (rx: Prescription) => {
    F.set({ rx });
    F.go('P4', { replace: true });
  };

  const useSample = () => finish(samplePrescription());

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const image = takeCaptured();
    // No photo (camera unavailable, or the user asked for the sample).
    if (!image) {
      const id = setTimeout(useSample, 900);
      return () => clearTimeout(id);
    }

    let dead = false;
    readImage(image, (p) => !dead && setPct(Math.round(p * 100)))
      .then(({ text, confidence }) => {
        if (dead) return;
        const rx = parsePrescription(text, { confidence });
        if (!rx.medicines.length) {
          setProblem('empty');
          v.say([F.line('say.p4.none')], { listen: false });
          return;
        }
        if (confidence < MIN_CONFIDENCE) {
          setProblem('low');
          v.say([F.line('say.p4.low')], { listen: false });
          return;
        }
        finish(rx);
      })
      .catch(() => {
        if (dead) return;
        // Engine could not start at all — say so, offer the sample.
        setProblem('empty');
        v.say([F.line('say.p4.none')], { listen: false });
      });
    return () => { dead = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useScreenVoice(problem === 'none' ? [F.line('say.p3')] : null, (t) => {
    if (problem === 'none') return false;
    if (has(t, 'sample')) return useSample(), true;
    if (has(t, 'repeat') || has(t, 'scan') || has(t, 'photo') || has(t, 'yes')) return F.go('P2', { replace: true }), true;
    return false;
  });

  if (problem !== 'none') {
    return (
      <Screen
        header={<Header />}
        dock={
          <Dock
            label={F.t('p4.rescan')}
            onClick={() => F.go('P2', { replace: true })}
            below={<button className="btn link" onClick={useSample}>{F.t('p2.sample')}</button>}
          />
        }
      >
        <div className="hero-icon amber"><Icon name="info" size={30} /></div>
        <h1 className="title">{F.t(problem === 'low' ? 'say.p4.low' : 'say.p4.none')}</h1>
      </Screen>
    );
  }

  return (
    <Screen header={<Header back={false} />}>
      <div className="hero-icon blue"><Icon name="scan" size={30} /></div>
      <h1 className="title">{F.t('p3.title')}</h1>
      <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <span style={{ width: `${Math.max(6, pct)}%` }} />
      </div>
      <p className="body center">{F.t('p3.working')}</p>
    </Screen>
  );
}

/* ------------------------------------------------------------------ *
 * P4 — Read it out, then take follow-up questions
 * ------------------------------------------------------------------ */

export function P4() {
  const F = useFlow();
  const v = useVoice();
  const rx = F.s.rx;
  const [showText, setShowText] = useState(false);

  const say = (text: string): Line => ({ text, lang: v.lang });

  /** The whole prescription, read out: how many, then each medicine, then the invitation. */
  const fullRead = (): Line[] => {
    if (!rx || !rx.medicines.length) return [F.line('rx.q.none')];
    const lines: Line[] = [rx.medicines.length === 1 ? F.line('say.p4.one') : F.line('say.p4.intro', { n: rx.medicines.length })];
    rx.medicines.forEach((m, i) => lines.push(say(announce(m, i, F.t))));
    lines.push(F.line('say.p4.outro'));
    return lines;
  };

  useScreenVoice(fullRead(), (t) => {
    if (!rx) return false;
    if (has(t, 'next') && !has(t, 'prescription')) return F.go('H0'), true;
    if (has(t, 'scan') || has(t, 'photo')) return F.go('P2'), true;

    // A follow-up question. answer() returns null when it is not understood,
    // so we fall through to the global "I didn't catch that" rather than guess.
    const a = answer(t, rx, F.t);
    if (a) {
      v.say([say(a)]);
      return true;
    }
    return false;
  });

  if (!rx) {
    return (
      <Screen header={<Header />} dock={<Dock label={F.t('p4.rescan')} onClick={() => F.go('P2')} />}>
        <h1 className="title">{F.t('rx.q.none')}</h1>
      </Screen>
    );
  }

  return (
    <Screen
      header={<Header />}
      dock={
        <Dock
          label={F.t('p4.done')}
          onClick={() => F.go('H0')}
          above={<button className="btn secondary" onClick={() => v.say(fullRead())}>{F.t('p4.again')}</button>}
          below={<button className="btn link" onClick={() => F.go('P2')}>{F.t('p4.rescan')}</button>}
        />
      }
    >
      <div className="rx-head">
        <h1 className="title sm">{F.t('p4.title')}</h1>
        {rx.isSample && <span className="badge-sample">{F.t('p4.sample')}</span>}
      </div>
      {rx.isSample && <p className="fine">{F.t('p4.sampleNote')}</p>}

      <ol className="rx-list">
        {rx.medicines.map((m, i) => (
          <li key={`${m.label}-${i}`} className="rx-card">
            <span className="rx-n">{i + 1}</span>
            <div>
              <b className="rx-name">{m.label}</b>
              <p className="rx-plain">{announce(m, i, F.t).replace(F.t('rx.item', { n: i + 1, name: m.label }), '').trim()}</p>
            </div>
          </li>
        ))}
      </ol>

      <button className="btn link" onClick={() => setShowText((s) => !s)} aria-expanded={showText}>
        {F.t('p4.whatIRead')}
      </button>
      {showText && (
        <pre className="rx-raw" aria-label={F.t('p4.whatIRead')}>
          {rx.text.trim()}
          {rx.confidence != null && `\n\n— confidence ${Math.round(rx.confidence)}%`}
        </pre>
      )}
    </Screen>
  );
}
