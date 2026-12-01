import { useEffect, useRef, useState, type ReactNode } from 'react';
import { showsHelp, useFlow } from './flow';
import { useVoice } from './voice/VoiceProvider';

/* Icons: same soft line style as the Figma menu icons (1.5 stroke, round caps and joins). */
const P: Record<string, ReactNode> = {
  mic: (<><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" /></>),
  replay: (<><path d="M4.6 12a7.4 7.4 0 1 0 2.2-5.3" /><path d="M4.5 3.8v3.7h3.7" /></>),
  arrow: <path d="M5 12h14M13.5 6.5 19 12l-5.5 5.5" />,
  back: <path d="M14.5 5.5 8 12l6.5 6.5" />,
  check: <path d="M5.5 12.5 10 17l8.5-9.5" />,
  globe: (<><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.3 2.4 3.5 5.2 3.5 8.5s-1.2 6.1-3.5 8.5c-2.3-2.4-3.5-5.2-3.5-8.5s1.2-6.1 3.5-8.5Z" /></>),
  doc: (<><path d="M7 3.5h6.5l4 4v13H7Z" /><path d="M13.5 3.5v4h4M10 12.5h5M10 16h5" /></>),
  person: (<><circle cx="12" cy="8" r="3.8" /><path d="M4.8 20c1.1-3.5 3.8-5.4 7.2-5.4s6.1 1.9 7.2 5.4" /></>),
  speaker: (<><path d="M4 9.5h3.3L12 5.6v12.8l-4.7-3.9H4Z" /><path d="M15.5 9.2a4 4 0 0 1 0 5.6M18.2 6.6a7.6 7.6 0 0 1 0 10.8" /></>),
  pause: <path d="M9.5 7v10M14.5 7v10" />,
  eye: (<><path d="M2.8 12s3.4-6.3 9.2-6.3 9.2 6.3 9.2 6.3-3.4 6.3-9.2 6.3S2.8 12 2.8 12Z" /><circle cx="12" cy="12" r="2.8" /></>),
  target: (<><circle cx="12" cy="12" r="6.5" /><circle cx="12" cy="12" r="2.2" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" /></>),
  calendar: (<><rect x="4" y="5.5" width="16" height="15" rx="3" /><path d="M8.5 3.5v4M15.5 3.5v4M4 10.5h16" /></>),
  route: (<><circle cx="6" cy="18" r="2" /><circle cx="18" cy="6" r="2" /><path d="M8 18h7.5a3.5 3.5 0 0 0 0-7h-7a3.5 3.5 0 0 1 0-7H16" /></>),
  meds: <path d="M9.2 3.8h5.6v5.4h5.4v5.6h-5.4v5.4H9.2v-5.4H3.8V9.2h5.4Z" />,
  heart: <path d="M12 20s-7.3-4.4-7.3-9.4A4.3 4.3 0 0 1 12 8a4.3 4.3 0 0 1 7.3 2.6c0 5-7.3 9.4-7.3 9.4Z" />,
  search: (<><circle cx="11" cy="11" r="6.5" /><path d="M15.8 15.8 20.5 20.5" /></>),
  filter: <path d="M4 7h16M7 12h10M10 17h4" />,
  flask: (<><path d="M10 3.5v5.2L5.6 17a2.4 2.4 0 0 0 2.1 3.5h8.6a2.4 2.4 0 0 0 2.1-3.5L14 8.7V3.5" /><path d="M8.6 3.5h6.8M7.4 14.5h9.2" /></>),
  clock: (<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.2V12l3.2 2" /></>),
  home: (<><path d="M4 10.4 12 4l8 6.4V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19Z" /><path d="M9.6 20.5v-5.4h4.8v5.4" /></>),
  help: (<><circle cx="12" cy="12" r="8.5" /><path d="M9.6 9.4a2.5 2.5 0 0 1 4.9.7c0 1.7-2.5 2-2.5 3.6" /><path d="M12 17.2h.01" /></>),
  bell: (<><path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15Z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></>),
  info: (<><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5.2M12 7.9v.1" /></>),
  scan: (<><path d="M4 8V6.5A2.5 2.5 0 0 1 6.5 4H8M16 4h1.5A2.5 2.5 0 0 1 20 6.5V8M20 16v1.5a2.5 2.5 0 0 1-2.5 2.5H16M8 20H6.5A2.5 2.5 0 0 1 4 17.5V16" /><path d="M7.5 12h9" /></>),
  checkCircle: (<><circle cx="12" cy="12" r="8.5" /><path d="m8.3 12.3 2.5 2.5 5-5.4" /></>),
  shield: (<><path d="M12 3.3 19 6v5.6c0 4.4-3 7.7-7 9.1-4-1.4-7-4.7-7-9.1V6Z" /><path d="m9 12 2.2 2.2L15.3 10" /></>),
  pin: (<><path d="M12 20.8s-6.3-5.8-6.3-10.6a6.3 6.3 0 0 1 12.6 0c0 4.8-6.3 10.6-6.3 10.6Z" /><circle cx="12" cy="10.2" r="2.3" /></>),
  minus: <path d="M6 12h12" />,
  plus: <path d="M6 12h12M12 6v12" />,
  del: (<><path d="M8.5 6h11v12h-11L3.5 12Z" /><path d="m11.5 9.5 5 5M16.5 9.5l-5 5" /></>),
  lock: (<><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></>),
};

export function Icon({ name, size = 24, stroke = 1.5, className }: { name: keyof typeof P | string; size?: number; stroke?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {P[name]}
    </svg>
  );
}

export function Logo({ size = 56 }: { size?: number }) {
  const rays = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4;
    const x1 = 24 + Math.cos(a) * 15, y1 = 24 + Math.sin(a) * 15;
    const x2 = 24 + Math.cos(a) * 21, y2 = 24 + Math.sin(a) * 21;
    return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />;
  });
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="logo">
      <circle cx="24" cy="24" r="9.5" fill="currentColor" />
      <g stroke="currentColor" strokeWidth="3" strokeLinecap="round">{rays}</g>
    </svg>
  );
}

/* Status bar, shown only inside the desktop phone frame. */
export function StatusBar({ onTripleTap }: { onTripleTap?: () => void }) {
  const [taps, setTaps] = useState(0);
  useEffect(() => {
    if (!taps) return;
    if (taps >= 3) {
      onTripleTap?.();
      setTaps(0);
    }
    const id = setTimeout(() => setTaps(0), 600);
    return () => clearTimeout(id);
  }, [taps, onTripleTap]);
  return (
    <div className="statusbar" aria-hidden="true">
      <span className="time" onClick={() => setTaps((n) => n + 1)}>9:41</span>
      <span className="status-icons">
        <svg width="18" height="12" viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg>
        <svg width="16" height="12" viewBox="0 0 16 12"><path d="M8 11.5 5.6 9a3.4 3.4 0 0 1 4.8 0Z" /><path d="M3.4 6.9a6.5 6.5 0 0 1 9.2 0l-1.2 1.2a4.8 4.8 0 0 0-6.8 0Z" /><path d="M1.2 4.7a9.6 9.6 0 0 1 13.6 0l-1.2 1.2a7.9 7.9 0 0 0-11.2 0Z" /></svg>
        <svg width="26" height="12" viewBox="0 0 26 12"><rect x=".5" y=".5" width="22" height="11" rx="3.2" fill="none" stroke="currentColor" opacity=".4" /><rect x="2" y="2" width="19" height="8" rx="2" /><rect x="23.5" y="4" width="1.8" height="4" rx=".9" opacity=".4" /></svg>
      </span>
    </div>
  );
}

/* "Reading aloud" pill from the Figma voice screens. Visible while VaaniCare speaks. */
export function SpeakingPill({ label }: { label?: string }) {
  const v = useVoice();
  const F = useFlow();
  return (
    <div className="speak-pill" role="status" aria-live="polite">
      <Icon name="speaker" size={20} />
      <span className="dots" aria-hidden="true"><i /><i /><i /></span>
      <span className="speak-label">{label ?? F.t('readingAloud')}</span>
      <button className="pill-pause" onClick={v.stop} aria-label={F.t('pause')}>
        <Icon name="pause" size={16} stroke={2.2} />
      </button>
    </div>
  );
}

/* Top row: back button on the left; step text or the speaking pill on the right. */
/**
 * The Help button the design puts on every screen. It is deliberately the same
 * shape and place everywhere, so someone with a little sight can find it
 * without reading, and it is always the third thing a screen reader reaches.
 */
export function HelpButton() {
  const F = useFlow();
  if (!showsHelp(F.screen)) return <span />;
  return (
    <button className="icon-btn help-btn" onClick={() => F.go('HP')} aria-label={F.t('h0.help')} title={F.t('h0.help')}>
      <Icon name="help" />
    </button>
  );
}

export function Header({ back = true, step, pillLabel }: { back?: boolean; step?: [number, number]; pillLabel?: string }) {
  const F = useFlow();
  const v = useVoice();
  const showBack = back && F.canGoBack;
  return (
    <div className="header">
      {showBack ? (
        <button className="icon-btn" onClick={F.back} aria-label={F.t('back')}>
          <Icon name="back" />
        </button>
      ) : step && !v.speaking ? (
        <span className="step left">{F.t('step', { n: step[0], m: step[1] })}</span>
      ) : (
        <span />
      )}
      {v.speaking ? <SpeakingPill label={pillLabel} /> : step && showBack ? <span className="step">{F.t('step', { n: step[0], m: step[1] })}</span> : <span />}
      <HelpButton />
    </div>
  );
}

/* The mic + repeat pill that sits next to every primary button. */
export function MicReplay() {
  const v = useVoice();
  const F = useFlow();
  const mic = v.micEnabled && v.canListen;
  return (
    <div className={`micpill ${mic ? '' : 'solo'}`}>
      {mic && (
        <>
          <button
            className={`micpill-btn ${v.listening ? 'is-listening' : ''}`}
            aria-label={F.t('holdToTalk')}
            title={F.t('holdToTalk')}
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              v.micDown();
            }}
            onPointerUp={() => v.micUp()}
            onPointerCancel={() => v.micUp()}
            onContextMenu={(e) => e.preventDefault()}
            onKeyDown={(e) => {
              if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                e.preventDefault();
                v.micDown();
              }
            }}
            onKeyUp={(e) => {
              if (e.key === ' ' || e.key === 'Enter') v.micUp();
            }}
          >
            <Icon name="mic" />
          </button>
          <span className="micpill-div" />
        </>
      )}
      <button className="micpill-btn" onClick={v.replay} aria-label={F.t('repeat')} title={F.t('repeat')}>
        <Icon name="replay" />
      </button>
    </div>
  );
}

