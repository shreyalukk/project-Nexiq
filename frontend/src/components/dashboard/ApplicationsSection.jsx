import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CheckCircle2, Compass, Save, Trash2 } from 'lucide-react';
import { APPLICATION_STATUSES } from '../../utils/formatters';

export default function ApplicationsSection({
  applications,
  loading,
  onUpdateApplication,
  onDeleteApplication,
}) {
  const [filterStatus, setFilterStatus] = useState('all');
  const [draftNotes, setDraftNotes] = useState({});
  const [savedNotice, setSavedNotice] = useState('');

  const filtered = useMemo(() => {
    if (filterStatus === 'all') return applications;
    return applications.filter((a) => a.status === filterStatus);
  }, [applications, filterStatus]);

  const handleSaveNotes = async (app) => {
    const notes = draftNotes[app.opportunityId] ?? app.notes ?? '';
    await onUpdateApplication(app.opportunityId, { status: app.status, notes });
    setSavedNotice(`Saved notes for ${app.opportunity?.title || 'application'}.`);
  };

  return (
    <div className="dash-section">
      <div className="dash-section__head">
        <div>
          <h2>Applied &amp; Tracked Opportunities</h2>
          <p className="muted-text">
            Track every opportunity from Interested through Applied, Assessment, Interview, and
            Offer.
          </p>
        </div>
        <Link to="/opportunities" className="btn btn-secondary btn-sm">
          <Compass size={15} />
          Find Opportunities
        </Link>
      </div>

      <div className="toggle-pill-group">
        <button
          type="button"
          className={`toggle-pill ${filterStatus === 'all' ? 'toggle-pill--active' : ''}`}
          onClick={() => setFilterStatus('all')}
        >
          All ({applications.length})
        </button>
        {APPLICATION_STATUSES.map((st) => {
          const count = applications.filter((a) => a.status === st.value).length;
          return (
            <button
              key={st.value}
              type="button"
              className={`toggle-pill ${filterStatus === st.value ? 'toggle-pill--active' : ''}`}
              onClick={() => setFilterStatus(st.value)}
            >
              {st.label} ({count})
            </button>
          );
        })}
      </div>

      {savedNotice && (
        <div className="feedback-pill">
          <CheckCircle2 size={15} />
          <span>{savedNotice}</span>
        </div>
      )}

      {loading ? (
        <div className="skeleton" style={{ height: 140, borderRadius: 16 }} />
      ) : filtered.length === 0 ? (
        <div className="state-card">
          <div className="state-card__header">
            <span>No tracked applications in this view</span>
          </div>
          <p className="state-card__body">
            Open any opportunity and click &ldquo;Apply Now&rdquo; or &ldquo;Save Tracker
            Status&rdquo; to track progress here.
          </p>
        </div>
      ) : (
        <div className="dash-list">
          {filtered.map((app) => {
            const opp = app.opportunity;
            const currentNotes =
              draftNotes[app.opportunityId] !== undefined
                ? draftNotes[app.opportunityId]
                : app.notes || '';
            return (
              <article key={app.id || app.opportunityId} className="tracker-card">
                <div className="tracker-card__top">
                  <div>
                    <Link
                      to={`/opportunities/${app.opportunityId}`}
                      className="opp-card__title-link"
                    >
                      <h3>{opp?.title || 'Opportunity'}</h3>
                    </Link>
                    <p className="muted-text">
                      {opp?.company || 'Company'} · {opp?.location || 'Not specified'}
                    </p>
                  </div>

                  <div className="tracker-card__controls">
                    <select
                      className="plain-input"
                      aria-label="Application status"
                      value={app.status}
                      onChange={(e) =>
                        onUpdateApplication(app.opportunityId, {
                          status: e.target.value,
                          notes: currentNotes,
                        })
                      }
                    >
                      {APPLICATION_STATUSES.map((st) => (
                        <option key={st.value} value={st.value}>
                          {st.label}
                        </option>
                      ))}
                    </select>
                    <Link
                      to={`/opportunities/${app.opportunityId}`}
                      className="btn btn-ghost-bordered btn-sm"
                    >
                      <ArrowUpRight size={14} />
                    </Link>
                    <button
                      type="button"
                      className="btn btn-ghost-bordered btn-sm"
                      onClick={() => onDeleteApplication(app.opportunityId)}
                      aria-label="Delete application entry"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="tracker-card__notes">
                  <input
                    type="text"
                    className="plain-input"
                    placeholder="Add private notes (interview dates, follow-ups, prep)..."
                    value={currentNotes}
                    onChange={(e) =>
                      setDraftNotes((prev) => ({
                        ...prev,
                        [app.opportunityId]: e.target.value,
                      }))
                    }
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleSaveNotes(app)}
                  >
                    <Save size={14} />
                    Save Notes
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
