import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Bot, Loader2, Send, ShieldCheck, Sparkles } from 'lucide-react';
import { fetchAiUsage, sendAiChat } from '../../api/careerApi';

const TOPICS = [
  { id: 'resume', label: 'Resume Improvement', prompt: 'How can I strengthen my resume for my target domain?' },
  { id: 'interview', label: 'Interview Preparation', prompt: 'Create a focused interview preparation checklist for my profile.' },
  { id: 'skills', label: 'Skill Recommendations', prompt: 'Which skills should I prioritize next based on my current skills?' },
  { id: 'roadmap', label: 'Career Roadmap', prompt: 'Give me a 6-week roadmap toward an internship or entry-level role.' },
  { id: 'jd', label: 'Job Description Clarity', prompt: 'Break down the key requirements from the job description I pasted below.' },
  { id: 'projects', label: 'Project Recommendations', prompt: 'Suggest two portfolio projects that will close gaps for my target role.' },
];

export default function AiAssistantSection({ token }) {
  const [usage, setUsage] = useState({
    dailyLimit: 15,
    usedToday: 0,
    remainingToday: 15,
    providerMode: 'nexiq-structured-advisor',
  });
  const [topic, setTopic] = useState('resume');
  const [message, setMessage] = useState('');
  const [contextText, setContextText] = useState('');
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const loadUsage = useCallback(async () => {
    try {
      const data = await fetchAiUsage(token);
      setUsage(data);
    } catch {
      // Keep default usage state if transient fetch fails
    }
  }, [token]);

  useEffect(() => {
    loadUsage();
  }, [loadUsage]);

  const handleSend = async (e) => {
    e.preventDefault();
    setError('');
    if (!message.trim()) {
      setError('Please enter a career question.');
      return;
    }

    const userPrompt = message.trim();
    setMessages((prev) => [...prev, { role: 'user', text: userPrompt, topic }]);
    setMessage('');
    setSending(true);

    try {
      const res = await sendAiChat(token, {
        message: userPrompt,
        topic,
        contextText: contextText.trim() || null,
      });
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: res.reply, providerMode: res.providerMode },
      ]);
      setUsage({
        dailyLimit: res.dailyLimit,
        usedToday: res.usedToday,
        remainingToday: res.remainingToday,
        providerMode: res.providerMode,
      });
    } catch (err) {
      setError(err.message || 'Unable to process AI request.');
    } finally {
      setSending(false);
    }
  };

  const quotaPct = Math.min(100, Math.round((usage.usedToday / Math.max(1, usage.dailyLimit)) * 100));

  return (
    <div className="dash-section">
      <div className="dash-section__head">
        <div>
          <h2>AI Career Assistant</h2>
          <p className="muted-text">
            Backend-secured career guidance for resumes, interviews, roadmaps, and job descriptions.
          </p>
        </div>
        <span className="completion-badge">
          {usage.remainingToday} / {usage.dailyLimit} left today
        </span>
      </div>

      <div className="dashboard-card">
        <div className="ai-usage-row">
          <div className="ai-usage-meta">
            <ShieldCheck size={16} />
            <span>
              Secured via Spring Boot API · Mode: <strong>{usage.providerMode}</strong>
            </span>
          </div>
          <span className="muted-text">
            Daily limit: {usage.usedToday} / {usage.dailyLimit} requests used
          </span>
        </div>
        <div className="completion-bar">
          <div className="completion-bar__fill" style={{ width: `${quotaPct}%` }} />
        </div>
      </div>

      <div className="toggle-pill-group">
        {TOPICS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`toggle-pill ${topic === item.id ? 'toggle-pill--active' : ''}`}
            onClick={() => {
              setTopic(item.id);
              if (!message.trim()) {
                setMessage(item.prompt);
              }
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="form-alert form-alert--error">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      <div className="dashboard-card ai-chat-box">
        <div className="ai-messages">
          {messages.length === 0 ? (
            <div className="ai-empty">
              <Sparkles size={20} />
              <p>
                Choose a topic above or ask a question about your resume, target role, interview
                prep, or a job description.
              </p>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div key={idx} className={`ai-msg ai-msg--${msg.role}`}>
                <div className="ai-msg__label">
                  {msg.role === 'user' ? 'You' : (
                    <>
                      <Bot size={14} /> NEXIQ Assistant
                    </>
                  )}
                </div>
                <pre className="ai-msg__text">{msg.text}</pre>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleSend} className="ai-form">
          <div className="form-field">
            <label htmlFor="ai-context">Optional Job Description or Resume Snippet</label>
            <textarea
              id="ai-context"
              rows={2}
              className="plain-input"
              placeholder="Paste a job description or resume bullet for tailored feedback..."
              value={contextText}
              onChange={(e) => setContextText(e.target.value)}
            />
          </div>

          <div className="ai-input-row">
            <input
              type="text"
              className="plain-input"
              placeholder="Ask the NEXIQ Career Assistant..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              disabled={sending || usage.remainingToday <= 0}
            />
            <button
              type="submit"
              className="btn btn-primary"
              disabled={sending || usage.remainingToday <= 0}
            >
              {sending ? <Loader2 size={16} className="spin" /> : <Send size={16} />}
              Send
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
