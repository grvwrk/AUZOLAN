import { Link } from '../app/router';
import { Wordmark } from '../components/ui/Brand';
import { Constellation } from '../components/visualizations/Constellation';

// Port of the approved Hero B (index.html lines 146-158). Lab-only affordances (concept selector,
// "Vol. 01 proposal" framing) are kept as typographic content of the approved hero; the CTA targets
// are rewired from lab anchors to product routes.
const TOC = [['01', 'The Vision', '/'], ['02', 'The Contribution', '/'], ['03', 'The Experience', '/design-system'], ['04', 'The Engineering', '/command'], ['05', 'The Collaboration', '/settings']] as const;

export default function Landing() {
  return (
    <div className="vp">
      <div className="hB dirB">
        <div className="hB-left surface-light">
          <div className="hB-mast"><span className="hwm"><Wordmark /></span><span>Frontend proposal · Vol. 01<br />The interface layer</span></div>
          <h1 className="hB-h">Collective <em>intelligence,</em> engineered.</h1>
          <div className="hB-cols">
            <p>Auzolan turns the laptops and phones already in a room into a temporary, measurable inference cluster. This proposal is about the part people touch: the screens that let a room join, a coordinator be trusted, and an audience watch a failed device heal.</p>
            <div className="side"><b>Source</b> Auzolan.pdf<br /><b>Status</b> Identity provisional<br /><b>Scope</b> Not the system</div>
          </div>
          <div className="hB-cta">
            <Link className="btn btn-p" to="/command">Open the command center <span className="ar" aria-hidden="true">→</span></Link>
            <Link className="tlink" to="/settings">Connect a coordinator</Link>
          </div>
          <nav className="hB-toc" aria-label="Sections">
            {TOC.map(([n, l, to]) => <Link key={n} to={to}><b>{n}</b>{l}</Link>)}
          </nav>
        </div>
        <figure className="hB-right surface-dark"><Constellation /><figcaption><span>Fig. 1 — Worker graph, seeded layout</span><span>Conceptual</span></figcaption></figure>
      </div>
    </div>
  );
}
