import { Link } from 'react-router-dom';
import { ArrowUpRight, BookmarkX, Compass, Send } from 'lucide-react';
import { formatCompensation, formatWorkMode } from '../../utils/formatters';

export default function SavedSection({
  savedList,
  loading,
  onUnsave,
  onMarkInterested,
}) {
  return (
    <div className="dash-section">
      <div className="dash-section__head">
        <div>
          <h2>Saved Opportunities</h2>
          <p className="muted-text">
            Opportunities you bookmarked for review and preparation.
          </p>
        </div>
        <Link to="/opportunities" className="btn btn-secondary btn-sm">
          <Compass size={15} />
          Discover More
        </Link>
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: 140, borderRadius: 16 }} />
      ) : savedList.length === 0 ? (
        <div className="state-card">
          <div className="state-card__header">
            <span>No saved opportunities yet</span>
          </div>
          <p className="state-card__body">
            Browse internships and jobs and bookmark roles to compare eligibility and skills.
          </p>
          <Link to="/opportunities" className="btn btn-primary btn-sm">
            Browse Opportunities
          </Link>
        </div>
      ) : (
        <div className="dash-list">
          {savedList.map((item) => {
            const opp = item.opportunity;
            if (!opp) return null;
            return (
              <article key={item.id || item.opportunityId} className="dash-row-card">
                <div className="dash-row-card__info">
                  <div className="opp-card__badges">
                    <span className="opp-badge opp-badge--type">
                      {opp.opportunityType === 'internship' ? 'Internship' : 'Job'}
                    </span>
                    {opp.domain?.name && (
                      <span className="opp-badge opp-badge--domain">{opp.domain.name}</span>
                    )}
                  </div>
                  <Link to={`/opportunities/${opp.id}`} className="opp-card__title-link">
                    <h3>{opp.title}</h3>
                  </Link>
                  <p className="muted-text">
                    {opp.company} · {formatWorkMode(opp.workMode)} ·{' '}
                    {opp.location || 'Not specified'} · {formatCompensation(opp)}
                  </p>
                </div>
                <div className="dash-row-card__actions">
                  <button
                    type="button"
                    className="btn btn-ghost-bordered btn-sm"
                    onClick={() => onMarkInterested(opp.id)}
                  >
                    <Send size={14} />
                    Track
                  </button>
                  <Link to={`/opportunities/${opp.id}`} className="btn btn-primary btn-sm">
                    Details
                    <ArrowUpRight size={14} />
                  </Link>
                  <button
                    type="button"
                    className="btn btn-ghost-bordered btn-sm"
                    onClick={() => onUnsave(opp.id)}
                    aria-label="Remove saved opportunity"
                  >
                    <BookmarkX size={15} />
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
