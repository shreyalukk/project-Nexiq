import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Check,
  GraduationCap,
  Layers,
  Loader2,
  MapPin,
  Plus,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { fetchPublicDomains } from '../api/publicApi';

const SUGGESTED_SKILLS = [
  'Java',
  'Spring Boot',
  'React',
  'JavaScript',
  'Python',
  'SQL',
  'PostgreSQL',
  'Machine Learning',
  'Docker',
  'Git',
  'Figma',
  'REST APIs',
];

const WORK_MODES = [
  { value: 'remote', label: 'Remote' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'onsite', label: 'On-site' },
  { value: 'any', label: 'Open to Any' },
];

const OPPORTUNITY_TYPES = [
  { value: 'internship', label: 'Internships' },
  { value: 'job', label: 'Jobs' },
  { value: 'both', label: 'Both Internships & Jobs' },
];

export default function OnboardingPage() {
  const { user, profile, saveOnboarding } = useAuth();
  const navigate = useNavigate();

  const [domains, setDomains] = useState([]);
  const [domainsLoading, setDomainsLoading] = useState(true);
  const [domainsError, setDomainsError] = useState('');

  const [fullName, setFullName] = useState('');
  const [college, setCollege] = useState('');
  const [degree, setDegree] = useState('');
  const [branch, setBranch] = useState('');
  const [currentYearOfStudy, setCurrentYearOfStudy] = useState('');
  const [graduationYear, setGraduationYear] = useState('');
  const [skills, setSkills] = useState([]);
  const [skillInput, setSkillInput] = useState('');
  const [selectedDomainIds, setSelectedDomainIds] = useState([]);
  const [preferredWorkMode, setPreferredWorkMode] = useState('remote');
  const [preferredOpportunityType, setPreferredOpportunityType] = useState('both');
  const [location, setLocation] = useState('');
  const [country, setCountry] = useState('');
  const [bio, setBio] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setDomainsLoading(true);
    fetchPublicDomains(controller.signal)
      .then((data) => {
        setDomains(Array.isArray(data) ? data : []);
        setDomainsError('');
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setDomainsError(err.message || 'Unable to load domains.');
      })
      .finally(() => setDomainsLoading(false));

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName || user?.user_metadata?.full_name || '');
      setCollege(profile.college || '');
      setDegree(profile.degree || '');
      setBranch(profile.branch || '');
      setCurrentYearOfStudy(
        profile.currentYearOfStudy ? String(profile.currentYearOfStudy) : ''
      );
      setGraduationYear(profile.graduationYear ? String(profile.graduationYear) : '');
      setSkills(Array.isArray(profile.skills) ? profile.skills : []);
      setSelectedDomainIds(
        Array.isArray(profile.domains) ? profile.domains.map((d) => d.id) : []
      );
      setPreferredWorkMode(profile.preferredWorkMode || 'remote');
      setPreferredOpportunityType(profile.preferredOpportunityType || 'both');
      setLocation(profile.location || '');
      setCountry(profile.country || '');
      setBio(profile.bio || '');
    } else if (user?.user_metadata?.full_name) {
      setFullName(user.user_metadata.full_name);
    }
  }, [profile, user]);

  const addSkill = (rawSkill) => {
    const cleaned = rawSkill.trim();
    if (!cleaned) return;
    if (skills.some((item) => item.toLowerCase() === cleaned.toLowerCase())) {
      setSkillInput('');
      return;
    }
    setSkills((prev) => [...prev, cleaned]);
    setSkillInput('');
  };

  const removeSkill = (skillToRemove) => {
    setSkills((prev) => prev.filter((item) => item !== skillToRemove));
  };

  const handleSkillKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addSkill(skillInput);
    }
  };

  const toggleDomain = (domainId) => {
    setSelectedDomainIds((prev) =>
      prev.includes(domainId) ? prev.filter((id) => id !== domainId) : [...prev, domainId]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!fullName.trim()) {
      setError('Full name is required.');
      return;
    }
    if (!college.trim() || !degree.trim()) {
      setError('Please provide your college/university and degree.');
      return;
    }
    if (skills.length === 0) {
      setError('Please add at least one skill.');
      return;
    }
    if (selectedDomainIds.length === 0) {
      setError('Please select at least one interested domain.');
      return;
    }
    if (!location.trim()) {
      setError('Please specify your preferred location (or "Remote / Anywhere").');
      return;
    }

    setSubmitting(true);
    try {
      await saveOnboarding({
        fullName: fullName.trim(),
        college: college.trim(),
        degree: degree.trim(),
        branch: branch.trim() || null,
        currentYearOfStudy: currentYearOfStudy ? Number(currentYearOfStudy) : null,
        graduationYear: graduationYear ? Number(graduationYear) : null,
        skills,
        domainIds: selectedDomainIds,
        preferredWorkMode,
        location: location.trim(),
        country: country.trim() || null,
        preferredOpportunityType,
        bio: bio.trim() || null,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to save your onboarding profile.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="single-page-shell">
      <Navbar />
      <main className="onboarding-main">
        <div className="container onboarding-container animate-in">
          <div className="onboarding-header">
            <span className="auth-shell__badge">Profile Onboarding</span>
            <h1>Tailor NEXIQ to your career goals</h1>
            <p className="auth-shell__desc">
              Share your education, skills, interested domains, and work preferences so we can
              personalize opportunities and skill-gap diagnostics.
            </p>
          </div>

          {error && (
            <div className="form-alert form-alert--error" role="alert">
              <AlertCircle size={17} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="onboarding-form" noValidate>
            {/* Section 1: Basic Info */}
            <section className="onboarding-card">
              <div className="onboarding-card__head">
                <User size={18} />
                <h2>Personal &amp; Education Details</h2>
              </div>

              <div className="form-grid-2">
                <div className="form-field">
                  <label htmlFor="ob-name">Full Name *</label>
                  <input
                    id="ob-name"
                    type="text"
                    className="plain-input"
                    placeholder="Ada Lovelace"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="ob-college">College / University *</label>
                  <div className="input-wrap">
                    <GraduationCap size={16} className="input-wrap__icon" />
                    <input
                      id="ob-college"
                      type="text"
                      placeholder="e.g., IIT Madras, NIT Surathkal"
                      value={college}
                      onChange={(e) => setCollege(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-field">
                  <label htmlFor="ob-degree">Degree / Program *</label>
                  <input
                    id="ob-degree"
                    type="text"
                    className="plain-input"
                    placeholder="e.g., B.Tech, B.Sc, MCA"
                    value={degree}
                    onChange={(e) => setDegree(e.target.value)}
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="ob-branch">Branch / Specialization</label>
                  <input
                    id="ob-branch"
                    type="text"
                    className="plain-input"
                    placeholder="e.g., Computer Science & Engineering"
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="ob-year">Current Year of Study</label>
                  <input
                    id="ob-year"
                    type="number"
                    min="1"
                    max="8"
                    className="plain-input"
                    placeholder="e.g., 3"
                    value={currentYearOfStudy}
                    onChange={(e) => setCurrentYearOfStudy(e.target.value)}
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="ob-grad">Expected / Graduation Year</label>
                  <input
                    id="ob-grad"
                    type="number"
                    min="1990"
                    max="2040"
                    className="plain-input"
                    placeholder="e.g., 2027"
                    value={graduationYear}
                    onChange={(e) => setGraduationYear(e.target.value)}
                  />
                </div>
              </div>
            </section>

            {/* Section 2: Skills */}
            <section className="onboarding-card">
              <div className="onboarding-card__head">
                <Sparkles size={18} />
                <h2>Your Skills *</h2>
              </div>
              <p className="onboarding-card__hint">
                Type a skill and press Enter, or click quick-add suggestions below.
              </p>

              <div className="skill-input-row">
                <input
                  type="text"
                  className="plain-input"
                  placeholder="Add a skill (e.g., Java, Spring Boot, React)"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={handleSkillKeyDown}
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => addSkill(skillInput)}
                >
                  <Plus size={16} />
                  Add
                </button>
              </div>

              {skills.length > 0 && (
                <div className="chip-group">
                  {skills.map((skill) => (
                    <span key={skill} className="skill-chip">
                      <span>{skill}</span>
                      <button
                        type="button"
                        onClick={() => removeSkill(skill)}
                        aria-label={`Remove ${skill}`}
                      >
                        <X size={13} />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="suggested-skills">
                <span className="suggested-skills__label">Quick add:</span>
                {SUGGESTED_SKILLS.filter(
                  (s) => !skills.some((existing) => existing.toLowerCase() === s.toLowerCase())
                ).map((item) => (
                  <button
                    key={item}
                    type="button"
                    className="suggested-chip"
                    onClick={() => addSkill(item)}
                  >
                    + {item}
                  </button>
                ))}
              </div>
            </section>

            {/* Section 3: Interested Domains */}
            <section className="onboarding-card">
              <div className="onboarding-card__head">
                <Layers size={18} />
                <h2>Interested Domains * (Select multiple)</h2>
              </div>

              {domainsLoading ? (
                <div className="domains-select-grid">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div key={idx} className="skeleton" style={{ height: 48, borderRadius: 12 }} />
                  ))}
                </div>
              ) : domainsError ? (
                <div className="form-alert form-alert--error">
                  <AlertCircle size={17} />
                  <span>{domainsError}</span>
                </div>
              ) : (
                <div className="domains-select-grid">
                  {domains.map((domain) => {
                    const selected = selectedDomainIds.includes(domain.id);
                    return (
                      <button
                        key={domain.id}
                        type="button"
                        className={`domain-option ${selected ? 'domain-option--selected' : ''}`}
                        onClick={() => toggleDomain(domain.id)}
                        aria-pressed={selected}
                      >
                        <span>{domain.name}</span>
                        {selected && <Check size={16} />}
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Section 4: Work Mode & Location */}
            <section className="onboarding-card">
              <div className="onboarding-card__head">
                <MapPin size={18} />
                <h2>Work Mode &amp; Location Preferences</h2>
              </div>

              <div className="form-field">
                <label>Preferred Work Mode *</label>
                <div className="toggle-pill-group">
                  {WORK_MODES.map((mode) => (
                    <button
                      key={mode.value}
                      type="button"
                      className={`toggle-pill ${
                        preferredWorkMode === mode.value ? 'toggle-pill--active' : ''
                      }`}
                      onClick={() => setPreferredWorkMode(mode.value)}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-field">
                <label>Opportunity Focus</label>
                <div className="toggle-pill-group">
                  {OPPORTUNITY_TYPES.map((type) => (
                    <button
                      key={type.value}
                      type="button"
                      className={`toggle-pill ${
                        preferredOpportunityType === type.value ? 'toggle-pill--active' : ''
                      }`}
                      onClick={() => setPreferredOpportunityType(type.value)}
                    >
                      {type.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-field">
                  <label htmlFor="ob-location">Preferred City / Location *</label>
                  <input
                    id="ob-location"
                    type="text"
                    className="plain-input"
                    placeholder="e.g., Bengaluru, Hyderabad, or Remote"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="ob-country">Country</label>
                  <input
                    id="ob-country"
                    type="text"
                    className="plain-input"
                    placeholder="e.g., India"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="ob-bio">Short Career Summary (Optional)</label>
                <textarea
                  id="ob-bio"
                  rows={3}
                  className="plain-input"
                  placeholder="Briefly describe your target roles or projects..."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                />
              </div>
            </section>

            <div className="onboarding-actions">
              <button
                type="submit"
                className="btn btn-primary btn-lg"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 size={18} className="spin" />
                    Saving your profile...
                  </>
                ) : (
                  <>
                    Save &amp; Continue to Dashboard
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
