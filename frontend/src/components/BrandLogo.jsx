import { Link } from 'react-router-dom';

export default function BrandLogo({ size = 40, showTagline = false }) {
  return (
    <Link to="/" className="brand-logo" aria-label="NEXIQ Home">
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="nexiqBg" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#9b55df" />
            <stop offset="100%" stopColor="#e475c8" />
          </linearGradient>
        </defs>
        <rect
          width="36"
          height="36"
          rx="10"
          fill="url(#nexiqBg)"
          stroke="#ffffff"
          strokeOpacity="0.45"
        />
        <path
          d="M11 26V10L25 26V10"
          stroke="#ffffff"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="25" cy="10" r="2.6" fill="#ffffff" />
      </svg>
      <span className="brand-logo__text">
        <span className="brand-logo__name">NEXIQ</span>
        {showTagline && (
          <span className="brand-logo__tagline">Discover. Connect. Grow.</span>
        )}
      </span>
    </Link>
  );
}
