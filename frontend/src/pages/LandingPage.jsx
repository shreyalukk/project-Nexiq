import { useCallback, useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import HeroSection from '../components/HeroSection';
import FeaturesSection from '../components/FeaturesSection';
import DomainsSection from '../components/DomainsSection';
import HowItWorksSection from '../components/HowItWorksSection';
import AboutSection from '../components/AboutSection';
import Footer from '../components/Footer';
import { fetchPublicDomains } from '../api/publicApi';

export default function LandingPage() {
  const [domainsState, setDomainsState] = useState({
    data: [],
    loading: true,
    error: null,
  });

  const loadDomains = useCallback(async (signal) => {
    setDomainsState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await fetchPublicDomains(signal);
      setDomainsState({ data: Array.isArray(data) ? data : [], loading: false, error: null });
    } catch (err) {
      if (err.name === 'AbortError') return;
      setDomainsState({
        data: [],
        loading: false,
        error: err.message || 'Unable to load career domains.',
      });
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadDomains(controller.signal);
    return () => controller.abort();
  }, [loadDomains]);

  return (
    <div className="single-page-shell">
      <Navbar />
      <main className="single-page-main">
        <HeroSection />
        <FeaturesSection />
        <DomainsSection
          domains={domainsState.data}
          loading={domainsState.loading}
          error={domainsState.error}
          onRetry={() => loadDomains()}
        />
        <HowItWorksSection />
        <AboutSection />
      </main>
      <Footer />
    </div>
  );
}
