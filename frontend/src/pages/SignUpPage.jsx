import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import GoogleAuthButton from '../components/GoogleAuthButton';
import { useAuth } from '../context/AuthContext';

export default function SignUpPage() {
  const { signUp, signInWithGoogle, user, profile, loading, isConfigured } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmationSentTo, setConfirmationSentTo] = useState('');

  useEffect(() => {
    if (!loading && user && profile) {
      navigate(profile.onboardingCompleted ? '/dashboard' : '/onboarding', { replace: true });
    }
  }, [loading, user, profile, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!email.trim()) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await signUp({ email, password, fullName });
      if (data?.session) {
        navigate('/onboarding', { replace: true });
      } else {
        setConfirmationSentTo(email.trim());
      }
    } catch (err) {
      setError(err.message || 'Unable to create your account. Please try again.');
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
            <span className="auth-shell__badge">Get Started</span>
            <h1>Create your NEXIQ account</h1>
            <p className="auth-shell__desc">
              Join NEXIQ to discover internships and jobs tailored to your skills and domains.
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

          {confirmationSentTo ? (
            <div className="state-card">
              <div className="state-card__header">
                <CheckCircle2 size={18} />
                <span>Verify your email address</span>
              </div>
              <p className="state-card__body">
                We sent a confirmation link to <strong>{confirmationSentTo}</strong>. Open the
                link in your inbox, then log in to complete your onboarding profile.
              </p>
              <Link to="/login" className="btn btn-primary" style={{ marginTop: 6 }}>
                Proceed to Log In
                <ArrowRight size={16} />
              </Link>
            </div>
          ) : (
            <>
              <GoogleAuthButton
                onClick={handleGoogleSignIn}
                disabled={!isConfigured || submitting}
                loading={googleSubmitting}
              />
              <div className="auth-divider">
                <span>or sign up with email</span>
              </div>
              <form onSubmit={handleSubmit} className="auth-form" noValidate>
                <div className="form-field">
                  <label htmlFor="signup-name">Full Name</label>
                  <div className="input-wrap">
                    <User size={16} className="input-wrap__icon" />
                    <input
                      id="signup-name"
                      type="text"
                      autoComplete="name"
                      placeholder="Ada Lovelace"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-field">
                  <label htmlFor="signup-email">Email Address</label>
                  <div className="input-wrap">
                    <Mail size={16} className="input-wrap__icon" />
                    <input
                      id="signup-email"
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
                  <label htmlFor="signup-password">Password</label>
                  <div className="input-wrap">
                    <Lock size={16} className="input-wrap__icon" />
                    <input
                      id="signup-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Minimum 6 characters"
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

                <div className="form-field">
                  <label htmlFor="signup-confirm">Confirm Password</label>
                  <div className="input-wrap">
                    <Lock size={16} className="input-wrap__icon" />
                    <input
                      id="signup-confirm"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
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
                      Creating account...
                    </>
                  ) : (
                    <>
                      Sign Up
                      <ArrowRight size={17} />
                    </>
                  )}
                </button>
              </form>
            </>
          )}

          <p className="auth-card__footer">
            Already have an account?{' '}
            <Link to="/login" className="form-link">
              Log In
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
