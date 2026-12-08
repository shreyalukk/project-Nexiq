import { Component } from 'react';

export default class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('NEXIQ application error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="auth-shell" role="alert">
          <section className="auth-card">
            <h1>Something went wrong</h1>
            <p>Refresh the page to try again.</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => window.location.reload()}
            >
              Refresh
            </button>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}
