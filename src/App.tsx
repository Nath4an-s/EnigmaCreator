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
import { useAuthStore, initializeAuth } from './stores/authStore';
import { useTheme } from './hooks/useTheme';

function App() {
  const { isAuthenticated, profile, isLoading, sessionChecked } = useAuthStore();
  const { isDark } = useTheme();

  useEffect(() => {
    // Initialize theme on app load
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  useEffect(() => {
    // Ensure authentication is initialized
    initializeAuth();
  }, []);

  // Show loading screen until session is checked
  if (isLoading || !sessionChecked) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-300">Loading...</p>
        </div>
      </div>
    );
  }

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
                      isAuthenticated && profile?.role === 'creator' ? (
                        <Dashboard />
                      ) : (
                        <Navigate to="/login" />
                      )
                    }
                  />
                  <Route
                    path="/editor/:gameId"
                    element={
                      isAuthenticated && profile?.role === 'creator' ? (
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