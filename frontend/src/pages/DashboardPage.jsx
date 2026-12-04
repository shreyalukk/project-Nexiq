import { Link, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Compass,
  Edit3,
  FileText,
  Gauge,
  GraduationCap,
  Layers,
  LogOut,
  MapPin,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate('/', { replace: true });
  };

  const completion = profile?.profileCompletion ?? 0;

  return (
    <div className="single-page-shell">
      <Navbar />
      <main className="dashboard-main">
        <div className="container dashboard-container animate-in">
          <div className="dashboard-hero">
            <div>
              <span className="auth-shell__badge">NEXIQ Workspace</span>
              <h1>Welcome, {profile?.fullName || user?.email}</h1>
              <p className="auth-shell__desc">
                Your authenticated profile, skills, and domain preferences are synced with
                PostgreSQL.
              </p>
            </div>
            <div className="dashboard-hero__actions">
              <Link to="/onboarding" className="btn btn-secondary">
                <Edit3 size={16} />
                Edit Preferences
              </Link>
              <button type="button" className="btn btn-ghost-bordered" onClick={handleLogout}>
                <LogOut size={16} />
                Log Out
              </button>
            </div>
          </div>

          <div className="dashboard-grid">
            <section className="dashboard-card">
              <div className="dashboard-card__head">
                <UserCheck size={18} />
                <h2>Profile Overview</h2>
                <span className="completion-badge">{completion}% Complete</span>
              </div>

              <div className="completion-bar" aria-label={`Profile completion ${completion}%`}>
                <div className="completion-bar__fill" style={{ width: `${completion}%` }} />
              </div>

              <dl className="profile-dl">
                <div>
                  <dt>Email</dt>
                  <dd>{profile?.email || user?.email}</dd>
                </div>
                <div>
                  <dt>Education</dt>
                  <dd>
                    <GraduationCap size={14} />{' '}
                    {[profile?.degree, profile?.branch, profile?.college]
                      .filter(Boolean)
                      .join(' · ') || 'Not specified'}
                  </dd>
                </div>
                <div>
                  <dt>Work Mode &amp; Focus</dt>
                  <dd>
                    <Briefcase size={14} />{' '}
                    {(profile?.preferredWorkMode || 'Not specified').toUpperCase()} ·{' '}
                    {profile?.preferredOpportunityType || 'both'}
                  </dd>
                </div>
                <div>
                  <dt>Location</dt>
                  <dd>
                    <MapPin size={14} />{' '}
                    {[profile?.location, profile?.country].filter(Boolean).join(', ') ||
                      'Not specified'}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="dashboard-card">
              <div className="dashboard-card__head">
                <Layers size={18} />
                <h2>Interested Domains &amp; Skills</h2>
              </div>

              <div className="dashboard-subsection">
                <h3>Domains</h3>
                <div className="chip-group">
                  {profile?.domains?.length ? (
                    profile.domains.map((d) => (
                      <span key={d.id} className="info-chip">
                        {d.name}
                      </span>
                    ))
                  ) : (
                    <span className="muted-text">No domains selected yet.</span>
                  )}
                </div>
              </div>

              <div className="dashboard-subsection">
                <h3>Skills</h3>
                <div className="chip-group">
                  {profile?.skills?.length ? (
                    profile.skills.map((skill) => (
                      <span key={skill} className="info-chip info-chip--soft">
                        {skill}
                      </span>
                    ))
                  ) : (
                    <span className="muted-text">No skills added yet.</span>
                  )}
                </div>
              </div>
            </section>
          </div>

          <section className="dashboard-modules">
            <h2>Upcoming Platform Modules</h2>
            <div className="module-grid">
              <div className="module-card">
                <Compass size={18} />
                <h3>Opportunity Discovery</h3>
                <p>Phase 3: Filtered internship &amp; job feeds matched to your domains.</p>
              </div>
              <div className="module-card">
                <FileText size={18} />
                <h3>ATS Resume Builder</h3>
                <p>Phase 6: Structured templates, live preview, and PDF download.</p>
              </div>
              <div className="module-card">
                <Gauge size={18} />
                <h3>Skill Assessment</h3>
                <p>Phase 7: Target-role skill gap scores and project recommendations.</p>
              </div>
              <div className="module-card">
                <Sparkles size={18} />
                <h3>AI Career Assistant</h3>
                <p>Phase 8: Secure backend-connected career &amp; interview copilot.</p>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
