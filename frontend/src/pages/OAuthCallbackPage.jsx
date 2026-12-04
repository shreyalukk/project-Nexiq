import { useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function OAuthCallbackPage() {
  const { user, profile, loading, profileLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const error = searchParams.get('error_description') || searchParams.get('error');

  useEffect(() => {
    if (loading || (user && profileLoading)) return;
    if (user) {
      navigate(profile?.onboardingCompleted ? '/dashboard' : '/onboarding', { replace: true });
    }
  }, [loading, user, profileLoading, profile, navigate]);

  if (loading || (user && profileLoading)) {
    return (
      <div className="single-page-shell">
        <main className="auth-shell">
          <div className="loading-panel" role="status" aria-live="polite">
            <Loader2 size={26} className="spin" />
            <span>Completing Google sign-in…</span>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="single-page-shell">
      <main className="auth-shell">
        <section className="auth-card" role="alert">
          <div className="form-alert form-alert--error">
            <AlertCircle size={17} />
            <span>{error || 'Google sign-in did not complete. Please try again.'}</span>
          </div>
          <Link to="/login" className="btn btn-primary">
            Return to log in
          </Link>
        </section>
      </main>
    </div>
  );
}
