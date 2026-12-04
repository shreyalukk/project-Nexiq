import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2, Lock } from 'lucide-react';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

export default function ResetPasswordPage() {
  const { user, updatePassword } = useAuth();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [updated, setUpdated] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await updatePassword(password);
      setUpdated(true);
      setTimeout(() => navigate('/dashboard', { replace: true }), 1200);
    } catch (err) {
      setError(err.message || 'Unable to update password. Please request a fresh reset link.');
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
            <span className="auth-shell__badge">Update Password</span>
            <h1>Set a new password</h1>
            <p className="auth-shell__desc">
              Choose a strong password to secure your NEXIQ account.
            </p>
          </div>

          {error && (
            <div className="form-alert form-alert--error" role="alert">
              <AlertCircle size={17} />
              <span>{error}</span>
            </div>
          )}

          {!user ? (
            <div className="state-card">
              <div className="state-card__header">
                <AlertCircle size={18} />
                <span>Active recovery link required</span>
              </div>
              <p className="state-card__body">
                Open the password reset link sent to your email or request a new one below.
              </p>
              <Link to="/forgot-password" className="btn btn-primary" style={{ marginTop: 6 }}>
                Request Reset Link
              </Link>
            </div>
          ) : updated ? (
            <div className="state-card">
              <div className="state-card__header">
                <CheckCircle2 size={18} />
                <span>Password updated</span>
              </div>
              <p className="state-card__body">Redirecting you to your NEXIQ dashboard...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="auth-form" noValidate>
              <div className="form-field">
                <label htmlFor="new-password">New Password</label>
                <div className="input-wrap">
                  <Lock size={16} className="input-wrap__icon" />
                  <input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Minimum 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="confirm-new-password">Confirm New Password</label>
                <div className="input-wrap">
                  <Lock size={16} className="input-wrap__icon" />
                  <input
                    id="confirm-new-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Re-enter new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-lg auth-submit"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 size={18} className="spin" />
                    Updating password...
                  </>
                ) : (
                  'Save New Password'
                )}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
