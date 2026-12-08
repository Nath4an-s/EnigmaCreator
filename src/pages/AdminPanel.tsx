import React, { useState, useEffect, useCallback } from "react";
import {
  Shield,
  UserPlus,
  Users,
  Eye,
  EyeOff,
  RefreshCw,
  Trash2,
  Lock,
  Mail,
} from "lucide-react";
import {
  supabase,
  callEdgeFunction,
  getErrorMessage,
} from "../lib/supabase";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { Alert } from "../components/common/Feedback";
import type { Profile, Role } from "../types";

const EMPTY_FORM = {
  username: "",
  email: "",
  password: "",
  role: "player" as Role,
};

const ROLE_LABELS: Record<Role, string> = {
  player: "joueur",
  creator: "créateur",
  admin: "administrateur",
};

const ROLE_BADGES: Record<Role, string> = {
  admin: "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400",
  creator: "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400",
  player: "bg-gray-100 text-gray-800 dark:bg-gray-800/30 dark:text-gray-400",
};

/** Per-user inline edits: password or email, through an Edge Function. */
const INLINE_EDITS = {
  password: {
    label: "Nouveau mdp:",
    inputType: "password",
    placeholder: "Saisir le nouveau mot de passe",
    endpoint: "update-password",
    bodyKey: "newPassword",
    success: "Password updated successfully",
    failure: "Failed to update password",
    focusRing: "focus:ring-blue-500",
    saveButton: "bg-green-600 hover:bg-green-700 focus:ring-green-500",
    toggleButton:
      "text-blue-500 hover:bg-blue-500 dark:text-blue-400 dark:hover:bg-blue-600 focus:ring-blue-300",
    title: "Modifier le mot de passe",
    Icon: Lock,
  },
  email: {
    label: "Nouvel email:",
    inputType: "email",
    placeholder: "Saisir le nouvel email",
    endpoint: "update-email",
    bodyKey: "newEmail",
    success: "Email updated successfully",
    failure: "Failed to update email",
    focusRing: "focus:ring-yellow-500",
    saveButton: "bg-yellow-600 hover:bg-yellow-700 focus:ring-yellow-500",
    toggleButton:
      "text-yellow-500 hover:bg-yellow-500 dark:text-yellow-400 dark:hover:bg-yellow-600 focus:ring-yellow-300",
    title: "Modifier l'email",
    Icon: Mail,
  },
} as const;

type InlineField = keyof typeof INLINE_EDITS;

const INPUT_CLASS =
  "w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent";

const ICON_BUTTON =
  "p-1.5 hover:text-white dark:hover:text-white rounded-md transition-all duration-200 hover:scale-105 focus:outline-none focus:ring-2 flex items-center justify-center";

