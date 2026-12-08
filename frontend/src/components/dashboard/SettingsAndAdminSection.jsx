import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Loader2,
  Plus,
  Sparkles,
  Shield,
  Trash2,
} from 'lucide-react';
import {
  createAdminOpportunity,
  deleteAdminOpportunity,
  fetchAdminOpportunities,
  updateMyProfile,
} from '../../api/careerApi';
import { fetchPublicDomains } from '../../api/publicApi';
import { SAMPLE_OPPORTUNITIES, SAMPLE_SOURCE_NAME } from '../../data/sampleOpportunities';

export default function SettingsAndAdminSection({ token, profile, onProfileUpdated }) {
  const [opportunityType, setOpportunityType] = useState(
    profile?.preferredOpportunityType || 'both'
  );
  const [workMode, setWorkMode] = useState(profile?.preferredWorkMode || 'remote');
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefMessage, setPrefMessage] = useState('');
  const [prefError, setPrefError] = useState('');

  // Admin state
  const [domains, setDomains] = useState([]);
  const [adminOpps, setAdminOpps] = useState([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState('');
  const [adminSuccess, setAdminSuccess] = useState('');

  const [newTitle, setNewTitle] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [newDomainId, setNewDomainId] = useState('');
  const [newType, setNewType] = useState('internship');
  const [newWorkMode, setNewWorkMode] = useState('remote');
  const [newLocation, setNewLocation] = useState('');
  const [newSkills, setNewSkills] = useState('');
  const [newApplicationUrl, setNewApplicationUrl] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [creatingOpp, setCreatingOpp] = useState(false);
  const [seedingSamples, setSeedingSamples] = useState(false);

  const loadAdminData = useCallback(async () => {
    if (!profile?.isAdmin) return;
    setAdminLoading(true);
    setAdminError('');
    try {
      const [domainList, oppList] = await Promise.all([
        fetchPublicDomains(),
        fetchAdminOpportunities(token),
      ]);
      setDomains(Array.isArray(domainList) ? domainList : []);
      setAdminOpps(Array.isArray(oppList) ? oppList : []);
      if (domainList?.length && !newDomainId) {
        setNewDomainId(domainList[0].id);
      }
    } catch (err) {
      setAdminError(err.message || 'Unable to load admin opportunities.');
    } finally {
      setAdminLoading(false);
    }
  }, [profile?.isAdmin, token, newDomainId]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleSavePreferences = async (e) => {
    e.preventDefault();
    setPrefError('');
    setPrefMessage('');
    setSavingPrefs(true);
    try {
      const updated = await updateMyProfile(token, {
        fullName: profile.fullName || 'NEXIQ Member',
        college: profile.college || 'Not specified',
        degree: profile.degree || 'Not specified',
        branch: profile.branch || null,
        currentYearOfStudy: profile.currentYearOfStudy || null,
        graduationYear: profile.graduationYear || null,
        skills: profile.skills?.length ? profile.skills : ['General'],
        domainIds: profile.domains?.map((d) => d.id) || [],
        preferredWorkMode: workMode,
        preferredOpportunityType: opportunityType,
        location: profile.location || 'Remote',
        country: profile.country || null,
        bio: profile.bio || null,
        phone: profile.phone || null,
        profilePhotoPath: profile.profilePhotoPath || null,
      });
      onProfileUpdated(updated);
      setPrefMessage('Discovery preferences saved.');
    } catch (err) {
      setPrefError(err.message || 'Unable to save preferences.');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleCreateOpp = async (e) => {
    e.preventDefault();
    setAdminError('');
    setAdminSuccess('');
    if (!newTitle.trim() || !newCompany.trim() || !newDomainId) {
      setAdminError('Title, company, and domain are required.');
      return;
    }

    setCreatingOpp(true);
    try {
      const created = await createAdminOpportunity(token, {
        title: newTitle.trim(),
        company: newCompany.trim(),
        domainId: newDomainId,
        opportunityType: newType,
        workMode: newWorkMode,
        compensationType: 'paid',
        location: newLocation.trim() || null,
        skills: newSkills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        applicationUrl: newApplicationUrl.trim() || null,
        description: newDescription.trim() || null,
        isActive: true,
      });
      setAdminOpps((prev) => [created, ...prev]);
      setNewTitle('');
      setNewCompany('');
      setNewLocation('');
      setNewSkills('');
      setNewApplicationUrl('');
      setNewDescription('');
      setAdminSuccess('Opportunity published to PostgreSQL.');
    } catch (err) {
      setAdminError(err.message || 'Unable to create opportunity.');
    } finally {
      setCreatingOpp(false);
    }
  };

  const handleSeedSamples = async () => {
    setAdminError('');
    setAdminSuccess('');

    const sampleTitles = new Set(
      adminOpps
        .filter((opportunity) => opportunity.sourceName === SAMPLE_SOURCE_NAME)
        .map((opportunity) => opportunity.title)
    );
    const pendingSamples = SAMPLE_OPPORTUNITIES.filter(
      (sample) => !sampleTitles.has(sample.title)
    );

    if (pendingSamples.length === 0) {
      setAdminSuccess('All sample opportunities have already been added.');
      return;
    }

    setSeedingSamples(true);
    const created = [];
    const missingDomainTitles = [];

    try {
      for (const sample of pendingSamples) {
        const domain = domains.find(
          (item) => item.slug?.toLowerCase() === sample.domainSlug
        );
        if (!domain) {
          missingDomainTitles.push(sample.title);
          continue;
        }

        const opportunity = await createAdminOpportunity(token, {
          ...sample,
          companyDescription:
            'Fictional employer details included only to demonstrate the NEXIQ opportunity experience.',
          domainId: domain.id,
          sourceName: SAMPLE_SOURCE_NAME,
          applicationUrl: null,
          isActive: true,
        });
        created.push(opportunity);
      }

      setAdminOpps((prev) => [...created, ...prev]);
      if (created.length === 0) {
        setAdminError('No sample opportunities were added because their career domains are unavailable.');
      } else {
        setAdminSuccess(
          `Added ${created.length} sample opportunities. They are demo-only listings without real application links.${
            missingDomainTitles.length
              ? ` ${missingDomainTitles.length} were skipped because their domains are unavailable.`
              : ''
          }`
        );
      }
    } catch (err) {
      setAdminOpps((prev) => [...created, ...prev]);
      setAdminError(
        `Added ${created.length} sample opportunities before seeding stopped: ${
          err.message || 'Unable to create sample opportunities.'
        }`
      );
    } finally {
      setSeedingSamples(false);
    }
  };

  const handleDeleteOpp = async (id) => {
    try {
      await deleteAdminOpportunity(token, id);
      setAdminOpps((prev) => prev.filter((o) => o.id !== id));
    } catch (err) {
      setAdminError(err.message || 'Unable to delete opportunity.');
    }
  };

  return (
    <div className="dash-section">
      <div className="dash-section__head">
        <div>
          <h2>Settings &amp; Account Preferences</h2>
          <p className="muted-text">
            Adjust opportunity feed defaults, security settings, and account options.
          </p>
        </div>
      </div>

      {prefMessage && (
        <div className="feedback-pill">
          <CheckCircle2 size={15} />
          <span>{prefMessage}</span>
        </div>
      )}

      {prefError && (
        <div className="form-alert form-alert--error">
          <AlertCircle size={16} />
          <span>{prefError}</span>
        </div>
      )}

      <div className="dashboard-grid">
        <form onSubmit={handleSavePreferences} className="dashboard-card">
          <h3>Opportunity Feed Preferences</h3>
          <div className="form-field">
            <label htmlFor="pref-type">Default Opportunity Type</label>
            <select
              id="pref-type"
              className="plain-input"
              value={opportunityType}
              onChange={(e) => setOpportunityType(e.target.value)}
            >
              <option value="internship">Internships</option>
              <option value="job">Jobs</option>
              <option value="both">Both Internships &amp; Jobs</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="pref-work">Preferred Work Mode</label>
            <select
              id="pref-work"
              className="plain-input"
              value={workMode}
              onChange={(e) => setWorkMode(e.target.value)}
            >
              <option value="remote">Remote</option>
              <option value="hybrid">Hybrid</option>
              <option value="onsite">On-site</option>
              <option value="any">Open to Any</option>
            </select>
          </div>

          <button type="submit" className="btn btn-primary btn-sm" disabled={savingPrefs}>
            {savingPrefs ? <Loader2 size={15} className="spin" /> : null}
            Save Preferences
          </button>
        </form>

        <div className="dashboard-card">
          <h3>Security &amp; Account</h3>
          <p className="muted-text">
            Signed in as <strong>{profile?.email}</strong>. Row Level Security keeps your profile,
            resumes, saved roles, and application notes private to your account.
          </p>
          <div className="dash-hero__actions">
            <Link to="/forgot-password" className="btn btn-secondary btn-sm">
              <KeyRound size={15} />
              Reset Password
            </Link>
            <Link to="/onboarding" className="btn btn-ghost-bordered btn-sm">
              Re-open Onboarding
            </Link>
          </div>
        </div>
      </div>

      {profile?.isAdmin && (
        <section className="dashboard-card">
          <div className="dashboard-card__head">
            <Shield size={18} />
            <h2>Admin Opportunity Manager</h2>
          </div>

          {adminSuccess && (
            <div className="feedback-pill">
              <CheckCircle2 size={15} />
              <span>{adminSuccess}</span>
            </div>
          )}

          {adminError && (
            <div className="form-alert form-alert--error">
              <AlertCircle size={16} />
              <span>{adminError}</span>
            </div>
          )}

          <form onSubmit={handleCreateOpp} className="admin-create-form">
            <div className="form-grid-2">
              <input
                type="text"
                className="plain-input"
                placeholder="Opportunity Title *"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
              />
              <input
                type="text"
                className="plain-input"
                placeholder="Company Name *"
                value={newCompany}
                onChange={(e) => setNewCompany(e.target.value)}
                required
              />
              <select
                className="plain-input"
                value={newDomainId}
                onChange={(e) => setNewDomainId(e.target.value)}
              >
                {domains.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <select
                className="plain-input"
                value={newType}
                onChange={(e) => setNewType(e.target.value)}
              >
                <option value="internship">Internship</option>
                <option value="job">Job</option>
              </select>
              <select
                className="plain-input"
                value={newWorkMode}
                onChange={(e) => setNewWorkMode(e.target.value)}
              >
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="onsite">On-site</option>
              </select>
              <input
                type="text"
                className="plain-input"
                placeholder="Location (e.g., Bengaluru, India)"
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value)}
              />
            </div>

            <input
              type="text"
              className="plain-input"
              placeholder="Required skills (comma-separated, e.g. Java, Spring Boot, SQL)"
              value={newSkills}
              onChange={(e) => setNewSkills(e.target.value)}
            />
            <input
              type="url"
              className="plain-input"
              placeholder="Official Application URL (https://...)"
              value={newApplicationUrl}
              onChange={(e) => setNewApplicationUrl(e.target.value)}
            />
            <textarea
              rows={2}
              className="plain-input"
              placeholder="Role description..."
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
            />

            <button type="submit" className="btn btn-primary btn-sm" disabled={creatingOpp}>
              {creatingOpp ? <Loader2 size={15} className="spin" /> : <Plus size={15} />}
              Publish Opportunity
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleSeedSamples}
              disabled={seedingSamples || adminLoading || !domains.length}
            >
              {seedingSamples ? (
                <Loader2 size={15} className="spin" />
              ) : (
                <Sparkles size={15} />
              )}
              Add {SAMPLE_OPPORTUNITIES.length} Sample Listings
            </button>
            <p className="muted-text">
              Adds clearly labeled demo records for testing filters and tracking. These are not
              real vacancies and have no employer application links.
            </p>
          </form>

          {adminLoading ? (
            <div className="skeleton" style={{ height: 80 }} />
          ) : (
            <div className="dash-list">
              {adminOpps.map((opp) => (
                <div key={opp.id} className="dash-row-card">
                  <div>
                    <strong>{opp.title}</strong>
                    <p className="muted-text">
                      {opp.company} · {opp.opportunityType} · {opp.domain?.name || 'General'}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost-bordered btn-sm"
                    onClick={() => handleDeleteOpp(opp.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
