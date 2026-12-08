import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  FilterX,
  FolderOpen,
  RefreshCw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import OpportunityCard from '../components/OpportunityCard';
import { useAuth } from '../context/AuthContext';
import { fetchPublicDomains } from '../api/publicApi';
import {
  fetchApplications,
  fetchOpportunities,
  fetchSavedOpportunities,
  saveOpportunity,
  unsaveOpportunity,
} from '../api/careerApi';

const TYPE_OPTIONS = [
  { value: 'all', label: 'All Opportunities' },
  { value: 'internship', label: 'Internships' },
  { value: 'job', label: 'Jobs' },
];

const WORK_MODE_OPTIONS = [
  { value: 'all', label: 'All Modes' },
  { value: 'remote', label: 'Remote' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'onsite', label: 'On-site' },
];

const COMPENSATION_OPTIONS = [
  { value: 'all', label: 'Any Compensation' },
  { value: 'paid', label: 'Paid Only' },
  { value: 'unpaid', label: 'Unpaid' },
];

const EXPERIENCE_OPTIONS = [
  { value: 'all', label: 'Any Experience' },
  { value: 'Internship', label: 'Internship' },
  { value: 'Entry Level', label: 'Entry Level' },
  { value: 'Junior', label: 'Junior' },
];

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'deadline', label: 'Deadline Soonest' },
  { value: 'salary_desc', label: 'Highest Salary/Stipend' },
  { value: 'title_asc', label: 'Title (A–Z)' },
];

