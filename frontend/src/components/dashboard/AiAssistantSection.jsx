import { useEffect, useState } from 'react';
import { AlertCircle, Bot, Loader2, Send } from 'lucide-react';
import { fetchAiUsage, sendAiChat } from '../../api/careerApi';

const TOPICS = [
  { value: 'resume', label: 'Resume review' },
  { value: 'interview', label: 'Interview preparation' },
  { value: 'job description', label: 'Understand a job description' },
  { value: 'roadmap', label: 'Career roadmap' },
  { value: 'project', label: 'Project ideas' },
];

export default function AiAssistantSection({ token }) {
  const [usage, setUsage] = useState(null);
  const [topic, setTopic] = useState('resume');
  const [message, setMessage] = useState('');
  const [contextText, setContextText] = useState('');
  const [reply, setReply] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    fetchAiUsage(token, controller.signal)
      .then(setUsage)
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message || 'Unable to load AI usage.');
      });
    return () => controller.abort();
  }, [token]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await sendAiChat(token, {
        topic,
        message: message.trim(),
        contextText: contextText.trim() || null,
      });
      setReply(result.reply);
      setUsage((prev) => ({
        ...(prev || {}),
        dailyLimit: result.dailyLimit,
        usedToday: result.usedToday,
        remainingToday: result.remainingToday,
        providerMode: result.providerMode,
      }));
    } catch (err) {
      setError(err.message || 'Unable to send your AI request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dash-section">
      <div className="dash-section__head">
        <div>
          <h2>AI Career Assistant</h2>
          <p className="muted-text">
            Get structured guidance for resumes, interviews, job descriptions, and learning plans.
            Review every response before acting on it.
          </p>
        </div>
        {usage && (
          <span className="completion-badge">
            {usage.remainingToday ?? 0} of {usage.dailyLimit ?? 0} requests remaining today
          </span>
        )}
      </div>

      {error && (
        <div className="form-alert form-alert--error">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      <div className="ai-layout">
        <form className="dashboard-card ai-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="ai-topic">What do you want help with?</label>
            <select
              id="ai-topic"
              className="plain-input"
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
            >
              {TOPICS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="ai-message">Your question</label>
            <textarea
              id="ai-message"
              className="plain-input"
              rows={5}
              required
              maxLength={3000}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Example: Review my project bullet and suggest an ATS-friendly rewrite..."
            />
          </div>
          <div className="form-field">
            <label htmlFor="ai-context">Optional context</label>
            <textarea
              id="ai-context"
              className="plain-input"
              rows={4}
              maxLength={4000}
              value={contextText}
              onChange={(event) => setContextText(event.target.value)}
              placeholder="Paste a job description or resume text you want analyzed..."
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading || !message.trim()}>
            {loading ? <Loader2 size={16} className="spin" /> : <Send size={16} />}
            Send to Career Assistant
          </button>
        </form>

        <div className="dashboard-card ai-response">
          <div className="dashboard-card__head">
            <Bot size={18} />
            <h3>Assistant Response</h3>
            {usage?.providerMode && <span className="opp-badge opp-badge--domain">{usage.providerMode}</span>}
          </div>
          {reply ? (
            <pre>{reply}</pre>
          ) : (
            <p className="muted-text">Submit a question to receive practical, editable guidance.</p>
          )}
        </div>
      </div>
    </div>
  );
}
