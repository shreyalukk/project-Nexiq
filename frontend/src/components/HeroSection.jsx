import { Link } from 'react-router-dom';
import { ArrowRight, Compass, RefreshCw, AlertCircle } from 'lucide-react';

export default function HeroSection({ stats, loading, error, onRetry }) {
  const internshipsCount = stats?.internshipsCount ?? 0;
  const jobsCount = stats?.jobsCount ?? 0;

  return (
    <section className="hero hero--single">
      <div className="container hero__center animate-in">
        <h1 className="hero__brand-title">
          <span className="hero__brand-dot" aria-hidden="true" />
          <span>
            NEXIQ <span className="hero__brand-sep">–</span>{' '}
            <span className="hero__brand-sub">Discover. Connect. Grow.</span>
          </span>
        </h1>

        <h2 className="hero__title hero__title--single">
          “Your Potential. Your Opportunity.{' '}
          <span className="hero__title-accent">Your Future.”</span>
        </h2>

        <p className="hero__description hero__description--single">
          Discover opportunities, build skills, and turn your career aspirations into reality
          with NEXIQ.
        </p>

        <div className="hero__cta-row hero__cta-row--center">
          <Link to="/opportunities" className="btn btn-primary btn-lg">
            <Compass size={18} />
            Explore Opportunities
          </Link>
          <Link to="/signup" className="btn btn-secondary btn-lg">
            Sign Up
            <ArrowRight size={17} />
          </Link>
          <Link to="/login" className="btn btn-ghost-bordered btn-lg">
            Log In
          </Link>
        </div>

        <div className="hero__live-strip" aria-live="polite">
          {loading ? (
            <div className="skeleton" style={{ width: 260, height: 34, borderRadius: 9999 }} />
          ) : error ? (
            <div className="hero__live-error">
              <AlertCircle size={15} />
              <span>{error}</span>
              <button type="button" className="hero__retry-btn" onClick={onRetry}>
                <RefreshCw size={13} />
                Retry
              </button>
            </div>
          ) : (
            <div className="hero__live-pill">
              <span>
                <strong>{internshipsCount}</strong>{' '}
                {internshipsCount === 1 ? 'Internship' : 'Internships'}
              </span>
              <span className="hero__live-sep" aria-hidden="true">
                ·
              </span>
              <span>
                <strong>{jobsCount}</strong> {jobsCount === 1 ? 'Job' : 'Jobs'} Available
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
