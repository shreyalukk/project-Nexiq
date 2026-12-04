import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BriefcaseBusiness,
  Compass,
  FileText,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';

export default function HeroSection({ stats, loading, error, onRetry }) {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const internshipsCount = stats?.internshipsCount ?? 0;
  const jobsCount = stats?.jobsCount ?? 0;

  const handleSearch = (event) => {
    event.preventDefault();
    const query = search.trim();
    navigate(`/opportunities${query ? `?search=${encodeURIComponent(query)}` : ''}`);
  };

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

          <form className="hero__search" onSubmit={handleSearch} role="search">
            <Search size={19} aria-hidden="true" />
            <input
              type="search"
              aria-label="Search opportunities"
              placeholder="Search roles, companies, or skills"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <button type="submit" className="btn btn-primary">
              Search
              <ArrowRight size={16} />
            </button>
          </form>

          <div className="hero__cta-row">
            <Link to="/opportunities" className="btn btn-ghost-bordered">
              <Compass size={17} />
              Browse opportunities
            </Link>
            <Link to="/signup" className="hero__text-link">
              Create your free account
              <ArrowRight size={16} />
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
