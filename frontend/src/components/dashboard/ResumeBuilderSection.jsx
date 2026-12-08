import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FilePlus2,
  Loader2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { createResume, deleteResume, fetchResumes, updateResume } from '../../api/careerApi';
import { exportResumeToPdf } from '../../utils/resumePdf';

const TEMPLATES = [
  { id: 'classic', label: 'Executive Classic' },
  { id: 'minimal', label: 'Modern Minimal' },
  { id: 'technical', label: 'Technical Compact' },
];

function createEmptyResumeData(profile) {
  return {
    personal: {
      fullName: profile?.fullName || '',
      email: profile?.email || '',
      phone: profile?.phone || '',
      location: [profile?.location, profile?.country].filter(Boolean).join(', '),
    },
    objective: profile?.bio || '',
    education: profile?.college
      ? [
          {
            degree: [profile.degree, profile.branch].filter(Boolean).join(' in '),
            institution: profile.college,
            period: profile.graduationYear ? `Class of ${profile.graduationYear}` : '',
            score: '',
          },
        ]
      : [],
    skills: Array.isArray(profile?.skills) ? [...profile.skills] : [],
    projects: [],
    experience: [],
    certifications: [],
    achievements: [],
    links: {
      linkedin: '',
      github: '',
      portfolio: '',
    },
  };
}

