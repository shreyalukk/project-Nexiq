import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import Navbar from '../components/Navbar';

const LEGAL_CONTENT = {
  privacy: {
    eyebrow: 'Privacy Policy',
    title: 'How NEXIQ handles your information',
    intro:
      'NEXIQ collects only the account and career information needed to provide its authenticated features.',
    sections: [
      ['Information we process', 'Account identity, profile details, skills, saved opportunities, application tracking data, resumes, skill assessments, and limited AI request metadata.'],
      ['How it is used', 'Information is used to personalize opportunities, maintain your dashboard, generate resume and skill guidance, enforce usage limits, and improve platform reliability.'],
      ['Storage and access', 'Supabase PostgreSQL and Auth store account data. Backend authorization and database RLS policies limit access to the relevant signed-in user.'],
      ['External services', 'When you use an external application link or configured AI provider, that service receives only the information you submit or send to that provider through NEXIQ.'],
      ['Your choices', 'You may edit your profile and resume content, remove saved items and applications, reset or update passwords, and request account/data deletion through Support.'],
    ],
  },
  terms: {
    eyebrow: 'Terms of Use',
    title: 'Using the NEXIQ platform',
    intro:
      'By using NEXIQ, you agree to provide accurate information and use the platform responsibly.',
    sections: [
      ['Permitted use', 'Use NEXIQ for lawful career discovery, profile management, resume preparation, skill assessment, and application tracking.'],
      ['Account responsibility', 'Keep your login credentials secure and do not attempt to access another user’s profile or data.'],
      ['Opportunity information', 'Listings are informational and may change. Users should verify requirements, compensation, deadlines, and application links with the source organization.'],
      ['User content', 'You are responsible for the accuracy of profile, resume, application, and assessment information you submit. Do not upload malicious or unlawful content.'],
      ['Availability', 'NEXIQ may change or suspend features for maintenance, security, abuse prevention, or provider availability.'],
    ],
  },
  disclaimer: {
    eyebrow: 'Disclaimer',
    title: 'Career guidance and opportunity notices',
    intro:
      'NEXIQ is a career discovery and preparation tool, not an employer or a guarantee of employment.',
    sections: [
      ['No hiring guarantee', 'Skill scores, recommendations, AI responses, and resume guidance are educational estimates. They do not guarantee employability, interviews, offers, or selection.'],
      ['Verify listings', 'Opportunity details may be incomplete or outdated. Always verify company identity, compensation, role requirements, deadlines, and application instructions before proceeding.'],
      ['External applications', 'NEXIQ may open a third-party company application page. NEXIQ does not control the terms or privacy practices of those external destinations.'],
      ['AI-generated guidance', 'AI output can contain errors and must be reviewed by the user. Never submit confidential data or treat generated career claims as verified facts.'],
      ['Reporting issues', 'Report inaccurate listings or unsafe behavior to Support so the platform team can review and improve data quality.'],
    ],
  },
};

export default function LegalPage({ type = 'privacy' }) {
  const content = LEGAL_CONTENT[type] || LEGAL_CONTENT.privacy;

  return (
    <div className="single-page-shell">
      <Navbar />
      <main className="legal-main">
        <article className="container legal-container animate-in">
          <Link to="/" className="back-link">
            <ArrowLeft size={16} />
            Back to NEXIQ
          </Link>
          <header className="legal-header">
            <div className="legal-icon" aria-hidden="true">
              <ShieldCheck size={22} />
            </div>
            <span className="auth-shell__badge">{content.eyebrow}</span>
            <h1>{content.title}</h1>
            <p>{content.intro}</p>
          </header>
          <div className="legal-card">
            {content.sections.map(([heading, body]) => (
              <section key={heading}>
                <h2>{heading}</h2>
                <p>{body}</p>
              </section>
            ))}
          </div>
        </article>
      </main>
    </div>
  );
}
