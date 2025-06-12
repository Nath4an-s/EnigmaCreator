import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout/Layout';
import { LoginForm } from './components/Auth/LoginForm';
import { RegisterForm } from './components/Auth/RegisterForm';
import { Home } from './pages/Home';
import { Dashboard } from './pages/Dashboard';
import { Editor } from './pages/Editor';
import { Games } from './pages/Games';
import { PlayGame } from './pages/PlayGame';
import { useAuthStore } from './stores/authStore';
import { useTheme } from './hooks/useTheme';

function App() {
  const { isAuthenticated, user } = useAuthStore();
  const { isDark } = useTheme();

  useEffect(() => {
    // Initialize theme on app load
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  return (
    <Router>
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <Routes>
          <Route path="/login" element={<LoginForm />} />
          <Route path="/register" element={<RegisterForm />} />
          <Route
            path="/*"
            element={
              <Layout>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/games" element={<Games />} />
                  <Route path="/play/:gameId" element={<PlayGame />} />
                  <Route
                    path="/dashboard"
                    element={
                      isAuthenticated && user?.role === 'creator' ? (
                        <Dashboard />
                      ) : (
                        <Navigate to="/login" />
                      )
                    }
                  />
                  <Route
                    path="/editor/:gameId"
                    element={
                      isAuthenticated && user?.role === 'creator' ? (
                        <Editor />
                      ) : (
                        <Navigate to="/login" />
                      )
                    }
                  />
                  <Route path="*" element={<Navigate to="/" />} />
                </Routes>
              </Layout>
            }
          />
        </Routes>
      </div>
    </Router>
  );
}

export default App;