import { Link } from 'react-router-dom';
import { SiteShell } from '../components/SiteShell.jsx';

export default function AboutPage() {
  return <SiteShell>
    <section className="about-hero about-hero-new">
      <div className="about-hero-copy">
        <span className="home-eyebrow">ABOUT THE PROJECT</span>
        <h1>Campus parking,<br /><em>made easier to see.</em></h1>
        <p>The DLL Campus Parking Slot Occupancy Indicator helps the Dalubhasaan ng Lungsod ng Lucena community understand where parking is available through a simple campus map and recorded slot updates.</p>
      </div>
      <div className="about-visual" aria-hidden="true">
        <div className="about-visual-label">PARKING, MADE CLEAR</div>
        <div className="about-map-lines"><span /><span /><span /></div>
        <div className="about-pin"><span>P</span></div>
        <div className="about-map-dot about-map-dot-one" /><div className="about-map-dot about-map-dot-two" /><div className="about-map-dot about-map-dot-three" />
        <div className="about-visual-caption">Dalubhasaan ng Lungsod ng Lucena</div>
      </div>
    </section>

    <section className="about-purpose-block">
      <div className="about-section-label"><span>01</span><span>WHY IT EXISTS</span></div>
      <div><h2>A shared view of campus parking.</h2><p>Instead of relying on word of mouth, users can open the public map to see configured parking areas, slot locations, and the latest status recorded by authorized personnel.</p></div>
    </section>

    <section className="about-process-section">
      <div className="about-process-heading"><div className="about-section-label"><span>02</span><span>HOW IT WORKS</span></div><h2>From the parking lot<br />to the public map.</h2></div>
      <div className="about-process-steps">
        <article><span className="about-step-icon">01</span><h3>Personnel records activity</h3><p>Authorized personnel records a vehicle’s entry or exit from a selected slot.</p></article>
        <article><span className="about-step-icon">02</span><h3>The slot status updates</h3><p>Entry marks the slot occupied. Exit marks it available and closes the vehicle record.</p></article>
        <article><span className="about-step-icon">03</span><h3>Users check the map</h3><p>The public campus map displays the latest recorded slot information.</p></article>
      </div>
    </section>

    <aside className="about-accuracy-note"><span className="about-note-mark">i</span><div><strong>Availability is a guide.</strong><p>Updates are entered manually by personnel. The system does not use sensors or automatically detect vehicles, so conditions may change after the latest update.</p></div></aside>
    <section className="about-map-cta"><div><span className="home-eyebrow">EXPLORE THE PARKING AREAS</span><h2>See the campus map for yourself.</h2><p>View parking locations and the latest recorded slot status.</p></div><Link className="button primary" to="/campus-map">Open campus map <span aria-hidden="true">→</span></Link></section>
  </SiteShell>;
}
