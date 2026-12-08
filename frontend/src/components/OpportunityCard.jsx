import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  MapPin,
  Wallet,
} from 'lucide-react';
import { formatCompensation, formatDeadline, formatWorkMode } from '../utils/formatters';
import { SAMPLE_SOURCE_NAME } from '../data/sampleOpportunities';

export default function OpportunityCard({
  opportunity,
  isSaved = false,
  applicationStatus = null,
  onToggleSave = null,
  savingId = null,
}) {
  const isBusy = savingId === opportunity.id;

  return (
    <article className="opp-card">
      <div className="opp-card__top">
        <div className="opp-card__badges">
          <span className="opp-badge opp-badge--type">
            {opportunity.opportunityType === 'internship' ? 'Internship' : 'Job'}
          </span>
          {opportunity.domain?.name && (
            <span className="opp-badge opp-badge--domain">{opportunity.domain.name}</span>
          )}
          {opportunity.sourceName === SAMPLE_SOURCE_NAME && (
            <span className="opp-badge opp-badge--sample">Sample</span>
          )}
          {applicationStatus && (
            <span className="opp-badge opp-badge--status">{applicationStatus}</span>
          )}
        </div>

        {onToggleSave && (
          <button
            type="button"
            className={`save-icon-btn ${isSaved ? 'save-icon-btn--active' : ''}`}
            onClick={() => onToggleSave(opportunity.id, isSaved)}
            disabled={isBusy}
            aria-label={isSaved ? 'Remove from saved opportunities' : 'Save opportunity'}
            title={isSaved ? 'Saved' : 'Save opportunity'}
          >
            <Bookmark size={16} fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        )}
      </div>

      <div className="opp-card__body">
        <Link to={`/opportunities/${opportunity.id}`} className="opp-card__title-link">
          <h3 className="opp-card__title">{opportunity.title}</h3>
        </Link>
        <div className="opp-card__company">
          <Building2 size={15} />
          <span>{opportunity.company}</span>
        </div>
      </div>

      <div className="opp-card__meta">
        <span>
          <Briefcase size={14} />
          {formatWorkMode(opportunity.workMode)}
        </span>
        <span>
          <MapPin size={14} />
          {opportunity.location || 'Not specified'}
        </span>
        <span>
          <Wallet size={14} />
          {formatCompensation(opportunity)}
        </span>
        <span>
          <Calendar size={14} />
          Deadline: {formatDeadline(opportunity.deadline)}
        </span>
      </div>

      <div className="opp-card__skills">
        {opportunity.skills?.length ? (
          opportunity.skills.slice(0, 5).map((skill) => (
            <span key={skill} className="opp-skill-tag">
              {skill}
            </span>
          ))
        ) : (
          <span className="opp-skill-tag">Skills: Not specified</span>
        )}
      </div>

      <div className="opp-card__footer">
        <Link to={`/opportunities/${opportunity.id}`} className="btn btn-primary btn-sm">
          View Details
          <ArrowUpRight size={15} />
        </Link>
      </div>
    </article>
  );
}
