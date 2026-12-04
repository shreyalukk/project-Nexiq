import { ShieldCheck, DatabaseZap, Target } from 'lucide-react';
import { Link } from 'react-router-dom';

const PILLARS = [
  {
    icon: DatabaseZap,
    title: 'Real Data, Zero Fabrications',
    description:
      'We never invent company profiles, salaries, contact numbers, or fake listing counts. Unavailable fields are clearly marked as “Not specified.”',
  },
  {
    icon: ShieldCheck,
    title: 'Privacy & Row-Level Isolation',
    description:
      'Your profile, resumes, saved roles, and application notes are scoped strictly to your authenticated account via PostgreSQL Row Level Security.',
  },
  {
    icon: Target,
    title: 'Engineered for Career Clarity',
    description:
      'Powered by a Java Spring Boot API layer and React frontend so every rating, resume export, and AI interaction remains reliable and fast.',
  },
];

export default function AboutSection() {
  return (
    <section id="about" className="section section--surface">
      <div className="container about-grid">
        <div className="about-copy">
          <span className="section-eyebrow">About NEXIQ</span>
          <h2 className="section-title">
            Built to replace noisy job boards with honest career intelligence.
          </h2>
          <p className="section-subtitle">
            Students and early-career professionals spend hours jumping between unverified job
            posts, disconnected resume editors, and manual spreadsheets. NEXIQ brings opportunity
            discovery, readiness diagnostics, and application tracking into one disciplined
            workspace.
          </p>
          <div className="about-actions">
            <Link to="/signup" className="btn btn-primary">
              Create Your Account
            </Link>
            <a href="#domains" className="btn btn-secondary">
              Browse Domains
            </a>
          </div>
        </div>

        <div className="about-pillars">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div key={pillar.title} className="pillar-card">
                <div className="pillar-card__icon">
                  <Icon size={20} />
                </div>
                <div>
                  <h3 className="pillar-card__title">{pillar.title}</h3>
                  <p className="pillar-card__desc">{pillar.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