/**
 * The large mic on Home, straight out of the design. For a patient who cannot
 * see the list below it, this button IS the app: hold it, say what you want.
 * Same press-and-hold behaviour as the small mic in the dock, so there is only
 * one thing to learn.
 */
export function BigMic({ compact = false }: { compact?: boolean }) {
  const v = useVoice();
  const F = useFlow();
  if (!v.micEnabled || !v.canListen) return null;
  return (
    <button
      className={`big-mic ${compact ? 'compact' : ''} ${v.listening ? 'is-listening' : ''}`}
      aria-label={F.t('holdToTalk')}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        v.micDown();
      }}
      onPointerUp={() => v.micUp()}
      onPointerCancel={() => v.micUp()}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          v.micDown();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') v.micUp();
      }}
    >
      <span className="big-mic-ring"><Icon name="mic" size={compact ? 26 : 34} /></span>
      {!compact && <span className="big-mic-label">{v.listening ? F.t('listening') : F.t('h0.tapMic')}</span>}
    </button>
  );
}

export function Dock({ label, onClick, disabled, arrow = true, above, below }: { label: string; onClick: () => void; disabled?: boolean; arrow?: boolean; above?: ReactNode; below?: ReactNode }) {
  const v = useVoice();
  const click = useRef(onClick);
  click.current = onClick;
  // Saying the button's label presses it, in any language.
  useEffect(() => {
    v.setPrimary({ label, disabled, run: () => click.current() });
    return () => v.setPrimary(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [label, disabled]);
  return (
    <div className="dock">
      {above}
      <div className="dock-row">
        <button className="btn primary" onClick={onClick} disabled={disabled}>
          <span>{label}</span>
          {arrow && <Icon name="arrow" size={22} />}
        </button>
        <MicReplay />
      </div>
      {below}
    </div>
  );
}

export function Screen({ header, children, dock, className = '' }: { header?: ReactNode; children: ReactNode; dock?: ReactNode; className?: string }) {
  return (
    <div className={`screen ${className}`}>
      {header}
      <div className="content">{children}</div>
      {dock}
    </div>
  );
}

export function Toggle({ on, onChange, label, locked }: { on: boolean; onChange?: (v: boolean) => void; label: string; locked?: boolean }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} disabled={locked} className={`toggle ${on ? 'on' : ''}`} onClick={() => onChange?.(!on)}>
      <span className="knob">{on && <Icon name="check" size={14} stroke={2} />}</span>
    </button>
  );
}

