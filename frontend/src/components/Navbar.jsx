import { Link, useNavigate } from 'react-router-dom';
import { Compass, LayoutDashboard, LogOut, SlidersHorizontal } from 'lucide-react';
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

        {user && (
          <nav className="navbar__auth-actions" aria-label="Account Navigation">
            <Link to="/opportunities" className="btn btn-ghost-bordered btn-sm">
              <Compass size={15} />
              Opportunities
            </Link>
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
        )}
      </div>
    </header>
  );
}