export const AdminPanel: React.FC = () => {
  const [users, setUsers] = useState<Profile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [userToDelete, setUserToDelete] = useState<Profile | null>(null);
  const [inlineEdit, setInlineEdit] = useState<{
    userId: string;
    field: InlineField;
  } | null>(null);
  const [inlineValue, setInlineValue] = useState("");
  const [isSavingInline, setIsSavingInline] = useState(false);

  const resetMessages = () => {
    setError("");
    setSuccess("");
  };

  const loadUsers = useCallback(async () => {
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
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const confirmDeleteUser = async () => {
    if (!userToDelete) return;
    const user = userToDelete;
    setUserToDelete(null);
    resetMessages();

    try {
      const { error: dbError } = await supabase
        .from("profiles")
        .delete()
        .eq("id", user.id);
      if (dbError) throw dbError;

      // Also delete the Supabase Auth account
      await callEdgeFunction(
        "delete-user",
        { userId: user.id },
        "Failed to delete user from auth",
      );

      await loadUsers();
      setSuccess(`Utilisateur "${user.username}" supprimé avec succès`);
    } catch (err) {
      console.error(err);
      setError("Échec de la suppression de l'utilisateur");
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
    } catch (err) {
      console.error(err);
      setError("Échec de la mise à jour du rôle de l'utilisateur");
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setIsCreating(true);

    try {
      const username = formData.username.trim();
      const email = formData.email.trim();

      if (!username || !email || !formData.password.trim()) {
        throw new Error("Tous les champs sont requis");
      }
      if (formData.password.length < 6) {
        throw new Error("Le mot de passe doit contenir au moins 6 caractères");
      }
      if (username.length < 3) {
        throw new Error(
          "Le nom d'utilisateur doit contenir au moins 3 caractères",
        );
      }

      const { data: existingUser } = await supabase
        .from("profiles")
        .select("username")
        .eq("username", username)
        .single();
      if (existingUser) {
        throw new Error("Le nom d'utilisateur existe déjà");
      }

      await callEdgeFunction(
        "create-user",
        { email, password: formData.password, username, role: formData.role },
        "Échec de la création de l'utilisateur",
      );

      setSuccess(`Utilisateur "${formData.username}" créé avec succès !`);
      setFormData(EMPTY_FORM);
      await loadUsers();
    } catch (err) {
      console.error("Error creating user:", err);
      setError(getErrorMessage(err, "Échec de la création de l'utilisateur"));
    } finally {
      setIsCreating(false);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const toggleInlineEdit = (userId: string, field: InlineField) => {
    if (inlineEdit?.userId === userId && inlineEdit.field === field) {
      setInlineEdit(null);
    } else {
      setInlineEdit({ userId, field });
      setInlineValue("");
    }
  };

  const handleInlineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inlineEdit) return;
    const config = INLINE_EDITS[inlineEdit.field];
    resetMessages();
    setIsSavingInline(true);

    try {
      if (inlineEdit.field === "password" && inlineValue.length < 6) {
        throw new Error("Password must be at least 6 characters long");
      }
      if (inlineEdit.field === "email" && !inlineValue.trim()) {
        throw new Error("Email is required");
      }

      await callEdgeFunction(
        config.endpoint,
        { userId: inlineEdit.userId, [config.bodyKey]: inlineValue },
        config.failure,
      );

      setSuccess(config.success);
      setInlineValue("");
      setInlineEdit(null);
      await loadUsers();
    } catch (err) {
      console.error(`Error updating ${inlineEdit.field}:`, err);
      setError(getErrorMessage(err, config.failure));
    } finally {
      setIsSavingInline(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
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
                  className={INPUT_CLASS}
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
                  className={INPUT_CLASS}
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
                    className={`${INPUT_CLASS} pr-10`}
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
                  className={INPUT_CLASS}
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

              {error && <Alert>{error}</Alert>}
              {success && <Alert type="success">{success}</Alert>}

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
                {users.map((user) => {
                  const editField =
                    inlineEdit?.userId === user.id ? inlineEdit.field : null;
                  const editConfig = editField && INLINE_EDITS[editField];

                  return (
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
                          <span
                            className={`px-2 py-1 text-xs font-medium rounded-full ${
                              ROLE_BADGES[user.role] ?? ROLE_BADGES.player
                            }`}
                          >
                            {ROLE_LABELS[user.role] ?? ROLE_LABELS.player}
                          </span>

                          <select
                            value={user.role}
                            onChange={(e) =>
                              handleEditRole(user.id, e.target.value)
                            }
                            className="text-xs px-2 py-1 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:border-gray-400 dark:hover:border-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                          >
                            {Object.entries(ROLE_LABELS).map(
                              ([role, label]) => (
                                <option key={role} value={role}>
                                  {label}
                                </option>
                              ),
                            )}
                          </select>

                          <button
                            onClick={() => setUserToDelete(user)}
                            className={`${ICON_BUTTON} text-red-500 hover:bg-red-500 dark:text-red-400 dark:hover:bg-red-600 focus:ring-red-300`}
                            title="Supprimer l'utilisateur"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>

                          {(
                            Object.keys(INLINE_EDITS) as InlineField[]
                          ).map((field) => {
                            const { Icon, title, toggleButton } =
                              INLINE_EDITS[field];
                            return (
                              <button
                                key={field}
                                onClick={() => toggleInlineEdit(user.id, field)}
                                className={`${ICON_BUTTON} ${toggleButton}`}
                                title={title}
                              >
                                <Icon className="h-3.5 w-3.5" />
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {editConfig && (
                        <form
                          onSubmit={handleInlineSubmit}
                          className="flex items-center justify-between px-3 pb-3"
                        >
                          <div className="flex items-center space-x-2 flex-1">
                            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">
                              {editConfig.label}
                            </label>
                            <input
                              type={editConfig.inputType}
                              value={inlineValue}
                              onChange={(e) => setInlineValue(e.target.value)}
                              placeholder={editConfig.placeholder}
                              className={`flex-1 px-3 py-2 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-sm text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:border-transparent ${editConfig.focusRing}`}
                              minLength={
                                editField === "password" ? 6 : undefined
                              }
                              required
                              disabled={isSavingInline}
                              autoFocus
                            />
                          </div>
                          <div className="flex items-center space-x-2 ml-3">
                            <button
                              type="submit"
                              className={`px-3 py-2 text-white rounded-md text-sm font-medium transition-colors focus:outline-none focus:ring-2 disabled:opacity-50 disabled:cursor-not-allowed ${editConfig.saveButton}`}
                              disabled={isSavingInline}
                            >
                              {isSavingInline ? "Saving..." : "Save"}
                            </button>
                            <button
                              type="button"
                              className="px-3 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-md text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-gray-400 disabled:opacity-50 disabled:cursor-not-allowed"
                              onClick={() => setInlineEdit(null)}
                              disabled={isSavingInline}
                            >
                              Annuler
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  );
                })}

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

      <ConfirmDialog
        isOpen={!!userToDelete}
        title="Supprimer le compte utilisateur"
        message={`Êtes-vous sûr de vouloir supprimer l'utilisateur "${userToDelete?.username}" ? Cette action est irréversible. Toutes les données associées à cet utilisateur seront définitivement perdues.`}
        confirmLabel="Supprimer"
        showKeyboardHint
        onConfirm={confirmDeleteUser}
        onCancel={() => setUserToDelete(null)}
      />
    </div>
  );
};
