import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Bookmark,
  Bot,
  Briefcase,
  Compass,
  FileText,
  Gauge,
  LayoutDashboard,
  LogOut,
  Settings,
  User,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import {
  deleteApplication,
  fetchApplications,
  fetchOpportunities,
  fetchSavedOpportunities,
  unsaveOpportunity,
  upsertApplication,
} from '../api/careerApi';
import ProfileSection from '../components/dashboard/ProfileSection';
import SavedSection from '../components/dashboard/SavedSection';
import ApplicationsSection from '../components/dashboard/ApplicationsSection';
import ResumeBuilderSection from '../components/dashboard/ResumeBuilderSection';
import SkillAssessmentSection from '../components/dashboard/SkillAssessmentSection';
import AiAssistantSection from '../components/dashboard/AiAssistantSection';
import SettingsAndAdminSection from '../components/dashboard/SettingsAndAdminSection';
import OpportunityCard from '../components/OpportunityCard';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'profile', label: 'About Me / My Profile', icon: User },
  { id: 'saved', label: 'Saved Opportunities', icon: Bookmark },
  { id: 'applied', label: 'Applied Opportunities', icon: Briefcase },
  { id: 'resume', label: 'Resume Builder', icon: FileText },
  { id: 'skills', label: 'Skill Assessment', icon: Gauge },
  { id: 'ai', label: 'AI Career Assistant', icon: Bot },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function DashboardPage() {
  const { user, session, profile, refreshProfile, signOut } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = searchParams.get('tab') || 'overview';
  const [activeTab, setActiveTab] = useState(
    TABS.some((t) => t.id === initialTab) ? initialTab : 'overview'
  );

  const [savedList, setSavedList] = useState([]);
  const [applications, setApplications] = useState([]);
  const [recommended, setRecommended] = useState([]);
  const [dataLoading, setDataLoading] = useState(true);

  const selectTab = (tabId) => {
    setActiveTab(tabId);
    setSearchParams({ tab: tabId });
  };

  const loadDashboardData = useCallback(async () => {
    if (!session?.access_token) return;
    setDataLoading(true);
    try {
      const domainIds = profile?.domains?.map((d) => d.id) || [];
      const [savedRes, appsRes, oppsRes] = await Promise.all([
        fetchSavedOpportunities(session.access_token),
        fetchApplications(session.access_token),
        fetchOpportunities({
          type: profile?.preferredOpportunityType === 'both' ? 'all' : profile?.preferredOpportunityType,
          domainIds,
          size: 3,
        }),
      ]);
      setSavedList(Array.isArray(savedRes) ? savedRes : []);
      setApplications(Array.isArray(appsRes) ? appsRes : []);
      setRecommended(oppsRes?.items || []);
    } catch {
      // Non-blocking partial loads
    } finally {
      setDataLoading(false);
    }
  }, [session?.access_token, profile?.domains, profile?.preferredOpportunityType]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleUnsave = async (opportunityId) => {
    await unsaveOpportunity(session.access_token, opportunityId);
    setSavedList((prev) => prev.filter((item) => item.opportunityId !== opportunityId));
  };

  const handleMarkInterested = async (opportunityId) => {
    const updated = await upsertApplication(session.access_token, opportunityId, {
      status: 'interested',
      notes: '',
    });
    setApplications((prev) => {
      const exists = prev.some((a) => a.opportunityId === opportunityId);
      return exists
        ? prev.map((a) => (a.opportunityId === opportunityId ? updated : a))
        : [updated, ...prev];
    });
    selectTab('applied');
  };

  const handleUpdateApplication = async (opportunityId, payload) => {
    const updated = await upsertApplication(session.access_token, opportunityId, payload);
    setApplications((prev) =>
      prev.map((a) => (a.opportunityId === opportunityId ? updated : a))
    );
  };

  const handleDeleteApplication = async (opportunityId) => {
    await deleteApplication(session.access_token, opportunityId);
    setApplications((prev) => prev.filter((a) => a.opportunityId !== opportunityId));
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/', { replace: true });
  };

  const token = session?.access_token || '';
  const completion = profile?.profileCompletion ?? 0;

  return (
    <div className="single-page-shell">
      <Navbar />
      <main className="dashboard-shell">
        <div className="container dashboard-layout">
          {/* Sidebar */}
          <aside className="dash-sidebar" aria-label="Dashboard Sections">
            <div className="dash-sidebar__user">
              <div className="profile-avatar-fallback profile-avatar-fallback--sm">
                {(profile?.fullName || user?.email || 'N')[0].toUpperCase()}
              </div>
              <div className="dash-sidebar__user-meta">
                <strong>{profile?.fullName || 'NEXIQ Member'}</strong>
                <span>{profile?.email || user?.email}</span>
              </div>
            </div>

            <nav className="dash-nav">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    className={`dash-nav__item ${
                      activeTab === tab.id ? 'dash-nav__item--active' : ''
                    }`}
                    onClick={() => selectTab(tab.id)}
                  >
                    <Icon size={17} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}

              <button
                type="button"
                className="dash-nav__item dash-nav__item--logout"
                onClick={handleLogout}
              >
                <LogOut size={17} />
                <span>Logout</span>
              </button>
            </nav>
          </aside>

          {/* Main Content */}
          <section className="dash-content animate-in">
            {activeTab === 'overview' && (
              <div className="dash-section">
                <div className="dash-section__head">
                  <div>
                    <span className="auth-shell__badge">Dashboard Overview</span>
                    <h1>Welcome back, {profile?.fullName || user?.email}</h1>
                    <p className="muted-text">
                      Track your opportunities, skill readiness, and resumes from one workspace.
                    </p>
                  </div>
                  <Link to="/opportunities" className="btn btn-primary btn-sm">
                    <Compass size={15} />
                    Explore Opportunities
                  </Link>
                </div>

                <div className="overview-metrics-grid">
                  <div className="stat-tile">
                    <span className="stat-tile__label">Profile Completion</span>
                    <strong className="stat-tile__value">{completion}%</strong>
                  </div>
                  <div className="stat-tile">
                    <span className="stat-tile__label">Saved Roles</span>
                    <strong className="stat-tile__value">{savedList.length}</strong>
                  </div>
                  <div className="stat-tile">
                    <span className="stat-tile__label">Tracked Applications</span>
                    <strong className="stat-tile__value">{applications.length}</strong>
                  </div>
                  <div className="stat-tile">
                    <span className="stat-tile__label">Selected Domains</span>
                    <strong className="stat-tile__value">{profile?.domains?.length || 0}</strong>
                  </div>
                </div>

                <div className="dashboard-grid">
                  <div className="dashboard-card">
                    <h3>Your Career Profile</h3>
                    <p className="muted-text">
                      {[profile?.degree, profile?.branch, profile?.college]
                        .filter(Boolean)
                        .join(' · ') || 'Complete your education profile'}
                    </p>
                    <div className="chip-group">
                      {profile?.skills?.slice(0, 6).map((s) => (
                        <span key={s} className="info-chip info-chip--soft">
                          {s}
                        </span>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost-bordered btn-sm"
                      onClick={() => selectTab('profile')}
                    >
                      View / Edit Profile
                    </button>
                  </div>

                  <div className="dashboard-card">
                    <h3>Quick Tools</h3>
                    <div className="quick-tools-grid">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => selectTab('resume')}
                      >
                        <FileText size={15} /> Open Resume Builder
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => selectTab('skills')}
                      >
                        <Gauge size={15} /> Run Skill Assessment
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => selectTab('ai')}
                      >
                        <Bot size={15} /> Ask AI Assistant
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost-bordered btn-sm"
                        onClick={() => selectTab('applied')}
                      >
                        <Briefcase size={15} /> Application Tracker
                      </button>
                    </div>
                  </div>
                </div>

                <div className="dash-section__head" style={{ marginTop: 8 }}>
                  <h2>Matched Opportunities</h2>
                  <Link to="/opportunities" className="form-link">
                    See all opportunities
                  </Link>
                </div>

                {dataLoading ? (
                  <div className="skeleton" style={{ height: 140, borderRadius: 16 }} />
                ) : recommended.length > 0 ? (
                  <div className="opp-grid">
                    {recommended.map((opp) => (
                      <OpportunityCard key={opp.id} opportunity={opp} />
                    ))}
                  </div>
                ) : (
                  <div className="state-card">
                    <p className="state-card__body">
                      Browse all opportunities to discover internships and jobs across every
                      domain.
                    </p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'profile' && (
              <ProfileSection
                profile={profile}
                token={token}
                onProfileUpdated={() => refreshProfile()}
              />
            )}

            {activeTab === 'saved' && (
              <SavedSection
                savedList={savedList}
                loading={dataLoading}
                onUnsave={handleUnsave}
                onMarkInterested={handleMarkInterested}
              />
            )}

            {activeTab === 'applied' && (
              <ApplicationsSection
                applications={applications}
                loading={dataLoading}
                onUpdateApplication={handleUpdateApplication}
                onDeleteApplication={handleDeleteApplication}
              />
            )}

            {activeTab === 'resume' && (
              <ResumeBuilderSection token={token} profile={profile} />
            )}

            {activeTab === 'skills' && (
              <SkillAssessmentSection token={token} profile={profile} />
            )}

            {activeTab === 'ai' && <AiAssistantSection token={token} />}

            {activeTab === 'settings' && (
              <SettingsAndAdminSection
                token={token}
                profile={profile}
                onProfileUpdated={() => refreshProfile()}
              />
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
