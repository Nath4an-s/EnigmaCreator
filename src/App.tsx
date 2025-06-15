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
  const { isAuthenticated, profile, isLoading, refreshSession, forceReconnect, clearError } = useAuthStore();
  const { isDark } = useTheme();

  useEffect(() => {
    // Initialize theme on app load
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  // Enhanced tab visibility handling with better session management
  useEffect(() => {
    let isHandlingVisibilityChange = false;
    
    const handleVisibilityChange = async () => {
      if (isHandlingVisibilityChange) {
        console.log('⏭️ Visibility change already being handled, skipping...');
        return;
      }
      
      if (!document.hidden) {
        isHandlingVisibilityChange = true;
        console.log('🔄 Tab became active, performing comprehensive reconnection...');
        
        try {
          clearError();
          
          // Force a complete reconnection instead of just refresh
          await forceReconnect();
          
          console.log('✅ Tab activation reconnection complete');
        } catch (error) {
          console.error('❌ Tab activation reconnection failed:', error);
        } finally {
          isHandlingVisibilityChange = false;
        }
      } else {
        console.log('😴 Tab became inactive');
      }
    };

    // Also listen for window focus events as backup
    const handleFocus = async () => {
      if (isHandlingVisibilityChange) return;
      
      isHandlingVisibilityChange = true;
      console.log('🎯 Window focused, performing reconnection...');
      
      try {
        clearError();
        await forceReconnect();
        console.log('✅ Focus reconnection complete');
      } catch (error) {
        console.error('❌ Focus reconnection failed:', error);
      } finally {
        isHandlingVisibilityChange = false;
      }
    };

    const handleBlur = () => {
      console.log('😴 Window blurred');
    };

    // Listen for tab visibility changes
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    // Listen for window focus events as backup
    window.addEventListener('focus', handleFocus);
    window.addEventListener('blur', handleBlur);

    // Cleanup listeners
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('blur', handleBlur);
    };
  }, [forceReconnect, clearError]);

  // Periodic connection health check
  useEffect(() => {
    if (!isAuthenticated) return;

    const healthCheckInterval = setInterval(async () => {
      try {
        console.log('🏥 Performing periodic health check...');
        await refreshSession();
      } catch (error) {
        console.error('❌ Health check failed:', error);
      }
    }, 5 * 60 * 1000); // Every 5 minutes

    return () => clearInterval(healthCheckInterval);
  }, [isAuthenticated, refreshSession]);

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