import { useCallback, useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import HeroSection from '../components/HeroSection';
import { fetchPlatformStats } from '../api/publicApi';

export default function LandingPage() {
  const [statsState, setStatsState] = useState({
    data: null,
    loading: true,
    error: null,
  });

  const loadStats = useCallback(async (signal) => {
    setStatsState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await fetchPlatformStats(signal);
      setStatsState({ data, loading: false, error: null });
    } catch (err) {
      if (err.name === 'AbortError') return;
      setStatsState({
        data: null,
        loading: false,
        error: err.message || 'Unable to load live opportunity counts.',
      });
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadStats(controller.signal);
    return () => controller.abort();
  }, [loadStats]);

  return (
    <div className="single-page-shell">
      <Navbar />
      <main className="single-page-main">
        <HeroSection
          stats={statsState.data}
          loading={statsState.loading}
          error={statsState.error}
          onRetry={() => loadStats()}
        />
      </main>
    </div>
  );
}
