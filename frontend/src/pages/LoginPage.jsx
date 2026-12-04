import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import Navbar from '../components/Navbar';
import GoogleAuthButton from '../components/GoogleAuthButton';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { signIn, signInWithGoogle, user, profile, loading, isConfigured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && user && profile) {
      const target = location.state?.from?.pathname;
      if (profile.onboardingCompleted) {
        navigate(target && target !== '/login' ? target : '/dashboard', { replace: true });
      } else {
        navigate('/onboarding', { replace: true });
      }
    }
  }, [loading, user, profile, navigate, location.state]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const { loadedProfile } = await signIn({ email, password });
      if (loadedProfile && !loadedProfile.onboardingCompleted) {
        navigate('/onboarding', { replace: true });
      } else {
        const target = location.state?.from?.pathname;
        navigate(target && target !== '/login' ? target : '/dashboard', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please verify your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setGoogleSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err.message || 'Unable to continue with Google.');
      setGoogleSubmitting(false);
    }
  };

  return (
    <div className="single-page-shell">
      <Navbar />
      <main className="auth-shell">
        <div className="auth-card animate-in">
          <div className="auth-card__header">
            <span className="auth-shell__badge">Welcome Back</span>
            <h1>Log in to NEXIQ</h1>
            <p className="auth-shell__desc">
              Access your personalized opportunities, skill ratings, and career dashboard.
            </p>
          </div>

          {!isConfigured && (
            <div className="form-alert form-alert--error">
              <AlertCircle size={17} />
              <span>Supabase Auth is not configured. Add a valid project URL and publishable key.</span>
            </div>
          )}

          {error && (
            <div className="form-alert form-alert--error" role="alert">
              <AlertCircle size={17} />
              <span>{error}</span>
            </div>
          )}

          <GoogleAuthButton
            onClick={handleGoogleSignIn}
            disabled={!isConfigured || submitting}
            loading={googleSubmitting}
          />

          <div className="auth-divider"><span>or continue with email</span></div>

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            <div className="form-field">
              <label htmlFor="login-email">Email Address</label>
              <div className="input-wrap">
                <Mail size={16} className="input-wrap__icon" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-field">
              <div className="form-field__label-row">
                <label htmlFor="login-password">Password</label>
                <Link to="/forgot-password" className="form-link">
                  Forgot password?
                </Link>
              </div>
              <div className="input-wrap">
                <Lock size={16} className="input-wrap__icon" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="input-wrap__toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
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
                  Signing in...
                </>
              ) : (
                <>
                  Log In
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          <p className="auth-card__footer">
            New to NEXIQ?{' '}
            <Link to="/signup" className="form-link">
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
