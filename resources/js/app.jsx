import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import Home from './pages/public/Home';
import Dashboard from './pages/admin/Dashboard';
import Login from './pages/admin/Login';
import OpdDashboard from './pages/opd/OpdDashboard';
import GlobalLoadingIndicator from './components/ui/GlobalLoadingIndicator';

import { api } from './services/api';

function App() {
  const [adminUser, setAdminUser] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('sipemas_admin_user');
        return stored ? JSON.parse(stored) : null;
      } catch {
        return null;
      }
    }
    return null;
  });

  const [view, setView] = useState(() => {
    if (typeof window !== 'undefined') {
      const path = window.location.pathname;
      if (path.startsWith('/admin')) {
        const hasAuth = localStorage.getItem('sipemas_admin_user');
        return hasAuth ? 'admin' : 'admin_login';
      }
    }
    return 'landing';
  });

  const [complaints, setComplaints] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    resolved: 0,
    in_progress: 0,
    disaster_cases: 0,
    satisfaction_rate: '0%'
  });

  // Load complaints and stats from Database API on mount
  useEffect(() => {
    let isMounted = true;

    api.getPublicComplaints()
      .then((data) => {
        if (isMounted && Array.isArray(data)) {
          setComplaints(data);
        }
      })
      .catch((err) => console.log('Using default complaints cache:', err));

    api.getPublicStatistics()
      .then((statData) => {
        if (isMounted && statData) {
          setStats({
            total: statData.total_complaints || 0,
            resolved: statData.resolved_complaints || 0,
            in_progress: statData.in_progress_complaints || 0,
            disaster_cases: statData.disaster_cases || 0,
            satisfaction_rate: statData.satisfaction_rate || '0%'
          });
        }
      })
      .catch((err) => console.log('Using default statistics cache:', err));

    return () => {
      isMounted = false;
    };
  }, []);

  // Sync with browser back/forward buttons
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      if (path.startsWith('/admin')) {
        const hasAuth = localStorage.getItem('sipemas_admin_user');
        setView(hasAuth ? 'admin' : 'admin_login');
      } else {
        setView('landing');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateToAdmin = () => {
    const hasAuth = adminUser || (typeof window !== 'undefined' && localStorage.getItem('sipemas_admin_user'));
    if (hasAuth) {
      window.history.pushState({}, '', '/admin');
      setView('admin');
    } else {
      window.history.pushState({}, '', '/admin/login');
      setView('admin_login');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoginSuccess = (user, token) => {
    setAdminUser(user);
    if (typeof window !== 'undefined') {
      localStorage.setItem('sipemas_admin_user', JSON.stringify(user));
      if (token) localStorage.setItem('sipemas_admin_token', token);
    }
    window.history.pushState({}, '', '/admin');
    setView('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = () => {
    setAdminUser(null);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('sipemas_admin_user');
      localStorage.removeItem('sipemas_admin_token');
    }
    window.history.pushState({}, '', '/admin/login');
    setView('admin_login');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToLanding = () => {
    window.history.pushState({}, '', '/');
    setView('landing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Render Admin Login View
  if (view === 'admin_login') {
    return (
      <>
        <GlobalLoadingIndicator />
        <Login
          onLoginSuccess={handleLoginSuccess}
          onBackToPublic={navigateToLanding}
        />
      </>
    );
  }

  // Render Admin Dashboard View if in admin mode
  if (view === 'admin') {
    if (!adminUser) {
      return (
        <>
          <GlobalLoadingIndicator />
          <Login
            onLoginSuccess={handleLoginSuccess}
            onBackToPublic={navigateToLanding}
          />
        </>
      );
    }

    if (adminUser.role === 'officer') {
      return (
        <>
          <GlobalLoadingIndicator />
          <OpdDashboard
            currentUser={adminUser}
            onLogout={handleLogout}
            onBackToPublic={navigateToLanding}
          />
        </>
      );
    }

    return (
      <>
        <GlobalLoadingIndicator />
        <Dashboard
          complaints={complaints}
          setComplaints={setComplaints}
          onBackToPublic={navigateToLanding}
          currentUser={adminUser}
          onLogout={handleLogout}
        />
      </>
    );
  }

  // Render Public Landing Page
  return (
    <>
      <GlobalLoadingIndicator />
      <Home
        complaints={complaints}
        setComplaints={setComplaints}
        stats={stats}
        setStats={setStats}
        navigateToAdmin={navigateToAdmin}
      />
    </>
  );
}

// Mount React Root with HMR-safe reuse
const rootElement = document.getElementById('root');
if (rootElement) {
  if (!window.__reactRoot) {
    window.__reactRoot = ReactDOM.createRoot(rootElement);
  }
  window.__reactRoot.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}
