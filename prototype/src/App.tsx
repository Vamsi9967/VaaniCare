import { useEffect, useState, useSyncExternalStore } from 'react';
import { FlowProvider, SCREENS, useFlow, type ScreenId } from './flow';
import { LANGS } from './i18n';
import { downloadLog, getLog, subscribeLog } from './log';
import { SCREEN_COMPONENTS } from './screens';
import { StatusBar, VoiceOverlay } from './ui';
import { VoiceProvider, useVoice } from './voice/VoiceProvider';

export default function App() {
  return (
    <VoiceProvider>
      <FlowProvider>
        <Stage />
      </FlowProvider>
    </VoiceProvider>
  );
}

function Stage() {
  const F = useFlow();
  const [panel, setPanel] = useState(() => window.innerWidth > 720); // on a phone, triple-tap the top-left corner to open
  const Current = SCREEN_COMPONENTS[F.screen];
  return (
    <div className={`stage ${panel ? '' : 'no-panel'}`}>
      {panel && <Moderator onHide={() => setPanel(false)} />}
      <div className="device-wrap">
        <div className="device">
          <div className="device-screen">
            <StatusBar onTripleTap={() => setPanel((p) => !p)} />
            <div className="screen-host" key={F.screen}>
              <Current />
            </div>
            <VoiceOverlay />
            <div className="home-indicator" aria-hidden="true" />
          </div>
        </div>
        {!panel && (
          <button className="show-panel" onClick={() => setPanel(true)}>Test controls</button>
        )}
      </div>
    </div>
  );
}

/* Moderator panel: everything a researcher needs during a session. Not part of the app design. */
function Moderator({ onHide }: { onHide: () => void }) {
  const v = useVoice();
  const F = useFlow();
  const events = useSyncExternalStore(subscribeLog, getLog);
  const [url, setUrl] = useState(v.serverUrl);
  useEffect(() => setUrl(v.serverUrl), [v.serverUrl]);

  const statusText = {
    off: '',
    checking: 'Checking…',
    ok: 'Connected',
    down: 'Not reachable. Start it with: cd voice-server && ./run.sh',
  }[v.serverStatus];

  return (
    <aside className="mod" aria-label="Test controls">
      <div className="mod-head">
        <div>
          <div className="mod-title">Test controls</div>
          <div className="mod-sub">For the moderator. Not part of the app.</div>
        </div>
        <button className="mod-link" onClick={onHide}>Hide</button>
      </div>

      <section>
        <h3>Session</h3>
        <label className="mod-field">
          <span>Screen</span>
          <select value={F.screen} onChange={(e) => F.go(e.target.value as ScreenId)}>
            {SCREENS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <label className="mod-field">
          <span>Language</span>
          <select value={v.lang} onChange={(e) => v.setLang(e.target.value as typeof v.lang)}>
            {LANGS.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </label>
        <div className="mod-row">
          <button className="mod-btn" onClick={F.restart}>Restart</button>
          <button className="mod-btn" onClick={() => downloadLog({ language: v.lang, engine: v.engineKind, voice: v.gender, ua: navigator.userAgent })}>Download log</button>
        </div>
      </section>

      <section>
        <h3>Voice</h3>
        <div className="mod-radio">
          <label><input type="radio" checked={v.engineKind === 'device'} onChange={() => v.setEngineKind('device')} /> Device voice <em>(browser, no setup)</em></label>
          <label><input type="radio" checked={v.engineKind === 'server'} onChange={() => v.setEngineKind('server')} /> Open-source server <em>(Whisper + Indic Parler-TTS)</em></label>
        </div>
        {v.engineKind === 'server' && (
          <>
            <label className="mod-field">
              <span>Server URL</span>
              <input value={url} onChange={(e) => setUrl(e.target.value)} onBlur={() => v.setServerUrl(url)} onKeyDown={(e) => e.key === 'Enter' && v.setServerUrl(url)} />
            </label>
            <p className={`mod-status ${v.serverStatus}`}>{statusText}</p>
          </>
        )}
        <label className="mod-field">
          <span>Speed {v.rate.toFixed(2)}×</span>
          <input type="range" min={0.5} max={1.2} step={0.05} value={v.rate} onChange={(e) => v.setRate(Number(e.target.value))} />
        </label>
        <label className="mod-check">
          <input type="checkbox" checked={v.autoSpeak} onChange={(e) => v.setAutoSpeak(e.target.checked)} /> Speak when a screen opens
        </label>
        <label className="mod-check">
          <input type="checkbox" checked={v.autoListen} onChange={(e) => v.setAutoListen(e.target.checked)} /> Listen for the reply after speaking (hands-free)
        </label>
        <label className="mod-check">
          <input type="checkbox" checked={v.micEnabled} onChange={(e) => v.setMicEnabled(e.target.checked)} /> Show mic button
        </label>
        {!v.canListen && <p className="mod-warn">This browser can’t recognise speech. Use Chrome, Edge or Safari, or the server.</p>}
        {v.engineKind === 'device' && (
          <table className="mod-voices">
            <tbody>
              {LANGS.filter((l) => l.voice).map((l) => (
                <tr key={l.id}>
                  <td>{l.name}</td>
                  <td className={v.deviceVoices[l.id].length ? 'ok' : 'missing'}>
                    {v.deviceVoices[l.id].length ? `${v.deviceVoices[l.id].length} voice${v.deviceVoices[l.id].length > 1 ? 's' : ''}` : 'No voice on this device'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="mod-log">
        <h3>Log <span>{events.length} events</span></h3>
        <ol>
          {events.slice(-14).reverse().map((e, i) => (
            <li key={events.length - i}>
              <span className="t">{(e.t / 1000).toFixed(1)}s</span>
              <span className={`k k-${e.type}`}>{e.type}</span>
              <span className="d">{e.type === 'screen' ? e.detail : `${e.screen} · ${e.detail}`}</span>
            </li>
          ))}
        </ol>
      </section>
    </aside>
  );
}
