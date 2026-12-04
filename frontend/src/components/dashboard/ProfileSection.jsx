import { useEffect, useState } from 'react';
import { Check, CheckCircle2, Edit3, Loader2, Plus, Save, User, X } from 'lucide-react';
import { fetchPublicDomains } from '../../api/publicApi';
import { updateMyProfile } from '../../api/careerApi';

export default function ProfileSection({ profile, token, onProfileUpdated }) {
  const [editing, setEditing] = useState(false);
  const [domains, setDomains] = useState([]);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [profilePhotoPath, setProfilePhotoPath] = useState('');
  const [college, setCollege] = useState('');
  const [degree, setDegree] = useState('');
  const [branch, setBranch] = useState('');
  const [currentYearOfStudy, setCurrentYearOfStudy] = useState('');
  const [graduationYear, setGraduationYear] = useState('');
  const [location, setLocation] = useState('');
  const [country, setCountry] = useState('');
  const [preferredWorkMode, setPreferredWorkMode] = useState('remote');
  const [preferredOpportunityType, setPreferredOpportunityType] = useState('both');
  const [bio, setBio] = useState('');
  const [skills, setSkills] = useState([]);
  const [skillInput, setSkillInput] = useState('');
  const [selectedDomainIds, setSelectedDomainIds] = useState([]);

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchPublicDomains()
      .then((list) => setDomains(Array.isArray(list) ? list : []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.fullName || '');
    setPhone(profile.phone || '');
    setProfilePhotoPath(profile.profilePhotoPath || '');
    setCollege(profile.college || '');
    setDegree(profile.degree || '');
    setBranch(profile.branch || '');
    setCurrentYearOfStudy(profile.currentYearOfStudy ? String(profile.currentYearOfStudy) : '');
    setGraduationYear(profile.graduationYear ? String(profile.graduationYear) : '');
    setLocation(profile.location || '');
    setCountry(profile.country || '');
    setPreferredWorkMode(profile.preferredWorkMode || 'remote');
    setPreferredOpportunityType(profile.preferredOpportunityType || 'both');
    setBio(profile.bio || '');
    setSkills(Array.isArray(profile.skills) ? profile.skills : []);
    setSelectedDomainIds(Array.isArray(profile.domains) ? profile.domains.map((d) => d.id) : []);
  }, [profile]);

  const addSkill = () => {
    const cleaned = skillInput.trim();
    if (!cleaned) return;
    if (!skills.some((s) => s.toLowerCase() === cleaned.toLowerCase())) {
      setSkills((prev) => [...prev, cleaned]);
    }
    setSkillInput('');
  };

  const toggleDomain = (id) => {
    setSelectedDomainIds((prev) =>
      prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!fullName.trim() || !college.trim() || !degree.trim() || !location.trim()) {
      setError('Full name, college, degree, and location are required.');
      return;
    }
    if (skills.length === 0 || selectedDomainIds.length === 0) {
      setError('Please include at least one skill and one domain.');
      return;
    }

    setSaving(true);
    try {
      const updated = await updateMyProfile(token, {
        fullName: fullName.trim(),
        phone: phone.trim() || null,
        profilePhotoPath: profilePhotoPath.trim() || null,
        college: college.trim(),
        degree: degree.trim(),
        branch: branch.trim() || null,
        currentYearOfStudy: currentYearOfStudy ? Number(currentYearOfStudy) : null,
        graduationYear: graduationYear ? Number(graduationYear) : null,
        skills,
        domainIds: selectedDomainIds,
        preferredWorkMode,
        preferredOpportunityType,
        location: location.trim(),
        country: country.trim() || null,
        bio: bio.trim() || null,
      });
      onProfileUpdated(updated);
      setEditing(false);
      setMessage('Profile updated successfully.');
    } catch (err) {
      setError(err.message || 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const initials = (profile?.fullName || profile?.email || 'N')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <div className="dash-section">
      <div className="dash-section__head">
        <div>
          <h2>About Me / My Profile</h2>
          <p className="muted-text">
            Manage your personal details, education, skills, and target domains.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            setEditing((v) => !v);
            setError('');
            setMessage('');
          }}
        >
          {editing ? <X size={15} /> : <Edit3 size={15} />}
          {editing ? 'Cancel' : 'Edit Profile'}
        </button>
      </div>

      {message && (
        <div className="feedback-pill">
          <CheckCircle2 size={15} />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="form-alert form-alert--error">
          <span>{error}</span>
        </div>
      )}

      {!editing ? (
        <div className="profile-view-grid">
          <div className="dashboard-card">
            <div className="profile-identity">
              {profile?.profilePhotoPath ? (
                <img
                  src={profile.profilePhotoPath}
                  alt={profile.fullName || 'Profile'}
                  className="profile-avatar-img"
                />
              ) : (
                <div className="profile-avatar-fallback" aria-hidden="true">
                  {initials || <User size={22} />}
                </div>
              )}
              <div>
                <h3>{profile?.fullName || 'Not specified'}</h3>
                <p className="muted-text">{profile?.email}</p>
                <span className="completion-badge" style={{ marginTop: 6, display: 'inline-block' }}>
                  {profile?.profileCompletion ?? 0}% Profile Completion
                </span>
              </div>
            </div>

            <div className="completion-bar">
              <div
                className="completion-bar__fill"
                style={{ width: `${profile?.profileCompletion ?? 0}%` }}
              />
            </div>

            <dl className="profile-dl">
              <div>
                <dt>Phone</dt>
                <dd>{profile?.phone || 'Not specified'}</dd>
              </div>
              <div>
                <dt>Education</dt>
                <dd>
                  {[profile?.degree, profile?.branch, profile?.college]
                    .filter(Boolean)
                    .join(' · ') || 'Not specified'}
                </dd>
              </div>
              <div>
                <dt>Study / Graduation Year</dt>
                <dd>
                  Year {profile?.currentYearOfStudy || '—'} · Class of{' '}
                  {profile?.graduationYear || '—'}
                </dd>
              </div>
              <div>
                <dt>Location &amp; Work Mode</dt>
                <dd>
                  {[profile?.location, profile?.country].filter(Boolean).join(', ') ||
                    'Not specified'}{' '}
                  ({profile?.preferredWorkMode || 'Not specified'})
                </dd>
              </div>
              <div>
                <dt>Bio</dt>
                <dd>{profile?.bio || 'Not specified'}</dd>
              </div>
            </dl>
          </div>

          <div className="dashboard-card">
            <h3>Skills</h3>
            <div className="chip-group">
              {profile?.skills?.length ? (
                profile.skills.map((s) => (
                  <span key={s} className="info-chip info-chip--soft">
                    {s}
                  </span>
                ))
              ) : (
                <span className="muted-text">No skills added yet.</span>
              )}
            </div>

            <h3 style={{ marginTop: 10 }}>Interested Domains</h3>
            <div className="chip-group">
              {profile?.domains?.length ? (
                profile.domains.map((d) => (
                  <span key={d.id} className="info-chip">
                    {d.name}
                  </span>
                ))
              ) : (
                <span className="muted-text">No domains selected.</span>
              )}
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSave} className="dashboard-card">
          <div className="form-grid-2">
            <div className="form-field">
              <label>Full Name *</label>
              <input
                type="text"
                className="plain-input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
            <div className="form-field">
              <label>Phone (Optional)</label>
              <input
                type="text"
                className="plain-input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label>Profile Photo URL (Optional)</label>
              <input
                type="url"
                className="plain-input"
                placeholder="https://..."
                value={profilePhotoPath}
                onChange={(e) => setProfilePhotoPath(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label>College / University *</label>
              <input
                type="text"
                className="plain-input"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                required
              />
            </div>
            <div className="form-field">
              <label>Degree *</label>
              <input
                type="text"
                className="plain-input"
                value={degree}
                onChange={(e) => setDegree(e.target.value)}
                required
              />
            </div>
            <div className="form-field">
              <label>Branch / Specialization</label>
              <input
                type="text"
                className="plain-input"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label>Current Year of Study</label>
              <input
                type="number"
                min="1"
                max="8"
                className="plain-input"
                value={currentYearOfStudy}
                onChange={(e) => setCurrentYearOfStudy(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label>Graduation Year</label>
              <input
                type="number"
                min="1990"
                max="2040"
                className="plain-input"
                value={graduationYear}
                onChange={(e) => setGraduationYear(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label>Preferred Location *</label>
              <input
                type="text"
                className="plain-input"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                required
              />
            </div>
            <div className="form-field">
              <label>Country</label>
              <input
                type="text"
                className="plain-input"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label>Preferred Work Mode *</label>
              <select
                className="plain-input"
                value={preferredWorkMode}
                onChange={(e) => setPreferredWorkMode(e.target.value)}
              >
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="onsite">On-site</option>
                <option value="any">Any</option>
              </select>
            </div>
            <div className="form-field">
              <label>Opportunity Focus</label>
              <select
                className="plain-input"
                value={preferredOpportunityType}
                onChange={(e) => setPreferredOpportunityType(e.target.value)}
              >
                <option value="internship">Internships</option>
                <option value="job">Jobs</option>
                <option value="both">Both</option>
              </select>
            </div>
          </div>

          <div className="form-field">
            <label>Skills *</label>
            <div className="skill-input-row">
              <input
                type="text"
                className="plain-input"
                placeholder="Add skill..."
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSkill();
                  }
                }}
              />
              <button type="button" className="btn btn-secondary btn-sm" onClick={addSkill}>
                <Plus size={15} />
                Add
              </button>
            </div>
            <div className="chip-group">
              {skills.map((s) => (
                <span key={s} className="skill-chip">
                  <span>{s}</span>
                  <button
                    type="button"
                    onClick={() => setSkills((prev) => prev.filter((item) => item !== s))}
                  >
                    <X size={13} />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="form-field">
            <label>Interested Domains *</label>
            <div className="domains-select-grid">
              {domains.map((domain) => {
                const selected = selectedDomainIds.includes(domain.id);
                return (
                  <button
                    key={domain.id}
                    type="button"
                    className={`domain-option ${selected ? 'domain-option--selected' : ''}`}
                    onClick={() => toggleDomain(domain.id)}
                  >
                    <span>{domain.name}</span>
                    {selected && <Check size={15} />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="form-field">
            <label>Bio</label>
            <textarea
              rows={3}
              className="plain-input"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>

          <div className="onboarding-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <Loader2 size={16} className="spin" /> : <Save size={16} />}
              Save Changes
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
