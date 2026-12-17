import { useState } from 'react';
import { MODAL_DATA, type DetailKey } from './data/rymaeData';
import { NeonThemeProvider } from './context/NeonThemeContext';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { StudioSection } from './components/StudioSection';
import { DisciplinesSection } from './components/DisciplinesSection';
import { CapabilitiesStrip } from './components/CapabilitiesStrip';
import { ExperimentsSection } from './components/ExperimentsSection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { DetailModal } from './components/DetailModal';
import { PrivacyModal } from './components/PrivacyModal';
import { AdminPortalModal } from './components/AdminPortalModal';

export default function App() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeDetailKey, setActiveDetailKey] = useState<DetailKey | null>(null);
  const [selectedService, setSelectedService] = useState('Full Modernisation Suite');
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);

  const activeDetail = activeDetailKey ? MODAL_DATA[activeDetailKey] : null;

  const handleStartBrief = (serviceOption: string) => {
    setSelectedService(serviceOption);
    setActiveDetailKey(null);
    const contactEl = document.getElementById('contact');
    if (contactEl) {
      contactEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <NeonThemeProvider>
      <div className="min-h-screen flex flex-col bg-near-black-violet text-comic-white">
        <Header
          drawerOpen={drawerOpen}
          onOpenDrawer={() => setDrawerOpen(true)}
          onCloseDrawer={() => setDrawerOpen(false)}
        />

        <main className="flex-1">
          <HeroSection />
          <StudioSection />
          <DisciplinesSection onSelectDetail={setActiveDetailKey} />
          <CapabilitiesStrip onSelectDetail={setActiveDetailKey} />
          <ExperimentsSection onSelectDetail={setActiveDetailKey} />
          <ContactSection
            selectedService={selectedService}
            onServiceChange={setSelectedService}
            onOpenPrivacy={() => setPrivacyOpen(true)}
          />
        </main>

        <Footer
          onOpenPrivacy={() => setPrivacyOpen(true)}
          onOpenAdmin={() => setAdminOpen(true)}
        />

        <DetailModal
          item={activeDetail}
          onClose={() => setActiveDetailKey(null)}
          onStartBrief={handleStartBrief}
        />

        <PrivacyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
        <AdminPortalModal open={adminOpen} onClose={() => setAdminOpen(false)} />
      </div>
    </NeonThemeProvider>
  );
}
