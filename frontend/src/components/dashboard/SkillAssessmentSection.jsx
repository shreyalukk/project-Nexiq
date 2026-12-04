import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calculator,
  CheckCircle2,
  Gauge,
  HelpCircle,
  Loader2,
  Sparkles,
} from 'lucide-react';
import {
  evaluateSkillAssessment,
  fetchSkillAssessments,
  fetchSkillRoles,
} from '../../api/careerApi';

const LEVEL_LABELS = {
  0: 'Not learned',
  1: 'Aware',
  2: 'Beginner',
  3: 'Intermediate',
  4: 'Proficient',
  5: 'Advanced',
};

export default function SkillAssessmentSection({ token, profile }) {
  const [roles, setRoles] = useState([]);
  const [history, setHistory] = useState([]);
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [ratings, setRatings] = useState({});
  const [latestResult, setLatestResult] = useState(null);

  const [loading, setLoading] = useState(true);
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState('');

  const selectedRole = useMemo(
    () => roles.find((r) => r.roleId === selectedRoleId) || null,
    [roles, selectedRoleId]
  );

  const initializeRatingsForRole = useCallback(
    (role) => {
      if (!role) return;
      const profileSkillsLower = new Set(
        (profile?.skills || []).map((s) => s.trim().toLowerCase())
      );
      const next = {};
      role.skills.forEach((req) => {
        next[req.skill] = profileSkillsLower.has(req.skill.toLowerCase()) ? 3 : 0;
      });
      setRatings(next);
    },
    [profile?.skills]
  );

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    Promise.all([
      fetchSkillRoles(token, controller.signal),
      fetchSkillAssessments(token, controller.signal),
    ])
      .then(([roleList, histList]) => {
        const validRoles = Array.isArray(roleList) ? roleList : [];
        setRoles(validRoles);
        setHistory(Array.isArray(histList) ? histList : []);
        if (validRoles.length > 0) {
          setSelectedRoleId(validRoles[0].roleId);
          initializeRatingsForRole(validRoles[0]);
        }
        if (histList?.length > 0) {
          setLatestResult(histList[0]);
        }
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err.message || 'Unable to load skill assessment tools.');
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [token, initializeRatingsForRole]);

  const handleRoleChange = (roleId) => {
    setSelectedRoleId(roleId);
    const found = roles.find((r) => r.roleId === roleId);
    if (found) initializeRatingsForRole(found);
  };

  const handleEvaluate = async () => {
    if (!selectedRole) return;
    setError('');
    setEvaluating(true);
    try {
      const evaluated = await evaluateSkillAssessment(token, {
        targetRole: selectedRole.roleId,
        skillRatings: ratings,
      });
      setLatestResult(evaluated);
      setHistory((prev) => [evaluated, ...prev.slice(0, 9)]);
    } catch (err) {
      setError(err.message || 'Unable to evaluate skill assessment.');
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="dash-section">
      <div className="dash-section__head">
        <div>
          <h2>Skill Assessment &amp; Gap Analysis</h2>
          <p className="muted-text">
            Select a target role, rate your proficiency from 0–5, and inspect missing skills and
            project suggestions.
          </p>
        </div>
      </div>

      {error && (
        <div className="form-alert form-alert--error">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="skeleton" style={{ height: 220, borderRadius: 18 }} />
      ) : (
        <div className="skill-layout">
          <div className="dashboard-card">
            <div className="form-field">
              <label htmlFor="target-role-select">Target Career Role</label>
              <select
                id="target-role-select"
                className="plain-input"
                value={selectedRoleId}
                onChange={(e) => handleRoleChange(e.target.value)}
              >
                {roles.map((r) => (
                  <option key={r.roleId} value={r.roleId}>
                    {r.title} ({r.domain})
                  </option>
                ))}
              </select>
            </div>

            {selectedRole && (
              <>
                <p className="muted-text">{selectedRole.summary}</p>
                <div className="skill-rating-list">
                  {selectedRole.skills.map((req) => {
                    const current = ratings[req.skill] ?? 0;
                    return (
                      <div key={req.skill} className="skill-rating-row">
                        <div className="skill-rating-row__head">
                          <strong>{req.skill}</strong>
                          <span className="opp-badge opp-badge--domain">
                            {req.tier} (Target {req.targetLevel}/5)
                          </span>
                        </div>
                        <div className="skill-level-pills">
                          {[0, 1, 2, 3, 4, 5].map((lvl) => (
                            <button
                              key={lvl}
                              type="button"
                              className={`level-pill ${current === lvl ? 'level-pill--active' : ''}`}
                              onClick={() =>
                                setRatings((prev) => ({ ...prev, [req.skill]: lvl }))
                              }
                            >
                              {lvl}
                            </button>
                          ))}
                          <span className="muted-text" style={{ marginLeft: 6 }}>
                            {LEVEL_LABELS[current]}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleEvaluate}
                  disabled={evaluating}
                >
                  {evaluating ? <Loader2 size={16} className="spin" /> : <Gauge size={16} />}
                  Evaluate Readiness &amp; Save
                </button>
              </>
            )}

            <div className="formula-box">
              <div className="formula-box__head">
                <Calculator size={16} />
                <strong>How Ratings Are Calculated</strong>
              </div>
              <p className="muted-text">
                {selectedRole?.formulaExplanation ||
                  'Readiness Score = round((Earned Weighted Points / Total Role Points) * 100).'}
              </p>
            </div>
          </div>

          <div className="skill-results-col">
            {latestResult ? (
              <div className="dashboard-card">
                <div className="dashboard-card__head">
                  <Sparkles size={18} />
                  <h3>{latestResult.targetRole} Readiness</h3>
                  <span className="completion-badge">{latestResult.readinessScore}%</span>
                </div>

                <div className="completion-bar">
                  <div
                    className="completion-bar__fill"
                    style={{ width: `${latestResult.readinessScore}%` }}
                  />
                </div>

                <div className="dashboard-subsection">
                  <h4>Matched Skills</h4>
                  <div className="chip-group">
                    {latestResult.matchedSkills?.length ? (
                      latestResult.matchedSkills.map((s) => (
                        <span key={s} className="info-chip">
                          <CheckCircle2 size={12} style={{ marginRight: 5 }} />
                          {s}
                        </span>
                      ))
                    ) : (
                      <span className="muted-text">No target-level matches yet.</span>
                    )}
                  </div>
                </div>

                <div className="dashboard-subsection">
                  <h4>Missing Skills (Rated 0)</h4>
                  <div className="chip-group">
                    {latestResult.missingSkills?.length ? (
                      latestResult.missingSkills.map((s) => (
                        <span key={s} className="info-chip info-chip--soft">
                          {s}
                        </span>
                      ))
                    ) : (
                      <span className="muted-text">No completely missing skills.</span>
                    )}
                  </div>
                </div>

                <div className="dashboard-subsection">
                  <h4>Recommended Skills to Learn Next</h4>
                  <div className="chip-group">
                    {latestResult.recommendedSkills?.length ? (
                      latestResult.recommendedSkills.map((s) => (
                        <span key={s} className="opp-badge opp-badge--status">
                          {s}
                        </span>
                      ))
                    ) : (
                      <span className="muted-text">All role benchmarks met!</span>
                    )}
                  </div>
                </div>

                <div className="dashboard-subsection">
                  <h4>Suggested Portfolio Projects</h4>
                  <div className="projects-suggest-list">
                    {latestResult.projectSuggestions?.map((proj, idx) => (
                      <div key={idx} className="project-suggest-card">
                        <strong>{proj.title}</strong>
                        <p className="muted-text">{proj.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="state-card">
                <div className="state-card__header">
                  <HelpCircle size={18} />
                  <span>No assessment evaluated yet</span>
                </div>
                <p className="state-card__body">
                  Select a target role and click &ldquo;Evaluate Readiness &amp; Save&rdquo; to see
                  your breakdown.
                </p>
              </div>
            )}

            {history.length > 0 && (
              <div className="dashboard-card">
                <h3>Recent Assessments</h3>
                <div className="history-list">
                  {history.slice(0, 5).map((item, idx) => (
                    <button
                      key={item.id || idx}
                      type="button"
                      className="history-item"
                      onClick={() => setLatestResult(item)}
                    >
                      <span>{item.targetRole}</span>
                      <strong>{item.readinessScore}%</strong>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
