import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, Mail } from 'lucide-react';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

export default function ForgotPasswordPage() {
  const { sendPasswordReset, isConfigured } = useAuth();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim()) {
      setError('Please enter the email address associated with your account.');
      return;
    }

    setSubmitting(true);
    try {
      await sendPasswordReset(email);
      setSent(true);
    } catch (err) {
      setError(err.message || 'Unable to send reset email.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="single-page-shell">
      <Navbar />
      <main className="auth-shell">
        <div className="auth-card animate-in">
          <div className="auth-card__header">
            <span className="auth-shell__badge">Password Recovery</span>
            <h1>Reset your password</h1>
            <p className="auth-shell__desc">
              Enter your account email and we will send a secure password reset link.
            </p>
          </div>

          {error && (
            <div className="form-alert form-alert--error" role="alert">
              <AlertCircle size={17} />
              <span>{error}</span>
            </div>
          )}

          {sent ? (
            <div className="state-card">
              <div className="state-card__header">
                <CheckCircle2 size={18} />
                <span>Reset link sent</span>
              </div>
              <p className="state-card__body">
                If an account exists for <strong>{email.trim()}</strong>, you will receive an
                email with instructions to set a new password.
              </p>
              <Link to="/login" className="btn btn-primary" style={{ marginTop: 6 }}>
                <ArrowLeft size={16} />
                Back to Log In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="auth-form" noValidate>
              <div className="form-field">
                <label htmlFor="reset-email">Email Address</label>
                <div className="input-wrap">
                  <Mail size={16} className="input-wrap__icon" />
                  <input
                    id="reset-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-lg auth-submit"
                disabled={submitting || !isConfigured}
              >
                {submitting ? (
                  <>
                    <Loader2 size={18} className="spin" />
                    Sending link...
                  </>
                ) : (
                  'Send Reset Link'
                )}
              </button>
            </form>
          )}

          <p className="auth-card__footer">
            Remembered your password?{' '}
            <Link to="/login" className="form-link">
              Log In
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
