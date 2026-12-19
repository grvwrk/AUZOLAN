import { useState } from 'react';
import { Shell } from '../components/layout/Shell';
import { Button, ErrorMessage, Switch } from '../components/ui/primitives';
import { Glyph } from '../components/ui/Glyph';
import { useToast } from '../components/feedback/feedback';
import { useStore } from '../hooks/useStore';
import { authStore, clearPin, setPin } from '../features/authentication/auth';
import { configStore, isValidOrigin, setOrigin } from '../features/connection/backendConfig';
import { controller, verifyPin } from '../features/connection/runtime';
import { isMotionPaused, setMotionPaused, useMotionStill } from '../utils/motion';

export default function Settings() {
  const toast = useToast();
  const origin = useStore(configStore, (s) => s.origin);
  const auth = useStore(authStore, (s) => s.status);
  const hasPin = useStore(authStore, (s) => s.pinPresent);
  const mode = useStore(controller.store, (s) => s.mode);
  const still = useMotionStill();
  const [o, setO] = useState(origin);
  const [pin, setP] = useState('');
  const [busy, setBusy] = useState(false);
  const [remember, setRemember] = useState(false);
  const bad = !isValidOrigin(o.trim());

  const saveOrigin = () => { if (bad) return; setOrigin(o); controller.setMode('live'); toast('Backend origin saved. Reconnecting.'); };
  const savePin = async () => {
    if (!pin.trim()) return;
    setBusy(true); setPin(pin, remember); setP('');
    const ok = await verifyPin();
    setBusy(false);
    toast(ok ? 'Organizer PIN accepted.' : 'The coordinator did not accept that PIN.', ok ? 'completed' : 'failure');
  };
  return (
    <Shell title="Settings" sub="Connection, authentication, motion">
      <div className="page">
        <section className="dc" aria-label="Backend connection">
          <h4><span>Backend connection</span></h4>
          <div className="fld">
            <label htmlFor="origin">Coordinator origin</label>
            <input id="origin" className="input" value={o} onChange={(e) => setO(e.target.value)} placeholder="Empty = same origin (Vite proxy)" aria-invalid={bad} aria-describedby="origin-h" autoComplete="off" spellCheck={false} />
            <p id="origin-h" className="lbl">Leave empty in development to use the Vite proxy. Direct origins must be http(s) with no credentials.</p>
            {bad && <ErrorMessage>Enter an http:// or https:// origin, or leave empty.</ErrorMessage>}
          </div>
          <div className="row-btn"><Button onClick={saveOrigin} disabled={bad}>Save and reconnect</Button></div>
        </section>
        <section className="dc" aria-label="Organizer PIN">
          <h4><span>Organizer PIN</span><span className={`st-${auth === 'verified' ? 'completed' : auth === 'invalid' ? 'failure' : 'queued'}`}>{auth}</span></h4>
          <p className="lbl">Only read-only checks use the PIN in this phase. By default it is kept in memory only and is lost on reload; you can opt in to keeping it for this tab. It is never displayed or logged.</p>
          <div className="fld">
            <label htmlFor="pin">PIN</label>
            <input id="pin" className="input" type="password" value={pin} onChange={(e) => setP(e.target.value)} autoComplete="off" aria-invalid={auth === 'invalid'} />
            {auth === 'invalid' && <ErrorMessage>PIN rejected by the coordinator. Check it and try again.</ErrorMessage>}
          </div>
          <div className="sw-row"><Switch checked={remember} onChange={setRemember} labelledBy="rem" /><span id="rem" className="lbl">Remember for this tab (session storage)</span></div>
          <div className="row-btn">
            <Button onClick={savePin} loading={busy} disabled={!pin.trim()}>Verify PIN</Button>
            {hasPin && <Button variant="s" onClick={() => { clearPin(); toast('PIN cleared from this tab.', 'queued'); }}>Forget PIN</Button>}
          </div>
        </section>
        <section className="dc" aria-label="Mode and motion">
          <h4><span>Mode and motion</span></h4>
          <p className="fb-row"><Glyph state={mode === 'live' ? 'completed' : 'warning'} size={14} /> Current data source: {mode === 'live' ? 'live coordinator' : 'demonstration (simulated)'}</p>
          <div className="sw-row"><Switch checked={isMotionPaused() || still} onChange={setMotionPaused} labelledBy="mp" /><span id="mp" className="lbl">Pause motion {still && !isMotionPaused() ? '(system reduced-motion is on)' : ''}</span></div>
        </section>
      </div>
    </Shell>
  );
}
