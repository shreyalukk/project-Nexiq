import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  Briefcase,
  FileText,
  Gauge,
  LayoutDashboard,
  LogOut,
  Sparkles,
  User,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import ProfileSection from '../components/dashboard/ProfileSection';
import SavedSection from '../components/dashboard/SavedSection';
import ApplicationsSection from '../components/dashboard/ApplicationsSection';
import ResumeBuilderSection from '../components/dashboard/ResumeBuilderSection';
import SkillAssessmentSection from '../components/dashboard/SkillAssessmentSection';
import AiAssistantSection from '../components/dashboard/AiAssistantSection';
import {
  deleteApplication,
  fetchApplications,
  fetchSavedOpportunities,
  unsaveOpportunity,
  upsertApplication,
} from '../api/careerApi';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'profile', label: 'My Profile', icon: User },
  { id: 'saved', label: 'Saved', icon: Bookmark },
  { id: 'applications', label: 'Applied', icon: Briefcase },
  { id: 'resume', label: 'Resume', icon: FileText },
  { id: 'skills', label: 'Skill Insights', icon: Gauge },
  { id: 'ai', label: 'AI Assistant', icon: Sparkles },
];

export default function DashboardPage() {
  const { user, profile, session, signOut, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [savedList, setSavedList] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const token = session?.access_token;

  const loadTrackerData = useCallback(async () => {
    if (!token) return;
    const controller = new AbortController();
    setLoadingData(true);
    try {
      const [saved, tracked] = await Promise.all([
        fetchSavedOpportunities(token, controller.signal),
        fetchApplications(token, controller.signal),
      ]);
      setSavedList(Array.isArray(saved) ? saved : []);
      setApplications(Array.isArray(tracked) ? tracked : []);
    } finally {
      setLoadingData(false);
    }
  }, [token]);

  useEffect(() => {
    loadTrackerData();
  }, [loadTrackerData]);

  const handleLogout = async () => {
    await signOut();
    navigate('/', { replace: true });
  };

  const handleUnsave = async (opportunityId) => {
    await unsaveOpportunity(token, opportunityId);
    setSavedList((prev) => prev.filter((item) => item.opportunityId !== opportunityId));
  };

  const handleMarkInterested = async (opportunityId) => {
    const updated = await upsertApplication(token, opportunityId, {
      status: 'interested',
      notes: '',
    });
    setApplications((prev) => {
      const existing = prev.find((item) => item.opportunityId === opportunityId);
      return existing
        ? prev.map((item) => (item.opportunityId === opportunityId ? updated : item))
        : [updated, ...prev];
    });
  };

  const handleUpdateApplication = async (opportunityId, payload) => {
    const updated = await upsertApplication(token, opportunityId, payload);
    setApplications((prev) =>
      prev.map((item) => (item.opportunityId === opportunityId ? updated : item))
    );
  };

  const handleDeleteApplication = async (opportunityId) => {
    await deleteApplication(token, opportunityId);
    setApplications((prev) => prev.filter((item) => item.opportunityId !== opportunityId));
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
                Manage your career profile, opportunities, resume, skills, and assistant in one place.
              </p>
            </div>
            <div className="dashboard-hero__actions">
              <Link to="/opportunities" className="btn btn-primary">
                <Briefcase size={16} />
                Discover
              </Link>
              <button type="button" className="btn btn-ghost-bordered" onClick={handleLogout}>
                <LogOut size={16} />
                Log Out
              </button>
            </div>
          </div>

          <nav className="dashboard-tabs" aria-label="Dashboard sections">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  className={activeTab === tab.id ? 'dashboard-tab dashboard-tab--active' : 'dashboard-tab'}
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={activeTab === tab.id ? 'page' : undefined}
                >
                  <Icon size={16} />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {activeTab === 'overview' && (
            <div className="dashboard-overview">
              <section className="dashboard-card">
                <div className="dashboard-card__head">
                  <User size={18} />
                  <h2>Profile Overview</h2>
                  <span className="completion-badge">{completion}% Complete</span>
                </div>
                <div className="completion-bar">
                  <div className="completion-bar__fill" style={{ width: `${completion}%` }} />
                </div>
                <div className="quick-stats">
                  <button type="button" onClick={() => setActiveTab('saved')}>
                    <strong>{savedList.length}</strong>
                    <span>Saved opportunities</span>
                  </button>
                  <button type="button" onClick={() => setActiveTab('applications')}>
                    <strong>{applications.length}</strong>
                    <span>Tracked applications</span>
                  </button>
                  <button type="button" onClick={() => setActiveTab('resume')}>
                    <strong>ATS</strong>
                    <span>Resume builder</span>
                  </button>
                </div>
              </section>

              <section className="dashboard-card">
                <div className="dashboard-card__head">
                  <Gauge size={18} />
                  <h2>Career Readiness</h2>
                </div>
                <div className="module-grid">
                  <button type="button" className="module-card" onClick={() => setActiveTab('skills')}>
                    <Gauge size={18} />
                    <h3>Skill Assessment</h3>
                    <p>Benchmark your target role and identify the next skills to learn.</p>
                  </button>
                  <button type="button" className="module-card" onClick={() => setActiveTab('ai')}>
                    <Sparkles size={18} />
                    <h3>AI Career Assistant</h3>
                    <p>Prepare resumes, interviews, job descriptions, and project plans.</p>
                  </button>
                  <button type="button" className="module-card" onClick={() => setActiveTab('profile')}>
                    <User size={18} />
                    <h3>Profile &amp; Preferences</h3>
                    <p>Update your education, domains, skills, location, and work mode.</p>
                  </button>
                </div>
              </section>
            </div>
          )}

          {activeTab === 'profile' && (
            <ProfileSection profile={profile} token={token} onProfileUpdated={refreshProfile} />
          )}
          {activeTab === 'saved' && (
            <SavedSection
              savedList={savedList}
              loading={loadingData}
              onUnsave={handleUnsave}
              onMarkInterested={handleMarkInterested}
            />
          )}
          {activeTab === 'applications' && (
            <ApplicationsSection
              applications={applications}
              loading={loadingData}
              onUpdateApplication={handleUpdateApplication}
              onDeleteApplication={handleDeleteApplication}
            />
          )}
          {activeTab === 'resume' && <ResumeBuilderSection token={token} profile={profile} />}
          {activeTab === 'skills' && <SkillAssessmentSection token={token} profile={profile} />}
          {activeTab === 'ai' && <AiAssistantSection token={token} />}
        </div>
      </main>
    </div>
  );
}
