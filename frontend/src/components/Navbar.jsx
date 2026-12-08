import { Link, useNavigate } from 'react-router-dom';
import { LayoutDashboard, LogOut, SlidersHorizontal } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate('/', { replace: true });
  };

  return (
    <header className="navbar navbar--minimal">
      <div className="container navbar__inner">
        <BrandLogo showTagline />

        <nav className="navbar__links" aria-label="Main Navigation">
          {user && <Link to="/opportunities">Opportunities</Link>}
          <Link to="/#domains">Career paths</Link>
          <Link to="/#how-it-works">How it works</Link>
        </nav>

        {user ? (
          <nav className="navbar__auth-actions" aria-label="Account Navigation">
            {profile?.onboardingCompleted && (
              <Link to="/dashboard" className="btn btn-ghost-bordered btn-sm">
                <LayoutDashboard size={15} />
                Dashboard
              </Link>
            )}
            <Link to="/onboarding" className="btn btn-ghost-bordered btn-sm">
              <SlidersHorizontal size={15} />
              Preferences
            </Link>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
              <LogOut size={15} />
              Log Out
            </button>
          </nav>
        ) : (
          <nav className="navbar__auth-actions" aria-label="Account Navigation">
            <Link to="/login" className="navbar__login-link">
              Log In
            </Link>
            <Link to="/signup" className="btn btn-primary btn-sm">
              Sign Up
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
