import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Shield,
  UserPlus,
  Users,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle,
  RefreshCw,
} from "lucide-react";
import { useAuthStore } from "../stores/authStore";
import { supabase } from "../lib/supabase";
import { DeleteConfirmationDialog } from "../components/Editor/components/DeleteConfirmationDialog";

interface CreateUserForm {
  username: string;
  email: string;
  password: string;
  role: "creator" | "player" | "admin";
}

interface UserProfile {
  id: string;
  username: string;
  role: string;
  created_at: string;
}

export const AdminPanel: React.FC = () => {
  const { profile, isAuthenticated } = useAuthStore();
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState<CreateUserForm>({
    username: "",
    email: "",
    password: "",
    role: "player",
  });
  const [deleteDialog, setDeleteDialog] = useState<{
    userId: string;
    username: string;
  } | null>(null);
  const [editingPasswordUserId, setEditingPasswordUserId] = useState<
    string | null
  >(null);
  const [newPassword, setNewPassword] = useState("");
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [editingEmailUserId, setEditingEmailUserId] = useState<string | null>(
    null,
  );
  const [newEmail, setNewEmail] = useState("");
  const [isUpdatingEmail, setIsUpdatingEmail] = useState(false);

  // Redirect if not admin
  useEffect(() => {
    if (!isAuthenticated || profile?.role !== "admin") {
      navigate("/");
      return;
    }
    loadUsers();
  }, [isAuthenticated, profile, navigate]);

  const loadUsers = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from("profiles")
        .select("id, username, role, created_at")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setUsers(data || []);
    } catch (error) {
      console.error("Error loading users:", error);
      setError("Échec du chargement des utilisateurs");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    const user = users.find((u) => u.id === userId);
    if (!user) return;

    if (
      !window.confirm(
        `Êtes-vous sûr de vouloir supprimer l'utilisateur "${user.username}" ?`,
      )
    )
      return;

    try {
      // Supprimer de ta table "profiles"
      const { error: dbError } = await supabase
        .from("profiles")
        .delete()
        .eq("id", userId);
      if (dbError) throw dbError;

      // Supprimer le compte dans Supabase Auth via Edge Function
      const functionsUrl = `${import.meta.env.VITE_SUPABASE_URL}functions/v1`;
      // Get current session to retrieve access token
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const accessToken = session?.access_token;

      if (!accessToken) {
        throw new Error(
          "Session utilisateur invalide. Veuillez vous reconnecter.",
        );
      }

      const response = await fetch(`${functionsUrl}/delete-user`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ userId }),
      });

      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "Failed to delete user from auth");

      await loadUsers();
      setSuccess(`Utilisateur "${user.username}" supprimé avec succès`);
    } catch (err: any) {
      console.error(err);
      setError("Échec de la suppression de l'utilisateur");
    }
  };

  const confirmDeleteUser = async () => {
    if (!deleteDialog) return;
    try {
      const { error } = await supabase
        .from("profiles")
        .delete()
        .eq("id", deleteDialog.userId);
      if (error) throw error;
      await loadUsers();
      setSuccess("Utilisateur supprimé avec succès");
    } catch (err: any) {
      console.error(err);
      setError("Échec de la suppression de l'utilisateur");
    } finally {
      setDeleteDialog(null);
    }
  };

  const handleEditRole = async (userId: string, newRole: string) => {
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ role: newRole })
        .eq("id", userId);
      if (error) throw error;
      await loadUsers();
      setSuccess("Rôle de l'utilisateur mis à jour");
    } catch (err: any) {
      console.error(err);
      setError("Échec de la mise à jour du rôle de l'utilisateur");
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setIsCreating(true);

    try {
      // Validate form
      if (
        !formData.username.trim() ||
        !formData.email.trim() ||
        !formData.password.trim()
      ) {
        throw new Error("Tous les champs sont requis");
      }

      if (formData.password.length < 6) {
        throw new Error("Le mot de passe doit contenir au moins 6 caractères");
      }

      if (formData.username.length < 3) {
        throw new Error(
          "Le nom d'utilisateur doit contenir au moins 3 caractères",
        );
      }

      // Check if username already exists
      const { data: existingUser } = await supabase
        .from("profiles")
        .select("username")
        .eq("username", formData.username.trim())
        .single();

      if (existingUser) {
        throw new Error("Le nom d'utilisateur existe déjà");
      }

      // Get current session to retrieve access token
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const accessToken = session?.access_token;

      if (!accessToken) {
        throw new Error(
          "Session utilisateur invalide. Veuillez vous reconnecter.",
        );
      }

      const functionsUrl = `${import.meta.env.VITE_SUPABASE_URL}functions/v1`;
      const response = await fetch(`${functionsUrl}/create-user`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          email: formData.email.trim(),
          password: formData.password,
          username: formData.username.trim(),
          role: formData.role,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Échec de la création de l'utilisateur",
        );
      }

      setSuccess(`Utilisateur "${formData.username}" créé avec succès !`);
      setFormData({ username: "", email: "", password: "", role: "player" });
      await loadUsers(); // recharge la liste des utilisateurs
    } catch (error: any) {
      console.error("Error creating user:", error);
      setError(error.message || "Échec de la création de l'utilisateur");
    } finally {
      setIsCreating(false);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handlePasswordChange = async (e: React.FormEvent, userId: string) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setIsUpdatingPassword(true);

    try {
      // Validate new password
      if (newPassword.length < 6) {
        throw new Error("Password must be at least 6 characters long");
      }

      // Update password in Supabase Auth via Edge Function
      const functionsUrl = `${import.meta.env.VITE_SUPABASE_URL}functions/v1`;
      // Get current session to retrieve access token
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const accessToken = session?.access_token;

      if (!accessToken) {
        throw new Error(
          "Session utilisateur invalide. Veuillez vous reconnecter.",
        );
      }

      const response = await fetch(`${functionsUrl}/update-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ userId, newPassword }),
      });

      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "Failed to update password");

      setSuccess("Password updated successfully");
      setNewPassword("");
      setEditingPasswordUserId(null);
      await loadUsers();
    } catch (error: any) {
      console.error("Error updating password:", error);
      setError(error.message || "Failed to update password");
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleEmailChange = async (e: React.FormEvent, userId: string) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setIsUpdatingEmail(true);

    try {
      // Validate new email
      if (!newEmail.trim()) {
        throw new Error("Email is required");
      }

      // Update email in Supabase Auth via Edge Function
      const functionsUrl = `${import.meta.env.VITE_SUPABASE_URL}functions/v1`;
      // Get current session to retrieve access token
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const accessToken = session?.access_token;

      if (!accessToken) {
        throw new Error(
          "Session utilisateur invalide. Veuillez vous reconnecter.",
        );
      }

      const response = await fetch(`${functionsUrl}/update-email`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ userId, newEmail }),
      });

      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "Failed to update email");

      setSuccess("Email updated successfully");
      setNewEmail("");
      setEditingEmailUserId(null);
      await loadUsers();
    } catch (error: any) {
      console.error("Error updating email:", error);
      setError(error.message || "Failed to update email");
    } finally {
      setIsUpdatingEmail(false);
    }
  };

  if (!isAuthenticated || profile?.role !== "admin") {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-4">
            <div className="bg-red-600 p-3 rounded-lg">
              <Shield className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                Panneau d'administration
              </h1>
              <p className="text-gray-600 dark:text-gray-300">
                Gérer les utilisateurs et les paramètres du système
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Create User Form */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
            <div className="flex items-center space-x-3 mb-6">
              <UserPlus className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                Créer un nouvel utilisateur
              </h2>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Nom d'utilisateur *
                </label>
                <input
                  type="text"
                  name="username"
                  required
                  value={formData.username}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Saisir le nom d'utilisateur..."
                  disabled={isCreating}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Adresse email *
                </label>
                <input
                  type="email"
                  name="email"
                  required
                  value={formData.email}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Saisir l'adresse email..."
                  disabled={isCreating}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Mot de passe *
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    required
                    value={formData.password}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Saisir le mot de passe..."
                    disabled={isCreating}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                    disabled={isCreating}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4 text-gray-400" />
                    ) : (
                      <Eye className="h-4 w-4 text-gray-400" />
                    )}
                  </button>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  6 caractères minimum
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Rôle *
                </label>
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  disabled={isCreating}
                >
                  <option value="player">Joueur - Peut jouer aux jeux</option>
                  <option value="creator">
                    Créateur - Peut créer et publier des jeux
                  </option>
                  <option value="admin">
                    Administrateur - Accès total au système
                  </option>
                </select>
              </div>

              {error && (
                <div className="flex items-center space-x-2 text-red-600 dark:text-red-400 text-sm bg-red-50 dark:bg-red-900/20 p-3 rounded-lg">
                  <AlertCircle className="h-4 w-4" />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="flex items-center space-x-2 text-green-600 dark:text-green-400 text-sm bg-green-50 dark:bg-green-900/20 p-3 rounded-lg">
                  <CheckCircle className="h-4 w-4" />
                  <span>{success}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isCreating}
                className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isCreating ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>En création...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" />
                    <span>Créer un utilisateur</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Users List */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-3">
                <Users className="h-5 w-5 text-green-600 dark:text-green-400" />
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  Utilisateurs du système
                </h2>
              </div>
              <button
                onClick={loadUsers}
                disabled={isLoading}
                className="flex items-center space-x-1 px-3 py-1 text-sm bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                <RefreshCw
                  className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
                />
                <span>Actualiser</span>
              </button>
            </div>

            {isLoading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
                <p className="text-gray-600 dark:text-gray-300">
                  Loading users...
                </p>
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {users.map((user) => (
                  <div
                    key={user.id}
                    className="bg-gray-50 dark:bg-gray-700 rounded-lg overflow-hidden"
                  >
                    <div className="flex items-center justify-between p-3">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {user.username}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Créé le :{" "}
                          {new Date(user.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2">
                        {/* Rôle */}
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full ${
                            user.role === "admin"
                              ? "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400"
                              : user.role === "creator"
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400"
                                : "bg-gray-100 text-gray-800 dark:bg-gray-800/30 dark:text-gray-400"
                          }`}
                        >
                          {user.role === "creator"
                            ? "créateur"
                            : user.role === "admin"
                              ? "administrateur"
                              : "joueur"}
                        </span>

                        {/* Sélecteur de rôle */}
                        <select
                          value={user.role}
                          onChange={(e) =>
                            handleEditRole(user.id, e.target.value)
                          }
                          className="text-xs px-2 py-1 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:border-gray-400 dark:hover:border-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                        >
                          <option value="player">joueur</option>
                          <option value="creator">créateur</option>
                          <option value="admin">administrateur</option>
                        </select>

                        {/* Supprimer */}
                        <button
                          onClick={() => handleDeleteUser(user.id)}
                          className="p-1.5 text-red-500 hover:text-white hover:bg-red-500 dark:text-red-400 dark:hover:text-white dark:hover:bg-red-600 rounded-md transition-all duration-200 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-red-300 flex items-center justify-center"
                          title="Supprimer l'utilisateur"
                        >
                          {/* Trash icon */}
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M3 6h18"></path>
                            <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                            <path d="M8 6V4c0-1 1-2 2-2h4c0 1 1 2 2 2v2"></path>
                            <line x1="10" y1="11" x2="10" y2="17"></line>
                            <line x1="14" y1="11" x2="14" y2="17"></line>
                          </svg>
                        </button>

                        {/* Modifier mot de passe */}
                        <button
                          onClick={() => {
                            if (editingPasswordUserId === user.id) {
                              setEditingPasswordUserId(null);
                            } else {
                              setEditingPasswordUserId(user.id);
                              setNewPassword("");
                            }
                          }}
                          className="p-1.5 text-blue-500 hover:text-white hover:bg-blue-500 dark:text-blue-400 dark:hover:text-white dark:hover:bg-blue-600 rounded-md transition-all duration-200 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-blue-300 flex items-center justify-center"
                          title="Modifier le mot de passe"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <rect
                              width="18"
                              height="11"
                              x="3"
                              y="11"
                              rx="2"
                              ry="2"
                            />
                            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                          </svg>
                        </button>

                        {/* Modifier l'email */}
                        <button
                          onClick={() => {
                            if (editingEmailUserId === user.id) {
                              setEditingEmailUserId(null);
                            } else {
                              setEditingEmailUserId(user.id);
                              setNewEmail("");
                            }
                          }}
                          className="p-1.5 text-yellow-500 hover:text-white hover:bg-yellow-500 dark:text-yellow-400 dark:hover:text-white dark:hover:bg-yellow-600 rounded-md transition-all duration-200 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-yellow-300 flex items-center justify-center"
                          title="Modifier l'email"
                        >
                          {/* Envelope icon */}
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <rect x="2" y="4" width="20" height="16" rx="2" />
                            <path d="M22 6 12 13 2 6" />
                          </svg>
                        </button>
                      </div>
                    </div>

                    {editingPasswordUserId === user.id && (
                      <form
                        onSubmit={(e) => handlePasswordChange(e, user.id)}
                        className="flex items-center justify-between px-3 pb-3"
                      >
                        <div className="flex items-center space-x-2 flex-1">
                          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">
                            Nouveau mdp:
                          </label>
                          <input
                            type="password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="Saisir le nouveau mot de passe"
                            className="flex-1 px-3 py-2 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-sm text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            minLength={6}
                            required
                            disabled={isUpdatingPassword}
                            autoFocus
                          />
                        </div>
                        <div className="flex items-center space-x-2 ml-3">
                          <button
                            type="submit"
                            className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
                            disabled={isUpdatingPassword}
                          >
                            {isUpdatingPassword ? "Saving..." : "Save"}
                          </button>
                          <button
                            type="button"
                            className="px-3 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-md text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-gray-400 disabled:opacity-50 disabled:cursor-not-allowed"
                            onClick={() => setEditingPasswordUserId(null)}
                            disabled={isUpdatingPassword}
                          >
                            Annuler
                          </button>
                        </div>
                      </form>
                    )}

                    {editingEmailUserId === user.id && (
                      <form
                        onSubmit={(e) => handleEmailChange(e, user.id)}
                        className="flex items-center justify-between px-3 pb-3"
                      >
                        <div className="flex items-center space-x-2 flex-1">
                          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">
                            Nouvel email:
                          </label>
                          <input
                            type="email"
                            value={newEmail}
                            onChange={(e) => setNewEmail(e.target.value)}
                            placeholder="Saisir le nouvel email"
                            className="flex-1 px-3 py-2 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-sm text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                            required
                            disabled={isUpdatingEmail}
                            autoFocus
                          />
                        </div>
                        <div className="flex items-center space-x-2 ml-3">
                          <button
                            type="submit"
                            className="px-3 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-md text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-yellow-500 disabled:opacity-50 disabled:cursor-not-allowed"
                            disabled={isUpdatingEmail}
                          >
                            {isUpdatingEmail ? "Saving..." : "Save"}
                          </button>
                          <button
                            type="button"
                            className="px-3 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-md text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-gray-400 disabled:opacity-50 disabled:cursor-not-allowed"
                            onClick={() => setEditingEmailUserId(null)}
                            disabled={isUpdatingEmail}
                          >
                            Annuler
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                ))}

                {users.length === 0 && (
                  <div className="text-center py-8">
                    <Users className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                    <p className="text-gray-500 dark:text-gray-400">
                      No users found
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      <DeleteConfirmationDialog
        isOpen={!!deleteDialog}
        title="Supprimer le compte utilisateur"
        objectName={deleteDialog?.username}
        message="Êtes-vous sûr de vouloir supprimer ce compte ? Cette action est irréversible. Toutes les données associées à cet utilisateur seront définitivement perdues."
        onConfirm={confirmDeleteUser}
        onCancel={() => setDeleteDialog(null)}
      />
    </div>
  );
};
