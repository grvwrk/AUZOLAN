import { useState, type ReactElement } from 'react';
import { Glyph } from '../ui/Glyph';
import { Provenance } from '../ui/primitives';
import { assessJoinUrl, ONBOARDING_GUIDANCE } from '../../features/command/onboarding';
import type { SwarmView } from '../../types/swarm';

/** Scope G. Shows the coordinator-provided join URL and QR exactly as received; never builds or rewrites an address. */
export function Onboarding({ view, qrSrc, pagePort, viaProxy }: { view: SwarmView; qrSrc: string; pagePort: string; viaProxy: boolean }): ReactElement {
  const [qrFailed, setQrFailed] = useState(false);
  if (view.mode === 'simulation') {
    return <p className="note">Device onboarding is not simulated. Switch to Live mode to see the coordinator&rsquo;s join URL and QR code.</p>;
  }
  const a = assessJoinUrl(view.joinUrl, { pagePort, viaProxy, lanIp: view.lanIp });
  if (a.status === 'none') {
    return <p className="note">{view.hasData ? 'The coordinator did not provide a join URL.' : 'The join URL appears once the coordinator responds.'}</p>;
  }
  return (
    <div className="cc-join">
      <dl className="kv">
        <dt>Join URL</dt><dd><code>{view.joinUrl}</code> <Provenance kind="conf">from coordinator</Provenance></dd>
        <dt>Coordinator LAN IP</dt><dd>{view.lanIp ?? '—'}{view.lanIp && ' (as reported by /api/health)'}</dd>
      </dl>
      {a.issues.map((i) => (
        <p key={i.id} className={`fb-row ${i.severity === 'error' ? 'st-failure' : i.severity === 'warn' ? 'st-warning' : ''}`} role={i.severity === 'error' ? 'alert' : undefined}>
          <Glyph state={i.severity === 'error' ? 'failure' : i.severity === 'warn' ? 'warning' : 'queued'} size={14} /> <span>{i.text}</span>
        </p>
      ))}
      {!qrFailed && (
        <figure className="qr">
          <img src={qrSrc} alt={`QR code for ${view.joinUrl ?? 'the worker join URL'}${a.status === 'unusable' ? ' (not reachable from other devices)' : ''}`} width={176} height={176} onError={() => setQrFailed(true)} />
          <figcaption className="lbl">QR rendered by the coordinator</figcaption>
        </figure>
      )}
      {qrFailed && <p className="fb-row st-warning"><Glyph state="warning" size={14} /> The QR code could not be loaded from the coordinator. Use the join URL above.</p>}
      <ul className="guide">{ONBOARDING_GUIDANCE.map((g) => <li key={g}>{g}</li>)}</ul>
    </div>
  );
}