export default function ResumeBuilderSection({ token, profile }) {
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState(null);

  const [resumeTitle, setResumeTitle] = useState('My ATS Resume');
  const [templateName, setTemplateName] = useState('classic');
  const [data, setData] = useState(() => createEmptyResumeData(profile));

  const [skillInput, setSkillInput] = useState('');
  const [certInput, setCertInput] = useState('');
  const [achInput, setAchInput] = useState('');

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadResumes = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchResumes(token);
      setResumes(list);
      if (list.length > 0) {
        const first = list[0];
        setActiveId(first.id);
        setResumeTitle(first.resumeTitle);
        setTemplateName(first.templateName || 'classic');
        setData({
          ...createEmptyResumeData(profile),
          ...(first.resumeData || {}),
        });
      }
    } catch (err) {
      setError(err.message || 'Unable to load resumes.');
    } finally {
      setLoading(false);
    }
  }, [token, profile]);

  useEffect(() => {
    loadResumes();
  }, [loadResumes]);

  const selectResume = (resume) => {
    setActiveId(resume.id);
    setResumeTitle(resume.resumeTitle);
    setTemplateName(resume.templateName || 'classic');
    setData({
      ...createEmptyResumeData(profile),
      ...(resume.resumeData || {}),
    });
    setMessage('');
    setError('');
  };

  const handleCreateNew = () => {
    setActiveId(null);
    setResumeTitle('New ATS Resume');
    setTemplateName('classic');
    setData(createEmptyResumeData(profile));
    setMessage('');
    setError('');
  };

  const handleSave = async () => {
    setError('');
    setMessage('');
    if (!resumeTitle.trim()) {
      setError('Resume title is required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        resumeTitle: resumeTitle.trim(),
        templateName,
        resumeData: data,
      };
      if (activeId) {
        const updated = await updateResume(token, activeId, payload);
        setResumes((prev) => prev.map((r) => (r.id === activeId ? updated : r)));
        setMessage('Resume changes saved.');
      } else {
        const created = await createResume(token, payload);
        setResumes((prev) => [created, ...prev]);
        setActiveId(created.id);
        setMessage('Resume created and saved.');
      }
    } catch (err) {
      setError(err.message || 'Unable to save resume.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!id) return;
    try {
      await deleteResume(token, id);
      const remaining = resumes.filter((r) => r.id !== id);
      setResumes(remaining);
      if (activeId === id) {
        if (remaining.length > 0) {
          selectResume(remaining[0]);
        } else {
          handleCreateNew();
        }
      }
    } catch (err) {
      setError(err.message || 'Unable to delete resume.');
    }
  };

  const updatePersonal = (field, value) => {
    setData((prev) => ({
      ...prev,
      personal: { ...prev.personal, [field]: value },
    }));
  };

  const updateLinks = (field, value) => {
    setData((prev) => ({
      ...prev,
      links: { ...prev.links, [field]: value },
    }));
  };

  const addListItem = (key, templateItem) => {
    setData((prev) => ({
      ...prev,
      [key]: [...(prev[key] || []), templateItem],
    }));
  };

  const updateListItem = (key, index, field, value) => {
    setData((prev) => ({
      ...prev,
      [key]: prev[key].map((item, idx) => (idx === index ? { ...item, [field]: value } : item)),
    }));
  };

  const removeListItem = (key, index) => {
    setData((prev) => ({
      ...prev,
      [key]: prev[key].filter((_, idx) => idx !== index),
    }));
  };

  const addStringTag = (key, value, setter) => {
    const cleaned = value.trim();
    if (!cleaned) return;
    setData((prev) => ({
      ...prev,
      [key]: prev[key].includes(cleaned) ? prev[key] : [...prev[key], cleaned],
    }));
    setter('');
  };

  return (
    <div className="dash-section">
      <div className="dash-section__head">
        <div>
          <h2>ATS-Friendly Resume Builder</h2>
          <p className="muted-text">
            Build structured resumes with live preview, clean templates, and selectable-text PDF
            export. Only your verified input is included.
          </p>
        </div>
        <div className="dash-hero__actions">
          <button type="button" className="btn btn-ghost-bordered btn-sm" onClick={handleCreateNew}>
            <FilePlus2 size={15} />
            New Resume
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? <Loader2 size={15} className="spin" /> : <Save size={15} />}
            Save
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={async () => {
              try {
                await exportResumeToPdf(resumeTitle, data);
              } catch (error) {
                setError(error.message || 'Unable to export the resume PDF.');
              }
            }}
          >
            <Download size={15} />
            Download PDF
          </button>
        </div>
      </div>

      {resumes.length > 0 && (
        <div className="saved-resumes-bar">
          {resumes.map((r) => (
            <div
              key={r.id}
              className={`resume-tab ${activeId === r.id ? 'resume-tab--active' : ''}`}
            >
              <button type="button" onClick={() => selectResume(r)}>
                {r.resumeTitle}
              </button>
              <button
                type="button"
                aria-label={`Delete ${r.resumeTitle}`}
                onClick={() => handleDelete(r.id)}
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
      )}

      {message && (
        <div className="feedback-pill">
          <CheckCircle2 size={15} />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="form-alert form-alert--error">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="skeleton" style={{ height: 240, borderRadius: 18 }} />
      ) : (
        <div className="resume-workspace">
          {/* Editor Column */}
          <div className="resume-editor">
            <div className="dashboard-card">
              <div className="form-grid-2">
                <div className="form-field">
                  <label>Resume Title</label>
                  <input
                    type="text"
                    className="plain-input"
                    value={resumeTitle}
                    onChange={(e) => setResumeTitle(e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label>ATS Template</label>
                  <select
                    className="plain-input"
                    value={templateName}
                    onChange={(e) => setTemplateName(e.target.value)}
                  >
                    {TEMPLATES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="dashboard-card">
              <h3>Personal Information &amp; Links</h3>
              <div className="form-grid-2">
                <div className="form-field">
                  <label>Full Name</label>
                  <input
                    type="text"
                    className="plain-input"
                    value={data.personal.fullName}
                    onChange={(e) => updatePersonal('fullName', e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label>Email</label>
                  <input
                    type="email"
                    className="plain-input"
                    value={data.personal.email}
                    onChange={(e) => updatePersonal('email', e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label>Phone</label>
                  <input
                    type="text"
                    className="plain-input"
                    value={data.personal.phone}
                    onChange={(e) => updatePersonal('phone', e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label>Location</label>
                  <input
                    type="text"
                    className="plain-input"
                    value={data.personal.location}
                    onChange={(e) => updatePersonal('location', e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label>LinkedIn URL</label>
                  <input
                    type="url"
                    className="plain-input"
                    placeholder="https://linkedin.com/in/..."
                    value={data.links.linkedin}
                    onChange={(e) => updateLinks('linkedin', e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label>GitHub URL</label>
                  <input
                    type="url"
                    className="plain-input"
                    placeholder="https://github.com/..."
                    value={data.links.github}
                    onChange={(e) => updateLinks('github', e.target.value)}
                  />
                </div>
              </div>
              <div className="form-field">
                <label>Portfolio / Website URL</label>
                <input
                  type="url"
                  className="plain-input"
                  placeholder="https://..."
                  value={data.links.portfolio}
                  onChange={(e) => updateLinks('portfolio', e.target.value)}
                />
              </div>
              <div className="form-field">
                <label>Career Objective</label>
                <textarea
                  rows={2}
                  className="plain-input"
                  placeholder="Concise statement of your target role and core strengths..."
                  value={data.objective}
                  onChange={(e) => setData((prev) => ({ ...prev, objective: e.target.value }))}
                />
              </div>
            </div>

            {/* Education */}
            <div className="dashboard-card">
              <div className="resume-block-head">
                <h3>Education</h3>
                <button
                  type="button"
                  className="btn btn-ghost-bordered btn-sm"
                  onClick={() =>
                    addListItem('education', {
                      degree: '',
                      institution: '',
                      period: '',
                      score: '',
                    })
                  }
                >
                  <Plus size={14} /> Add Education
                </button>
              </div>
              {data.education.map((edu, idx) => (
                <div key={idx} className="resume-subitem">
                  <div className="form-grid-2">
                    <input
                      type="text"
                      className="plain-input"
                      placeholder="Degree & Major"
                      value={edu.degree}
                      onChange={(e) => updateListItem('education', idx, 'degree', e.target.value)}
                    />
                    <input
                      type="text"
                      className="plain-input"
                      placeholder="Institution"
                      value={edu.institution}
                      onChange={(e) =>
                        updateListItem('education', idx, 'institution', e.target.value)
                      }
                    />
                    <input
                      type="text"
                      className="plain-input"
                      placeholder="Period (e.g., 2023 – 2027)"
                      value={edu.period}
                      onChange={(e) => updateListItem('education', idx, 'period', e.target.value)}
                    />
                    <input
                      type="text"
                      className="plain-input"
                      placeholder="CGPA / Grade (optional)"
                      value={edu.score}
                      onChange={(e) => updateListItem('education', idx, 'score', e.target.value)}
                    />
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost-bordered btn-sm"
                    onClick={() => removeListItem('education', idx)}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            {/* Technical Skills */}
            <div className="dashboard-card">
              <h3>Technical Skills</h3>
              <div className="skill-input-row">
                <input
                  type="text"
                  className="plain-input"
                  placeholder="Add technical skill..."
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addStringTag('skills', skillInput, setSkillInput);
                    }
                  }}
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => addStringTag('skills', skillInput, setSkillInput)}
                >
                  Add
                </button>
              </div>
              <div className="chip-group">
                {data.skills.map((skill) => (
                  <span key={skill} className="skill-chip">
                    {skill}
                    <button
                      type="button"
                      onClick={() =>
                        setData((prev) => ({
                          ...prev,
                          skills: prev.skills.filter((s) => s !== skill),
                        }))
                      }
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Projects */}
            <div className="dashboard-card">
              <div className="resume-block-head">
                <h3>Projects</h3>
                <button
                  type="button"
                  className="btn btn-ghost-bordered btn-sm"
                  onClick={() =>
                    addListItem('projects', { name: '', tech: '', summary: '' })
                  }
                >
                  <Plus size={14} /> Add Project
                </button>
              </div>
              {data.projects.map((proj, idx) => (
                <div key={idx} className="resume-subitem">
                  <div className="form-grid-2">
                    <input
                      type="text"
                      className="plain-input"
                      placeholder="Project Name"
                      value={proj.name}
                      onChange={(e) => updateListItem('projects', idx, 'name', e.target.value)}
                    />
                    <input
                      type="text"
                      className="plain-input"
                      placeholder="Technologies Used"
                      value={proj.tech}
                      onChange={(e) => updateListItem('projects', idx, 'tech', e.target.value)}
                    />
                  </div>
                  <textarea
                    rows={2}
                    className="plain-input"
                    placeholder="Impact & key implementation details..."
                    value={proj.summary}
                    onChange={(e) => updateListItem('projects', idx, 'summary', e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn btn-ghost-bordered btn-sm"
                    onClick={() => removeListItem('projects', idx)}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            {/* Experience */}
            <div className="dashboard-card">
              <div className="resume-block-head">
                <h3>Experience</h3>
                <button
                  type="button"
                  className="btn btn-ghost-bordered btn-sm"
                  onClick={() =>
                    addListItem('experience', { role: '', company: '', period: '', summary: '' })
                  }
                >
                  <Plus size={14} /> Add Experience
                </button>
              </div>
              {data.experience.map((exp, idx) => (
                <div key={idx} className="resume-subitem">
                  <div className="form-grid-2">
                    <input
                      type="text"
                      className="plain-input"
                      placeholder="Role / Title"
                      value={exp.role}
                      onChange={(e) => updateListItem('experience', idx, 'role', e.target.value)}
                    />
                    <input
                      type="text"
                      className="plain-input"
                      placeholder="Organization"
                      value={exp.company}
                      onChange={(e) => updateListItem('experience', idx, 'company', e.target.value)}
                    />
                  </div>
                  <input
                    type="text"
                    className="plain-input"
                    placeholder="Dates (e.g., May 2025 – Aug 2025)"
                    value={exp.period}
                    onChange={(e) => updateListItem('experience', idx, 'period', e.target.value)}
                  />
                  <textarea
                    rows={2}
                    className="plain-input"
                    placeholder="Responsibilities & measurable results..."
                    value={exp.summary}
                    onChange={(e) => updateListItem('experience', idx, 'summary', e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn btn-ghost-bordered btn-sm"
                    onClick={() => removeListItem('experience', idx)}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            {/* Certifications & Achievements */}
            <div className="dashboard-card">
              <h3>Certifications &amp; Achievements</h3>
              <div className="skill-input-row">
                <input
                  type="text"
                  className="plain-input"
                  placeholder="Add certification..."
                  value={certInput}
                  onChange={(e) => setCertInput(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => addStringTag('certifications', certInput, setCertInput)}
                >
                  Add Cert
                </button>
              </div>
              <div className="chip-group">
                {data.certifications.map((c) => (
                  <span key={c} className="info-chip">
                    {c}{' '}
                    <button
                      type="button"
                      className="inline-x"
                      onClick={() =>
                        setData((prev) => ({
                          ...prev,
                          certifications: prev.certifications.filter((item) => item !== c),
                        }))
                      }
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>

              <div className="skill-input-row" style={{ marginTop: 8 }}>
                <input
                  type="text"
                  className="plain-input"
                  placeholder="Add achievement or award..."
                  value={achInput}
                  onChange={(e) => setAchInput(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => addStringTag('achievements', achInput, setAchInput)}
                >
                  Add Award
                </button>
              </div>
              <div className="chip-group">
                {data.achievements.map((a) => (
                  <span key={a} className="info-chip info-chip--soft">
                    {a}{' '}
                    <button
                      type="button"
                      className="inline-x"
                      onClick={() =>
                        setData((prev) => ({
                          ...prev,
                          achievements: prev.achievements.filter((item) => item !== a),
                        }))
                      }
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Live ATS Preview Column */}
          <aside className="resume-preview-wrap">
            <div className={`resume-sheet resume-sheet--${templateName}`}>
              <header className="resume-sheet__header">
                <h2>{data.personal.fullName || 'Your Full Name'}</h2>
                <p>
                  {[data.personal.email, data.personal.phone, data.personal.location]
                    .filter(Boolean)
                    .join(' · ') || 'Email · Phone · Location'}
                </p>
                {(data.links.linkedin || data.links.github || data.links.portfolio) && (
                  <p className="resume-sheet__links">
                    {[
                      data.links.linkedin && `LinkedIn: ${data.links.linkedin}`,
                      data.links.github && `GitHub: ${data.links.github}`,
                      data.links.portfolio && `Portfolio: ${data.links.portfolio}`,
                    ]
                      .filter(Boolean)
                      .join(' | ')}
                  </p>
                )}
              </header>

              {data.objective && (
                <section>
                  <h4>Career Objective</h4>
                  <p>{data.objective}</p>
                </section>
              )}

              {data.education.length > 0 && (
                <section>
                  <h4>Education</h4>
                  {data.education.map((edu, idx) => (
                    <div key={idx} className="resume-sheet__item">
                      <strong>
                        {[edu.degree, edu.institution].filter(Boolean).join(' — ')}
                      </strong>
                      <span>{[edu.period, edu.score].filter(Boolean).join(' · ')}</span>
                    </div>
                  ))}
                </section>
              )}

              {data.skills.length > 0 && (
                <section>
                  <h4>Technical Skills</h4>
                  <p>{data.skills.join(', ')}</p>
                </section>
              )}

              {data.experience.length > 0 && (
                <section>
                  <h4>Experience</h4>
                  {data.experience.map((exp, idx) => (
                    <div key={idx} className="resume-sheet__item">
                      <strong>
                        {[exp.role, exp.company].filter(Boolean).join(' — ')}
                      </strong>
                      {exp.period && <span>{exp.period}</span>}
                      {exp.summary && <p>{exp.summary}</p>}
                    </div>
                  ))}
                </section>
              )}

              {data.projects.length > 0 && (
                <section>
                  <h4>Projects</h4>
                  {data.projects.map((proj, idx) => (
                    <div key={idx} className="resume-sheet__item">
                      <strong>
                        {[proj.name, proj.tech].filter(Boolean).join(' | ')}
                      </strong>
                      {proj.summary && <p>{proj.summary}</p>}
                    </div>
                  ))}
                </section>
              )}

              {data.certifications.length > 0 && (
                <section>
                  <h4>Certifications</h4>
                  <ul>
                    {data.certifications.map((c, idx) => (
                      <li key={idx}>{c}</li>
                    ))}
                  </ul>
                </section>
              )}

              {data.achievements.length > 0 && (
                <section>
                  <h4>Achievements</h4>
                  <ul>
                    {data.achievements.map((a, idx) => (
                      <li key={idx}>{a}</li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