export default function OpportunitiesPage() {
  const { user, session, profile } = useAuth();
  const [searchParams] = useSearchParams();

  const [domains, setDomains] = useState([]);
  const [selectedType, setSelectedType] = useState('all');
  const [selectedDomainIds, setSelectedDomainIds] = useState([]);
  const [workMode, setWorkMode] = useState('all');
  const [compensation, setCompensation] = useState('all');
  const [minSalary, setMinSalary] = useState('');
  const [location, setLocation] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('all');
  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(0);

  const [initializedFromProfile, setInitializedFromProfile] = useState(false);

  const [result, setResult] = useState({
    items: [],
    totalItems: 0,
    totalPages: 0,
    page: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [savedIds, setSavedIds] = useState(new Set());
  const [applicationsByOpp, setApplicationsByOpp] = useState({});
  const [savingId, setSavingId] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchPublicDomains(controller.signal)
      .then((list) => setDomains(Array.isArray(list) ? list : []))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!initializedFromProfile && profile) {
      if (profile.preferredOpportunityType && profile.preferredOpportunityType !== 'both') {
        setSelectedType(profile.preferredOpportunityType);
      }
      if (profile.domains?.length) {
        setSelectedDomainIds(profile.domains.map((d) => d.id));
      }
      setInitializedFromProfile(true);
    }
  }, [profile, initializedFromProfile]);

  useEffect(() => {
    if (!session?.access_token) {
      setSavedIds(new Set());
      setApplicationsByOpp({});
      return;
    }
    const controller = new AbortController();
    Promise.all([
      fetchSavedOpportunities(session.access_token, controller.signal),
      fetchApplications(session.access_token, controller.signal),
    ])
      .then(([savedList, appList]) => {
        setSavedIds(new Set((savedList || []).map((item) => item.opportunityId)));
        const map = {};
        (appList || []).forEach((app) => {
          map[app.opportunityId] = app.status;
        });
        setApplicationsByOpp(map);
      })
      .catch(() => {});

    return () => controller.abort();
  }, [session?.access_token]);

  const loadOpportunities = useCallback(
    async (signal) => {
      setLoading(true);
      setError('');
      try {
        const data = await fetchOpportunities(
          {
            type: selectedType,
            domainIds: selectedDomainIds,
            workMode,
            compensation,
            minSalary: minSalary.trim() || undefined,
            location: location.trim() || undefined,
            experienceLevel,
            search: search.trim() || undefined,
            sort,
            page,
            size: 9,
          },
          signal
        );
        if (signal?.aborted) return;
        setResult({
          items: data.items || [],
          totalItems: data.totalItems || 0,
          totalPages: data.totalPages || 0,
          page: data.page || 0,
        });
      } catch (err) {
        if (signal?.aborted || err.name === 'AbortError') return;
        setError(err.message || 'Unable to load opportunities.');
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [
      selectedType,
      selectedDomainIds,
      workMode,
      compensation,
      minSalary,
      location,
      experienceLevel,
      search,
      sort,
      page,
    ]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadOpportunities(controller.signal);
    return () => controller.abort();
  }, [loadOpportunities]);

  const toggleDomain = (domainId) => {
    setPage(0);
    setSelectedDomainIds((prev) =>
      prev.includes(domainId) ? prev.filter((id) => id !== domainId) : [...prev, domainId]
    );
  };

  const resetFilters = () => {
    setSelectedType('all');
    setSelectedDomainIds([]);
    setWorkMode('all');
    setCompensation('all');
    setMinSalary('');
    setLocation('');
    setExperienceLevel('all');
    setSearch('');
    setSort('newest');
    setPage(0);
  };

  const applyMyProfileDomains = () => {
    if (!profile?.domains?.length) return;
    setPage(0);
    setSelectedDomainIds(profile.domains.map((d) => d.id));
  };

  const handleToggleSave = async (opportunityId, currentlySaved) => {
    if (!session?.access_token) return;
    setSavingId(opportunityId);
    try {
      if (currentlySaved) {
        await unsaveOpportunity(session.access_token, opportunityId);
        setSavedIds((prev) => {
          const next = new Set(prev);
          next.delete(opportunityId);
          return next;
        });
      } else {
        await saveOpportunity(session.access_token, opportunityId);
        setSavedIds((prev) => new Set(prev).add(opportunityId));
      }
    } catch {
      // Keep UI consistent on transient failure
    } finally {
      setSavingId(null);
    }
  };

  const hasActiveFilters = useMemo(
    () =>
      selectedType !== 'all' ||
      selectedDomainIds.length > 0 ||
      workMode !== 'all' ||
      compensation !== 'all' ||
      minSalary !== '' ||
      location !== '' ||
      experienceLevel !== 'all' ||
      search !== '',
    [
      selectedType,
      selectedDomainIds,
      workMode,
      compensation,
      minSalary,
      location,
      experienceLevel,
      search,
    ]
  );

  return (
    <div className="single-page-shell">
      <Navbar />
      <main className="opp-page-main">
        <div className="container opp-container animate-in">
          <div className="opp-header">
            <div>
              <span className="auth-shell__badge">Opportunity Discovery</span>
              <h1>Explore Internships &amp; Jobs</h1>
              <p className="auth-shell__desc">
                Switch between internships and jobs anytime, filter across domains, and inspect
                complete verified details before applying.
              </p>
            </div>

            <div className="type-switcher" role="tablist" aria-label="Opportunity Type">
              {TYPE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  role="tab"
                  aria-selected={selectedType === opt.value}
                  className={`type-switcher__btn ${
                    selectedType === opt.value ? 'type-switcher__btn--active' : ''
                  }`}
                  onClick={() => {
                    setSelectedType(opt.value);
                    setPage(0);
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Domain Selector */}
          <section className="filter-panel">
            <div className="filter-panel__top">
              <div className="filter-panel__label">
                <SlidersHorizontal size={16} />
                <span>Filter by Domain ({selectedDomainIds.length || 'All'})</span>
              </div>
              <div className="filter-panel__quick-actions">
                {profile?.domains?.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-ghost-bordered btn-sm"
                    onClick={applyMyProfileDomains}
                  >
                    Use My Domains
                  </button>
                )}
                {hasActiveFilters && (
                  <button
                    type="button"
                    className="btn btn-ghost-bordered btn-sm"
                    onClick={resetFilters}
                  >
                    <FilterX size={14} />
                    Clear All
                  </button>
                )}
              </div>
            </div>

            <div className="domain-chip-row">
              {domains.map((domain) => {
                const active = selectedDomainIds.includes(domain.id);
                return (
                  <button
                    key={domain.id}
                    type="button"
                    className={`domain-filter-chip ${
                      active ? 'domain-filter-chip--active' : ''
                    }`}
                    onClick={() => toggleDomain(domain.id)}
                  >
                    {domain.name}
                  </button>
                );
              })}
            </div>

            <div className="filters-grid">
              <div className="input-wrap">
                <Search size={15} className="input-wrap__icon" />
                <input
                  type="text"
                  placeholder="Search title, company, or skill..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(0);
                  }}
                />
              </div>

              <select
                className="plain-input"
                aria-label="Work Mode"
                value={workMode}
                onChange={(e) => {
                  setWorkMode(e.target.value);
                  setPage(0);
                }}
              >
                {WORK_MODE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <select
                className="plain-input"
                aria-label="Compensation Type"
                value={compensation}
                onChange={(e) => {
                  setCompensation(e.target.value);
                  setPage(0);
                }}
              >
                {COMPENSATION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <input
                type="number"
                className="plain-input"
                placeholder="Min salary / stipend"
                value={minSalary}
                onChange={(e) => {
                  setMinSalary(e.target.value);
                  setPage(0);
                }}
              />

              <input
                type="text"
                className="plain-input"
                placeholder="Location (city or country)"
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value);
                  setPage(0);
                }}
              />

              <select
                className="plain-input"
                aria-label="Experience Level"
                value={experienceLevel}
                onChange={(e) => {
                  setExperienceLevel(e.target.value);
                  setPage(0);
                }}
              >
                {EXPERIENCE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <select
                className="plain-input"
                aria-label="Sort Opportunities"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(0);
                }}
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    Sort: {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </section>

          <div className="results-bar">
            <span>
              Showing <strong>{result.items.length}</strong> of{' '}
              <strong>{result.totalItems}</strong>{' '}
              {result.totalItems === 1 ? 'opportunity' : 'opportunities'}
            </span>
          </div>

          {loading ? (
            <div className="opp-grid">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="opp-card">
                  <div className="skeleton" style={{ height: 22, width: '60%' }} />
                  <div className="skeleton" style={{ height: 26, width: '90%' }} />
                  <div className="skeleton" style={{ height: 54, width: '100%' }} />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="state-card">
              <div className="state-card__header">
                <AlertCircle size={18} />
                <span>Unable to load opportunities</span>
              </div>
              <p className="state-card__body">{error}</p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => loadOpportunities()}
              >
                <RefreshCw size={14} />
                Retry
              </button>
            </div>
          ) : result.items.length === 0 ? (
            <div className="state-card">
              <div className="state-card__header">
                <FolderOpen size={18} />
                <span>No matching opportunities found</span>
              </div>
              <p className="state-card__body">
                Try clearing some domain, location, or salary filters to broaden your search.
              </p>
              {hasActiveFilters && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={resetFilters}>
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="opp-grid">
                {result.items.map((opp) => (
                  <OpportunityCard
                    key={opp.id}
                    opportunity={opp}
                    isSaved={savedIds.has(opp.id)}
                    applicationStatus={applicationsByOpp[opp.id] || null}
                    onToggleSave={user ? handleToggleSave : null}
                    savingId={savingId}
                  />
                ))}
              </div>

              {result.totalPages > 1 && (
                <div className="pagination-bar">
                  <button
                    type="button"
                    className="btn btn-ghost-bordered btn-sm"
                    disabled={page === 0}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                  >
                    Previous
                  </button>
                  <span>
                    Page {page + 1} of {result.totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost-bordered btn-sm"
                    disabled={page + 1 >= result.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
