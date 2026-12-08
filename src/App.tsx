import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { Layout } from "./components/Layout/Layout";
import { LoginForm } from "./components/Auth/LoginForm";
import { RegisterForm } from "./components/Auth/RegisterForm";
import { LoadingScreen } from "./components/common/Feedback";
import { Home } from "./pages/Home";
import { Dashboard } from "./pages/Dashboard";
import { Editor } from "./pages/Editor";
import { Games } from "./pages/Games";
import { PlayGame } from "./pages/PlayGame";
import { AdminPanel } from "./pages/AdminPanel";
import { useAuthStore } from "./stores/authStore";
import { canCreateGames, type Role } from "./types";

/** Renders children only for signed-in users allowed by `allow`. */
const Protected: React.FC<{
  allow: (role?: Role) => boolean;
  children: React.ReactElement;
}> = ({ allow, children }) => {
  const { isAuthenticated, profile } = useAuthStore();
  return isAuthenticated && allow(profile?.role) ? (
    children
  ) : (
    <Navigate to="/login" />
  );
};

const isAdmin = (role?: Role) => role === "admin";

function App() {
  const isLoading = useAuthStore((state) => state.isLoading);

  if (isLoading) {
    return <LoadingScreen message="Chargement..." />;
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
                      <Protected allow={canCreateGames}>
                        <Dashboard />
                      </Protected>
                    }
                  />
                  <Route
                    path="/editor/:gameId"
                    element={
                      <Protected allow={canCreateGames}>
                        <Editor />
                      </Protected>
                    }
                  />
                  <Route
                    path="/admin"
                    element={
                      <Protected allow={isAdmin}>
                        <AdminPanel />
                      </Protected>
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
