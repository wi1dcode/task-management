import { useCallback, useEffect, useState } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom';
import api from './api';
import Footer from './components/Footer';
import Header from './components/Header';
import Login from './pages/Login';
import Register from './pages/Register';
import Tasks from './pages/Tasks';

function PageLoader() {
  return <p className="status-message">Chargement…</p>;
}

function ProtectedRoute({ session, children }) {
  if (session === 'loading') return <PageLoader />;
  return session === 'authenticated' ? children : <Navigate to="/login" replace />;
}

function GuestRoute({ session, children }) {
  if (session === 'loading') return <PageLoader />;
  return session === 'authenticated' ? <Navigate to="/tasks" replace /> : children;
}

function App() {
  const [session, setSession] = useState('loading');

  const markAuthenticated = useCallback(() => setSession('authenticated'), []);
  const markAnonymous = useCallback(() => setSession('anonymous'), []);

  useEffect(() => {
    let active = true;

    api
      .get('/auth/me')
      .then(() => active && setSession('authenticated'))
      .catch(() => active && setSession('anonymous'));

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    window.addEventListener('auth:unauthorized', markAnonymous);
    return () => window.removeEventListener('auth:unauthorized', markAnonymous);
  }, [markAnonymous]);

  const logout = async () => {
    await api.post('/auth/logout').catch(() => undefined);
    markAnonymous();
  };

  return (
    <BrowserRouter>
      <div className="app-shell">
        <Header isAuthenticated={session === 'authenticated'} onLogout={logout} />
        <main className="main-content">
          <Routes>
            <Route
              path="/"
              element={
                session === 'loading' ? (
                  <PageLoader />
                ) : (
                  <Navigate
                    to={session === 'authenticated' ? '/tasks' : '/login'}
                    replace
                  />
                )
              }
            />
            <Route
              path="/login"
              element={
                <GuestRoute session={session}>
                  <Login onAuthenticated={markAuthenticated} />
                </GuestRoute>
              }
            />
            <Route
              path="/register"
              element={
                <GuestRoute session={session}>
                  <Register onAuthenticated={markAuthenticated} />
                </GuestRoute>
              }
            />
            <Route
              path="/tasks"
              element={
                <ProtectedRoute session={session}>
                  <Tasks />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default App;
