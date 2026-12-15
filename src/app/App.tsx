import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { FamilyProvider } from '../lib/store';
import { TabBar } from '../ui/TabBar';
import { HomePage } from '../features/home/HomePage';
import { DocumentsPage } from '../features/documents/DocumentsPage';
import { ShoppingPage } from '../features/shopping/ShoppingPage';
import { FamilyPage } from '../features/family/FamilyPage';
import { InstallBanner } from './InstallBanner';
import { UpdatePrompt } from './UpdatePrompt';

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<HomePage />} />
        <Route path="/dokumenti" element={<DocumentsPage />} />
        <Route path="/kupovina" element={<ShoppingPage />} />
        <Route path="/porodica" element={<FamilyPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <FamilyProvider>
        <BrowserRouter>
          <InstallBanner />
          <AnimatedRoutes />
          <TabBar />
          <UpdatePrompt />
        </BrowserRouter>
      </FamilyProvider>
    </MotionConfig>
  );
}
