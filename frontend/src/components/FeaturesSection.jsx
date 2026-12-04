import {
  Compass,
  Gauge,
  FileText,
  Kanban,
  BotMessageSquare,
  Check,
} from 'lucide-react';

const FEATURES = [
  {
    icon: Compass,
    tag: 'Discovery',
    title: 'Opportunity Discovery',
    description:
      'Filter internships and full-time jobs by domain, work mode (Remote, Hybrid, On-site), stipend or salary, location, and experience level.',
    highlights: [
      'Separate & switchable Internship / Job feeds',
      'Multi-domain personalization',
      'Transparent “Not specified” fallback—zero fake data',
    ],
  },
  {
    icon: Gauge,
    tag: 'Readiness',
    title: 'Skill Rating & Skill-Gap Analysis',
    description:
      'Benchmark your current capabilities against target career roles, uncover missing skills, and receive concrete project recommendations.',
    highlights: [
      'Target role skill matching & scoring',
      'Transparent rating formula explanation',
      'Actionable learning & project suggestions',
    ],
  },
  {
    icon: FileText,
    tag: 'ATS Ready',
    title: 'Professional Resume Builder',
    description:
      'Build clean, ATS-friendly resumes with structured sections, live preview, multiple professional templates, and instant PDF export.',
    highlights: [
      'Real-time split-screen preview',
      'Projects, certifications & achievements',
      'Strict data integrity—never fabricates credentials',
    ],
  },
  {
    icon: Kanban,
    tag: 'Pipeline',
    title: 'Application Tracking',
    description:
      'Stay organized from initial interest through final outcome inside one focused dashboard instead of scattered spreadsheets.',
    highlights: [
      '7-stage tracker: Interested to Offer / Withdrawn',
      'Saved opportunities bookmarking',
      'Private per-user records protected by RLS',
    ],
  },
  {
    icon: BotMessageSquare,
    tag: 'Guidance',
    title: 'AI Career Assistant',
    description:
      'Get targeted help with resume improvements, interview prep, job description breakdowns, skill roadmaps, and project ideas.',
    highlights: [
      'Secured behind Spring Boot backend APIs',
      'Responsible usage limits & clear quotas',
      'Context-aware career guidance',
    ],
  },
];

export default function FeaturesSection() {
  return (
    <section id="features" className="section section--surface">
      <div className="container">
        <div className="section-header">
          <span className="section-eyebrow">Platform Capabilities</span>
          <h2 className="section-title">
            Everything needed to go from exploration to offer.
          </h2>
          <p className="section-subtitle">
            Built with Java Spring Boot and PostgreSQL to give students and early-career
            professionals one coherent system for discovery, preparation, and tracking.
          </p>
        </div>

        <div className="features-grid">
          {FEATURES.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <article
                key={feature.title}
                className={`feature-card ${index === 0 ? 'feature-card--featured' : ''}`}
              >
                <div className="feature-card__top">
                  <div className="feature-card__icon">
                    <Icon size={22} />
                  </div>
                  <span className="feature-card__tag">{feature.tag}</span>
                </div>
                <h3 className="feature-card__title">{feature.title}</h3>
                <p className="feature-card__desc">{feature.description}</p>
                <ul className="feature-card__list">
                  {feature.highlights.map((item) => (
                    <li key={item}>
                      <Check size={15} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
