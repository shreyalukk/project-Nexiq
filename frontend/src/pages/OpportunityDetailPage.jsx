import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  Phone,
  Wallet,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import {
  fetchApplications,
  fetchOpportunityDetail,
  fetchSavedOpportunities,
  saveOpportunity,
  unsaveOpportunity,
  upsertApplication,
} from '../api/careerApi';
import {
  APPLICATION_STATUSES,
  formatCompensation,
  formatDeadline,
  formatWorkMode,
} from '../utils/formatters';
import { SAMPLE_SOURCE_NAME } from '../data/sampleOpportunities';

export default function OpportunityDetailPage() {
  const { id } = useParams();
  const { user, session } = useAuth();
  const navigate = useNavigate();

  const [opportunity, setOpportunity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [isSaved, setIsSaved] = useState(false);
  const [saveBusy, setSaveBusy] = useState(false);

  const [appStatus, setAppStatus] = useState('');
  const [notes, setNotes] = useState('');
  const [trackBusy, setTrackBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const isSampleOpportunity = opportunity?.sourceName === SAMPLE_SOURCE_NAME;

  const loadDetail = useCallback(
    async (signal) => {
      setLoading(true);
      setError('');
      try {
        const data = await fetchOpportunityDetail(id, signal);
        setOpportunity(data);
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError(err.message || 'Unable to load opportunity details.');
      } finally {
        setLoading(false);
      }
    },
    [id]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadDetail(controller.signal);
    return () => controller.abort();
  }, [loadDetail]);

  useEffect(() => {
    if (!session?.access_token || !id) return;
    const controller = new AbortController();
    Promise.all([
      fetchSavedOpportunities(session.access_token, controller.signal),
      fetchApplications(session.access_token, controller.signal),
    ])
      .then(([savedList, appList]) => {
        setIsSaved((savedList || []).some((s) => s.opportunityId === id));
        const existing = (appList || []).find((a) => a.opportunityId === id);
        if (existing) {
          setAppStatus(existing.status);
          setNotes(existing.notes || '');
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [session?.access_token, id]);

  const handleToggleSave = async () => {
    if (!user || !session?.access_token) {
      navigate('/login', { state: { from: { pathname: `/opportunities/${id}` } } });
      return;
    }
    setSaveBusy(true);
    setFeedback('');
    try {
      if (isSaved) {
        await unsaveOpportunity(session.access_token, id);
        setIsSaved(false);
        setFeedback('Removed from Saved Opportunities.');
      } else {
        await saveOpportunity(session.access_token, id);
        setIsSaved(true);
        setFeedback('Saved to your NEXIQ dashboard.');
      }
    } catch (err) {
      setFeedback(err.message || 'Unable to update saved status.');
    } finally {
      setSaveBusy(false);
    }
  };

  const handleApplyNow = async () => {
    if (opportunity?.applicationUrl) {
      window.open(opportunity.applicationUrl, '_blank', 'noopener,noreferrer');
    }
    if (!user || !session?.access_token) {
      if (!opportunity?.applicationUrl) {
        navigate('/login', { state: { from: { pathname: `/opportunities/${id}` } } });
      }
      return;
    }
    setTrackBusy(true);
    setFeedback('');
    try {
      const updated = await upsertApplication(session.access_token, id, {
        status: 'applied',
        notes,
      });
      setAppStatus(updated.status);
      setFeedback('Marked as Applied in your Application Tracker.');
    } catch (err) {
      setFeedback(err.message || 'Unable to record application.');
    } finally {
      setTrackBusy(false);
    }
  };

  const handleTrackUpdate = async (nextStatus) => {
    if (!user || !session?.access_token) {
      navigate('/login', { state: { from: { pathname: `/opportunities/${id}` } } });
      return;
    }
    setTrackBusy(true);
    setFeedback('');
    try {
      const updated = await upsertApplication(session.access_token, id, {
        status: nextStatus || 'interested',
        notes,
      });
      setAppStatus(updated.status);
      setFeedback(`Application tracker updated to "${updated.status}".`);
    } catch (err) {
      setFeedback(err.message || 'Unable to update application tracker.');
    } finally {
      setTrackBusy(false);
    }
  };

  return (
    <div className="single-page-shell">
      <Navbar />
      <main className="opp-page-main">
        <div className="container detail-container animate-in">
          <Link to="/opportunities" className="back-link">
            <ArrowLeft size={16} />
            Back to Opportunities
          </Link>

          {loading ? (
            <div className="detail-card">
              <div className="skeleton" style={{ height: 32, width: '60%' }} />
              <div className="skeleton" style={{ height: 18, width: '35%' }} />
              <div className="skeleton" style={{ height: 140, width: '100%' }} />
            </div>
          ) : error || !opportunity ? (
            <div className="state-card">
              <div className="state-card__header">
                <AlertCircle size={18} />
                <span>Unable to load opportunity</span>
              </div>
              <p className="state-card__body">{error || 'Opportunity not found.'}</p>
              <Link to="/opportunities" className="btn btn-secondary btn-sm">
                Return to Discovery
              </Link>
            </div>
          ) : (
            <div className="detail-layout">
              <div className="detail-main">
                <section className="detail-card">
                  <div className="opp-card__badges">
                    <span className="opp-badge opp-badge--type">
                      {opportunity.opportunityType === 'internship' ? 'Internship' : 'Job'}
                    </span>
                    {isSampleOpportunity && (
                      <span className="opp-badge opp-badge--sample">Sample</span>
                    )}
                    {opportunity.domain?.name && (
                      <span className="opp-badge opp-badge--domain">
                        {opportunity.domain.name}
                      </span>
                    )}
                    {appStatus && (
                      <span className="opp-badge opp-badge--status">Tracked: {appStatus}</span>
                    )}
                  </div>

                  <h1 className="detail-title">{opportunity.title}</h1>
                  <div className="detail-company">
                    <Building2 size={17} />
                    <span>{opportunity.company}</span>
                  </div>

                  <div className="detail-facts-grid">
                    <div className="detail-fact">
                      <span>Work Mode</span>
                      <strong>
                        <Briefcase size={15} /> {formatWorkMode(opportunity.workMode)}
                      </strong>
                    </div>
                    <div className="detail-fact">
                      <span>Location</span>
                      <strong>
                        <MapPin size={15} /> {opportunity.location || 'Not specified'}
                      </strong>
                    </div>
                    <div className="detail-fact">
                      <span>Salary / Stipend</span>
                      <strong>
                        <Wallet size={15} /> {formatCompensation(opportunity)}
                      </strong>
                    </div>
                    <div className="detail-fact">
                      <span>Duration</span>
                      <strong>
                        <Clock size={15} /> {opportunity.internshipDuration || 'Not specified'}
                      </strong>
                    </div>
                    <div className="detail-fact">
                      <span>Deadline</span>
                      <strong>
                        <Calendar size={15} /> {formatDeadline(opportunity.deadline)}
                      </strong>
                    </div>
                    <div className="detail-fact">
                      <span>Contact Details</span>
                      <strong>
                        <Phone size={15} /> {opportunity.contactDetails || 'Not specified'}
                      </strong>
                    </div>
                  </div>
                </section>

                <section className="detail-card">
                  <h2>About the Company</h2>
                  <p className="detail-copy">
                    {opportunity.companyDescription || 'Not specified'}
                  </p>

                  <h2>Role Description</h2>
                  <p className="detail-copy">{opportunity.description || 'Not specified'}</p>

                  <h2>Responsibilities</h2>
                  {opportunity.responsibilities?.length ? (
                    <ul className="detail-list">
                      {opportunity.responsibilities.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="detail-copy">Not specified</p>
                  )}

                  <h2>Required Skills</h2>
                  {opportunity.skills?.length ? (
                    <div className="chip-group">
                      {opportunity.skills.map((skill) => (
                        <span key={skill} className="info-chip">
                          {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="detail-copy">Not specified</p>
                  )}

                  <h2>Eligibility &amp; Qualifications</h2>
                  <p className="detail-copy">
                    <strong>Eligibility:</strong> {opportunity.eligibility || 'Not specified'}
                  </p>
                  <p className="detail-copy">
                    <strong>Qualifications:</strong>{' '}
                    {opportunity.qualifications || 'Not specified'}
                  </p>
                </section>
              </div>

              <aside className="detail-sidebar">
                <div className="detail-card">
                  <h2>Actions</h2>
                  {isSampleOpportunity && (
                    <p className="sample-listing-notice" role="note">
                      Demo listing only. This is not a real vacancy and cannot be applied to.
                    </p>
                  )}
                  <div className="detail-actions-stack">
                    <button
                      type="button"
                      className="btn btn-primary btn-lg"
                      onClick={handleApplyNow}
                      disabled={trackBusy || isSampleOpportunity}
                    >
                      {trackBusy ? (
                        <Loader2 size={17} className="spin" />
                      ) : (
                        <ExternalLink size={17} />
                      )}
                      {isSampleOpportunity ? 'Sample Only' : 'Apply Now'}
                    </button>

                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={handleToggleSave}
                      disabled={saveBusy}
                    >
                      <Bookmark size={16} fill={isSaved ? 'currentColor' : 'none'} />
                      {isSaved ? 'Saved Opportunity' : 'Save Opportunity'}
                    </button>
                  </div>

                  <div className="detail-link-box">
                    <span>Application Link</span>
                    {opportunity.applicationUrl ? (
                      <a
                        href={opportunity.applicationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="form-link"
                      >
                        {opportunity.applicationUrl}
                      </a>
                    ) : (
                      <p className="muted-text">Not specified</p>
                    )}
                  </div>

                  {feedback && (
                    <div className="feedback-pill">
                      <CheckCircle2 size={15} />
                      <span>{feedback}</span>
                    </div>
                  )}
                </div>

                <div className="detail-card">
                  <h2>Application Tracker</h2>
                  <p className="muted-text">
                    Track your status and private preparation notes for this opportunity.
                  </p>

                  <div className="form-field">
                    <label htmlFor="tracker-status">Status</label>
                    <select
                      id="tracker-status"
                      className="plain-input"
                      value={appStatus || 'interested'}
                      onChange={(e) => setAppStatus(e.target.value)}
                    >
                      {APPLICATION_STATUSES.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-field">
                    <label htmlFor="tracker-notes">Private Notes</label>
                    <textarea
                      id="tracker-notes"
                      rows={3}
                      className="plain-input"
                      placeholder="Referral info, interview date, preparation notes..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>

                  <button
                    type="button"
                    className="btn btn-ghost-bordered"
                    onClick={() => handleTrackUpdate(appStatus || 'interested')}
                    disabled={trackBusy}
                  >
                    {user ? 'Save Tracker Status' : 'Log In to Track'}
                  </button>
                </div>
              </aside>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
