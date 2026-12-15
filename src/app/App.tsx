import { useEffect, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { AuthProvider, useAuth } from '../lib/auth';
import { firebaseEnabled } from '../lib/firebase';
import { FirebaseFamilyProvider, Loading } from '../lib/firebaseStore';
import { listenForeground } from '../lib/push';
import { LocalFamilyProvider } from '../lib/store';
import { TabBar } from '../ui/TabBar';
import { HomePage } from '../features/home/HomePage';
import { DocumentsPage } from '../features/documents/DocumentsPage';
import { ShoppingPage } from '../features/shopping/ShoppingPage';
import { FamilyPage } from '../features/family/FamilyPage';
import { LoginPage } from '../features/onboarding/LoginPage';
import { SetupFamilyPage } from '../features/onboarding/SetupFamilyPage';
import { InstallBanner } from './InstallBanner';
import { UpdatePrompt } from './UpdatePrompt';

function AnimatedRoutes() {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);
  return (
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<HomePage />} />
        <Route path="/dokumenti" element={<DocumentsPage />} />
        <Route path="/kupovina" element={<ShoppingPage />} />
        <Route path="/porodica" element={<FamilyPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
  );
}

const MainApp = () => (
  <>
    <AnimatedRoutes />
    <TabBar />
  </>
);

/** S Firebaseom: prijava → porodica → aplikacija. */
function FirebaseGate() {
  const { user, profile, loading } = useAuth();
  useEffect(() => {
    if (user) void listenForeground();
  }, [user]);
  if (loading) return <Loading />;
  if (!user) return <LoginPage />;
  if (!profile?.familyId) return <SetupFamilyPage />;
  return (
    <FirebaseFamilyProvider familyId={profile.familyId} uid={user.uid}>
      <MainApp />
    </FirebaseFamilyProvider>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <InstallBanner />
        {children}
        <UpdatePrompt />
      </BrowserRouter>
    </MotionConfig>
  );
}

export function App() {
  if (!firebaseEnabled) {
    // Probni način dok ključevi nisu podešeni.
    return (
      <Shell>
        <LocalFamilyProvider>
          <MainApp />
        </LocalFamilyProvider>
      </Shell>
    );
  }
  return (
    <Shell>
      <AuthProvider>
        <FirebaseGate />
      </AuthProvider>
    </Shell>
  );
}
