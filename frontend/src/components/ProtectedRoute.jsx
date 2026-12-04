import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, requireOnboarding = false }) {
  const { user, profile, loading, profileLoading } = useAuth();
  const location = useLocation();

  if (loading || (user && profileLoading && !profile)) {
    return (
      <div className="single-page-shell">
        <div className="auth-shell">
          <div className="loading-panel" role="status" aria-live="polite">
            <Loader2 size={28} className="spin" />
            <span>Verifying your NEXIQ session...</span>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requireOnboarding && profile && !profile.onboardingCompleted) {
    return <Navigate to="/onboarding" replace />;
  }

  return children;
}
