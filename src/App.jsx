import { useMemo, useState } from 'react';
import places from './data/places.json';
import MapView from './components/MapView.jsx';
import Filters from './components/Filters.jsx';
import StatsPanel from './components/StatsPanel.jsx';
import Legend from './components/Legend.jsx';
import Compass from './components/Compass.jsx';
import AccountBar from './components/AccountBar.jsx';
import AuthDialog from './components/AuthDialog.jsx';
import { AuthProvider } from './auth/AuthContext.jsx';

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}

function AppShell() {
  const [filter, setFilter] = useState('all');
  const [authOpen, setAuthOpen] = useState(false);

  const visible = useMemo(
    () => (filter === 'all' ? places : places.filter((place) => place.type === filter)),
    [filter],
  );

  return (
    <div className="app">
      <div className="map-frame" aria-hidden="true" />
      <div className="sidebar">
        <aside className="panel card">
          <div className="card-body">
            <header className="cartouche">
              <span className="cartouche-corner cartouche-corner-tl" aria-hidden="true" />
              <span className="cartouche-corner cartouche-corner-tr" aria-hidden="true" />
              <span className="cartouche-corner cartouche-corner-bl" aria-hidden="true" />
              <span className="cartouche-corner cartouche-corner-br" aria-hidden="true" />
              <h1 className="card-title">Античная Анатолия</h1>
              <p className="cartouche-subtitle">Греческие и римские</p>
              <p className="cartouche-subtitle">памятники Турции · {places.length} объекта</p>
            </header>
            <Filters value={filter} onChange={setFilter} />
            <StatsPanel places={visible} total={places.length} />
            <Legend />
          </div>
        </aside>
        <AccountBar onOpenAuth={() => setAuthOpen(true)} />
      </div>
      <div className="map-wrap">
        <MapView places={visible} />
        <div className="paper-grain" aria-hidden="true" />
        <Compass />
      </div>
      <AuthDialog open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}
