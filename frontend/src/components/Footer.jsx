import { Link } from 'react-router-dom';
import BrandLogo from './BrandLogo';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div className="footer__brand">
          <BrandLogo dark showTagline />
          <p className="footer__summary">
            A career-tech platform built on Java Spring Boot, React, and Supabase PostgreSQL to
            help learners discover opportunities, close skill gaps, and grow with confidence.
          </p>
        </div>

        <div className="footer__col">
          <h4>Platform</h4>
          <ul>
            <li>
              <a href="#features">Features</a>
            </li>
            <li>
              <a href="#domains">Career Domains</a>
            </li>
            <li>
              <a href="#how-it-works">How It Works</a>
            </li>
            <li>
              <a href="#about">About Us</a>
            </li>
          </ul>
        </div>

        <div className="footer__col">
          <h4>Account</h4>
          <ul>
            <li>
              <Link to="/signup">Create Account</Link>
            </li>
            <li>
              <Link to="/login">Sign In</Link>
            </li>
          </ul>
        </div>

        <div className="footer__col">
          <h4>Legal &amp; Support</h4>
          <ul>
            <li>
              <Link to="/privacy">Privacy Policy</Link>
            </li>
            <li>
              <Link to="/terms">Terms of Use</Link>
            </li>
            <li>
              <Link to="/disclaimer">Disclaimer</Link>
            </li>
            <li>
              <a href="mailto:support@nexiq.app">Contact Support</a>
            </li>
          </ul>
        </div>

        <div className="footer__col">
          <h4>Architecture</h4>
          <ul>
            <li>Java Spring Boot REST API</li>
            <li>React + Vite Frontend</li>
            <li>Supabase PostgreSQL &amp; Auth</li>
          </ul>
        </div>
      </div>

      <div className="container footer__bottom">
        <p>© {new Date().getFullYear()} NEXIQ — Discover. Connect. Grow.</p>
        <p>Built with strict data integrity and user-scoped security.</p>
      </div>
    </footer>
  );
}
