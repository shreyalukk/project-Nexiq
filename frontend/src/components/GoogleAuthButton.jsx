export default function GoogleAuthButton({ onClick, disabled = false, loading = false }) {
  return (
    <button
      type="button"
      className="google-auth-button"
      onClick={onClick}
      disabled={disabled || loading}
      aria-busy={loading}
    >
      <span className="google-auth-button__mark" aria-hidden="true">
        G
      </span>
      {loading ? 'Connecting to Google…' : 'Continue with Google'}
    </button>
  );
}
