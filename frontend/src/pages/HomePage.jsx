import { Link } from 'react-router-dom';
import { SiteShell } from '../components/SiteShell.jsx';

export default function HomePage() {
  return <SiteShell>
    <section className="home-hero">
      <div className="home-hero-copy">
        <span className="home-eyebrow">DALUBHASAAN NG LUNGSOD NG LUCENA</span>
        <h1>A clearer way<br />to find your<br /><em>place to park.</em></h1>
        <p>Explore campus parking areas and check the latest recorded slot status before you arrive.</p>
        <div className="home-actions">
          <Link className="button primary" to="/campus-map">Explore campus map <span aria-hidden="true">→</span></Link>
          <Link className="home-text-link" to="/about">How this system works</Link>
        </div>
      </div>
      <div className="home-illustration" role="img" aria-label="Illustration of a campus parking area">
        <div className="illustration-sun" />
        <div className="illustration-campus"><span>DLL</span><i /><i /><i /><i /></div>
        <div className="illustration-road"><span className="road-dash" /><span className="road-dash" /><span className="road-dash" /><span className="road-dash" /></div>
        <div className="illustration-parking-sign"><strong>P</strong><span>PARKING</span></div>
        <div className="illustration-car illustration-car-one"><i /><i /></div>
        <div className="illustration-car illustration-car-two"><i /><i /></div>
        <div className="illustration-tree illustration-tree-one" /><div className="illustration-tree illustration-tree-two" />
        <span className="illustration-caption">YOUR CAMPUS, AT A GLANCE</span>
      </div>
    </section>

    <section className="home-guide">
      <div className="home-guide-heading"><span className="home-eyebrow">SIMPLE TO USE</span><h2>Get oriented before you arrive.</h2></div>
      <div className="home-guide-steps">
        <article><span className="guide-number">01</span><h3>Explore the map</h3><p>See where the campus parking areas are located.</p></article>
        <article><span className="guide-number">02</span><h3>Check slot status</h3><p>Review the latest availability recorded by parking personnel.</p></article>
        <article><span className="guide-number">03</span><h3>Head to campus</h3><p>Use the map as a guide as you make your way to a parking area.</p></article>
      </div>
    </section>
    <section className="home-bottom-cta"><div><h2>Take a look around.</h2><p>Open the campus map to explore parking areas and slot locations.</p></div><Link className="button primary" to="/campus-map">Open campus map <span aria-hidden="true">→</span></Link></section>
    <footer className="home-footer"><span>DLL Campus Parking Slot Occupancy Indicator</span><Link to="/login">Personnel access</Link></footer>
  </SiteShell>;
}
