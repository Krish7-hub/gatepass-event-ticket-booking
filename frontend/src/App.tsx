import { NavLink, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth';
import AdminPage from './pages/AdminPage';
import AuthPage from './pages/AuthPage';
import BookingsPage from './pages/BookingsPage';
import EventsPage from './pages/EventsPage';

function Shell({ adminOnly = false }: { adminOnly?: boolean }) {
  const { user, logout } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && user.role !== 'admin') return <Navigate to="/" replace />;

  const link = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-1.5 text-sm font-bold ${isActive ? 'bg-ink text-white' : 'text-ink hover:bg-white'}`;

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-mist/90 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3" aria-label="Main">
          <span className="font-display text-xl font-extrabold text-signal">Gatepass</span>
          <NavLink to="/" end className={link}>Events</NavLink>
          <NavLink to="/bookings" className={link}>My bookings</NavLink>
          {user.role === 'admin' && <NavLink to="/admin" className={link}>Manage events</NavLink>}
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="hidden text-ink-soft sm:inline">{user.name}{user.role === 'admin' && ' (admin)'}</span>
            <button onClick={logout} className="font-bold underline underline-offset-4">Log out</button>
          </div>
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8"><Outlet /></main>
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage />} />
      <Route element={<Shell />}>
        <Route path="/" element={<EventsPage />} />
        <Route path="/bookings" element={<BookingsPage />} />
      </Route>
      <Route element={<Shell adminOnly />}>
        <Route path="/admin" element={<AdminPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
