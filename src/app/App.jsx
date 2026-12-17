import * as React from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { BillsPage } from '../features/bills/BillsPage';
import { CalendarPage } from '../features/calendar/CalendarPage';
import { ChoresPage } from '../features/chores/ChoresPage';
import { EmergencyPage } from '../features/emergency/EmergencyPage';
import { FamilyPage } from '../features/family/FamilyPage';
import { HomePage } from '../features/home/HomePage';
import { KidPage, KidsPage } from '../features/kids/KidsPage';
import { MorePage } from '../features/more/MorePage';
import { FamilySetup } from '../features/onboarding/FamilySetup';
import { PetsPage } from '../features/pets/PetsPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { ShoppingPage } from '../features/shopping/ShoppingPage';
import { TripsPage } from '../features/trips/TripsPage';
import { VehiclePage } from '../features/vehicle/VehiclePage';
import { WarrantiesPage } from '../features/warranties/WarrantiesPage';
import { api } from '../lib/api';
import { resetDemo } from '../lib/demoBackend';
import { refreshPush } from '../lib/push';
import { useSession } from '../lib/session';
import { BottomNav, NestLogo, Spinner, Toaster } from '../ui/kit';
import { LoginPage } from '../features/onboarding/LoginPage';

/** Probni način: ulaz bez naloga. */
function DemoLogin() {
  return (
    <div className="screen no-nav" style={{ minHeight: '100dvh', justifyContent: 'center' }}>
      <div className="row" style={{ gap: 8, fontFamily: 'var(--display)', fontWeight: 600, fontSize: 20, color: 'var(--violet)' }}>
        <NestLogo size={26} /> Smart porodica
      </div>
      <div className="note">Ovo je probna verzija. Klikni ispod i isprobaj aplikaciju s primjerom porodice.</div>
      <button className="btn primary big block" onClick={() => api.signIn('', '')}>
        Uđi u probnu verziju
      </button>
    </div>
  );
}

export function App() {
  let { user, memberships, family, me, adult } = useSession();
  let a = useNavigate();
  React.useEffect(() => {
    if (user) {
      refreshPush();
    }
  }, [user]);
  React.useEffect(() => {
    let e = (e) => a(e.detail);
    window.addEventListener('gnijezdo-navigate', e);
    return () => window.removeEventListener('gnijezdo-navigate', e);
  }, [a]);
  let o = api.demo ? (
    <div className="banner">
      Probni način: podaci su samo primjer i čuvaju se u ovom pregledniku.{' '}
      <button onClick={resetDemo}>Vrati početne</button>
    </div>
  ) : null;
  if (user === undefined || (user && memberships === undefined)) {
    return <Spinner />;
  }
  if (user) {
    if (memberships?.length) {
      if (!family || !me) {
        return <Spinner />;
      }
      return (
        <div className="app">
          {o}
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/kupovina" element={<ShoppingPage />} />
            <Route path="/kalendar" element={<CalendarPage />} />
            <Route path="/porodica" element={<FamilyPage />} />
            <Route path="/vozilo/:id" element={adult ? <VehiclePage /> : <Navigate to="/porodica" />} />
            <Route path="/vise" element={<MorePage />} />
            <Route path="/racuni" element={adult ? <BillsPage /> : <Navigate to="/vise" />} />
            <Route path="/hitno" element={<EmergencyPage />} />
            <Route path="/postavke" element={<SettingsPage />} />
            <Route path="/djeca" element={<KidsPage />} />
            <Route path="/djeca/:id" element={<KidPage />} />
            <Route path="/zadaci" element={<ChoresPage />} />
            <Route path="/garancije" element={adult ? <WarrantiesPage /> : <Navigate to="/vise" />} />
            <Route path="/ljubimci" element={<PetsPage />} />
            <Route path="/putovanja" element={<TripsPage />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
          <BottomNav />
          <Toaster />
        </div>
      );
    }
    return (
      <div className="app">
        {o}
        <FamilySetup />
        <Toaster />
      </div>
    );
  }
  return (
    <div className="app">
      {o}
      {api.demo ? <DemoLogin /> : <LoginPage />}
      <Toaster />
    </div>
  );
}
