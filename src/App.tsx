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
  const { isAuthenticated, profile, isLoading, refreshSession, clearError } = useAuthStore();
  const { isDark } = useTheme();

  useEffect(() => {
    // Initialize theme on app load
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  // Handle tab visibility changes to reinitialize connection
  useEffect(() => {
    const handleVisibilityChange = async () => {
      if (!document.hidden) {
        // Tab became active - reinitialize connection
        console.log('🔄 Tab became active, reinitializing connection...');
        clearError();
        await refreshSession();
      }
    };

    // Listen for tab visibility changes
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Also listen for window focus events as backup
    const handleFocus = async () => {
      console.log('🔄 Window focused, reinitializing connection...');
      clearError();
      await refreshSession();
    };

    window.addEventListener('focus', handleFocus);

    // Cleanup listeners
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, [refreshSession, clearError]);

  if (isLoading) {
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