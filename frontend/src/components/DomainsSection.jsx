import {
  BrainCircuit,
  Database,
  Code2,
  Globe,
  ShieldCheck,
  CloudCog,
  PenTool,
  Cpu,
  Briefcase,
  Sparkles,
  AlertCircle,
  RefreshCw,
  FolderOpen,
} from 'lucide-react';

const DOMAIN_META = {
  'artificial-intelligence': {
    icon: BrainCircuit,
    summary: 'LLMs, computer vision, reasoning systems, and applied AI engineering.',
  },
  'machine-learning': {
    icon: Sparkles,
    summary: 'Model training, feature pipelines, evaluation, and MLOps workflows.',
  },
  'data-science': {
    icon: Database,
    summary: 'Statistical modeling, analytics, visualization, and decision intelligence.',
  },
  'java-development': {
    icon: Code2,
    summary: 'Enterprise backend systems, Spring Boot APIs, and distributed services.',
  },
  'web-development': {
    icon: Globe,
    summary: 'Modern frontend architectures, full-stack web apps, and REST APIs.',
  },
  cybersecurity: {
    icon: ShieldCheck,
    summary: 'AppSec, cloud security, threat analysis, and defensive engineering.',
  },
  'cloud-computing': {
    icon: CloudCog,
    summary: 'Container orchestration, CI/CD automation, infrastructure, and reliability.',
  },
  'ui-ux-design': {
    icon: PenTool,
    summary: 'Design systems, interaction architecture, prototyping, and user research.',
  },
  'robotics-iot': {
    icon: Cpu,
    summary: 'Embedded firmware, hardware-software integration, and autonomous systems.',
  },
  'business-management': {
    icon: Briefcase,
    summary: 'Product strategy, growth analytics, operations, and digital marketing.',
  },
};

export default function DomainsSection({ domains, loading, error, onRetry }) {
  return (
    <section id="domains" className="section">
      <div className="container">
        <div className="section-header section-header--center">
          <span className="section-eyebrow">Career Domains</span>
          <h2 className="section-title">Curated tracks across high-growth disciplines</h2>
          <p className="section-subtitle">
            Select one or multiple domains during onboarding and switch focus anytime as your
            goals evolve.
          </p>
        </div>

        {loading ? (
          <div className="domains-grid">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="domain-card">
                <div className="skeleton" style={{ width: 40, height: 40, borderRadius: 10 }} />
                <div className="skeleton" style={{ width: '70%', height: 20, marginTop: 14 }} />
                <div className="skeleton" style={{ width: '100%', height: 36, marginTop: 8 }} />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="state-card state-card--error" style={{ maxWidth: 560, margin: '0 auto' }}>
            <div className="state-card__header">
              <AlertCircle size={18} />
              <span>Unable to load career domains</span>
            </div>
            <p className="state-card__body">{error}</p>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
              <RefreshCw size={14} />
              Retry
            </button>
          </div>
        ) : !domains || domains.length === 0 ? (
          <div className="state-card" style={{ maxWidth: 560, margin: '0 auto' }}>
            <div className="state-card__header">
              <FolderOpen size={18} />
              <span>No domains published yet</span>
            </div>
            <p className="state-card__body">
              Career domains will appear here automatically once configured in the database.
            </p>
          </div>
        ) : (
          <div className="domains-grid">
            {domains.map((domain) => {
              const meta = DOMAIN_META[domain.slug] || {
                icon: LayersFallbackIcon,
                summary: 'Focused internships, full-time openings, and skill benchmarks.',
              };
              const Icon = meta.icon;
              return (
                <div key={domain.id} className="domain-card">
                  <div className="domain-card__icon">
                    <Icon size={20} />
                  </div>
                  <h3 className="domain-card__title">{domain.name}</h3>
                  <p className="domain-card__desc">{meta.summary}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

function LayersFallbackIcon({ size = 20 }) {
  return <Code2 size={size} />;
}