export function Radio({ on }: { on: boolean }) {
  return <span className={`radio ${on ? 'on' : ''}`} aria-hidden="true" />;
}

/* iOS-style system permission alert, as drawn in the Figma screens. */
export function SystemAlert({ title, body, actions }: { title: string; body: string; actions: { label: string; onClick: () => void; bold?: boolean }[] }) {
  return (
    <div className="alert-scrim">
      <div className="alert" role="alertdialog" aria-labelledby="alert-title">
        <div className="alert-text">
          <div id="alert-title" className="alert-title">{title}</div>
          <div className="alert-body">{body}</div>
        </div>
        <div className={`alert-actions ${actions.length > 2 ? 'stack' : ''}`}>
          {actions.map((a) => (
            <button key={a.label} className={a.bold ? 'bold' : ''} onClick={a.onClick}>
              {a.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* Listening banner and "I heard" chip, drawn over every screen. */
export function VoiceOverlay() {
  const v = useVoice();
  const F = useFlow();
  const [showHeard, setShowHeard] = useState(false);
  useEffect(() => {
    if (!v.heard) return;
    setShowHeard(true);
    const id = setTimeout(() => setShowHeard(false), 4500);
    return () => clearTimeout(id);
  }, [v.heard]);
  if (v.listening || v.transcribing) {
    return (
      <div className="listen-banner" role="status" aria-live="polite">
        <span className="listen-dot" aria-hidden="true" />
        <div>
          <div className="listen-title">{v.listening ? F.t(v.handsFree ? 'listeningAuto' : 'listening') : F.t('transcribing')}</div>
          {v.partial && <div className="listen-text">{v.partial}</div>}
        </div>
      </div>
    );
  }
  if (v.error) return <div className="heard-chip error" role="alert">{v.error}</div>;
  if (showHeard && v.heard) {
    return (
      <div className="heard-chip" role="status" aria-live="polite">
        {v.heard.text ? (
          <>
            <span className="heard-label">{F.t('heard')}</span> “{v.heard.text}”
          </>
        ) : (
          F.t('heardNothing')
        )}
      </div>
    );
  }
  return null;
}
