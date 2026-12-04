import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, Compass } from 'lucide-react';
import Navbar from '../components/Navbar';

const SHELL_CONFIG = {
  login: {
    badge: 'Phase 2 Module',
    title: 'Log in to NEXIQ',
    description:
      'Secure Supabase Auth login, password reset, and protected dashboard routing will be enabled in Phase 2.',
    statusTitle: 'Phase 1 Landing Ready',
    statusBody: 'Approve Phase 1 to proceed to Phase 2 Authentication & Onboarding.',
    icon: ShieldCheck,
    secondaryTo: '/signup',
    secondaryLabel: 'Go to Sign Up',
  },
  signup: {
    badge: 'Phase 2 Module',
    title: 'Create your NEXIQ account',
    description:
      'Email & password registration, Supabase Auth verification, and onboarding will be enabled in Phase 2.',
    statusTitle: 'Phase 1 Landing Ready',
    statusBody: 'Approve Phase 1 to proceed to Phase 2 Authentication & Onboarding.',
    icon: ShieldCheck,
    secondaryTo: '/login',
    secondaryLabel: 'Go to Log In',
  },
  opportunities: {
    badge: 'Phase 3 Module',
    title: 'Explore Opportunities',
    description:
      'Internship and job discovery with domain selection, work mode, compensation, and location filters will be enabled in Phase 3.',
    statusTitle: 'Live Database Connected',
    statusBody:
      'Opportunity feeds and domain filtering build directly on top of Phase 1 & Phase 2.',
    icon: Compass,
    secondaryTo: '/signup',
    secondaryLabel: 'Sign Up',
  },
};

export default function AuthShellPage({ mode = 'login' }) {
  const config = SHELL_CONFIG[mode] || SHELL_CONFIG.login;
  const Icon = config.icon;

  return (
    <div className="single-page-shell">
      <Navbar />
      <main className="auth-shell">
        <div className="auth-shell__card animate-in">
          <span className="auth-shell__badge">{config.badge}</span>
          <h1>{config.title}</h1>
          <p className="auth-shell__desc">{config.description}</p>
          <div className="state-card">
            <div className="state-card__header">
              <Icon size={18} />
              <span>{config.statusTitle}</span>
            </div>
            <p className="state-card__body">{config.statusBody}</p>
          </div>
          <div className="auth-shell__actions">
            <Link to="/" className="btn btn-primary">
              <ArrowLeft size={16} />
              Back to Home
            </Link>
            <Link to={config.secondaryTo} className="btn btn-secondary">
              {config.secondaryLabel}
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
