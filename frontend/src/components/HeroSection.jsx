import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BriefcaseBusiness,
  Compass,
  FileText,
  Sparkles,
} from 'lucide-react';

export default function HeroSection() {
  return (
    <section className="hero hero--single">
      <div className="container hero__layout">
        <div className="hero__copy animate-in">
          <span className="hero__eyebrow">
            <Sparkles size={15} />
            Your next chapter starts here
          </span>
          <h1 className="hero__title hero__title--single">
            Find your next step in a world of <span className="hero__title-accent">opportunity.</span>
          </h1>
          <p className="hero__description hero__description--single">
            Explore internships and jobs, grow the skills employers need, and keep your career
            journey moving with NEXIQ.
          </p>

          <div className="hero__cta-row">
            <Link to="/signup" className="hero__text-link">
              Create your free account
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>

        <div className="hero-art" aria-hidden="true">
          <div className="hero-art__orb" />
          <div className="hero-art__ring" />
          <div className="hero-art__main-card">
            <span className="hero-art__overline">NEXIQ CAREER SPACE</span>
            <strong>Make your next move count.</strong>
            <p>One place to discover, prepare, and grow.</p>
            <div className="hero-art__progress">
              <span><BriefcaseBusiness size={17} /> Opportunities</span>
              <span><Sparkles size={17} /> Skill insights</span>
              <span><FileText size={17} /> Resume builder</span>
            </div>
          </div>
          <div className="hero-art__note hero-art__note--top">
            <span className="hero-art__note-icon"><Compass size={17} /></span>
            <span><strong>Find your fit</strong><small>Explore career paths</small></span>
          </div>
          <div className="hero-art__note hero-art__note--bottom">
            <span className="hero-art__spark"><Sparkles size={17} /></span>
            <span><strong>Grow with purpose</strong><small>Build skills that matter</small></span>
          </div>
        </div>
      </div>
    </section>
  );
}
