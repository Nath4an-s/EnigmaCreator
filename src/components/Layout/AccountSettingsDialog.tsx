import React, { useEffect, useState } from "react";
import { User, Mail, Lock, type LucideIcon } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import { supabase, getErrorMessage } from "../../lib/supabase";
import { Modal } from "../common/Modal";
import { Alert } from "../common/Feedback";

interface AccountSettingsDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

const IconInput: React.FC<
  React.InputHTMLAttributes<HTMLInputElement> & {
    label: React.ReactNode;
    icon: LucideIcon;
  }
> = ({ label, icon: Icon, ...inputProps }) => (
  <div>
    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
      {label}
    </label>
    <div className="relative">
      <input
        {...inputProps}
        className="block w-full pl-10 pr-3 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
      />
      <Icon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
    </div>
  </div>
);

export const AccountSettingsDialog: React.FC<AccountSettingsDialogProps> = ({
  isOpen,
  onClose,
}) => {
  const { profile, user, updateProfile, refreshSession } = useAuthStore();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setUsername(profile?.username || "");
      setEmail(user?.email || "");
      setCurrentPassword("");
      setNewPassword("");
      setSuccess("");
      setError("");
    }
  }, [isOpen, profile, user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      if (username !== profile?.username) {
        const res = await updateProfile({ username });
        if (!res.success) throw new Error(res.error);
      }

      // Changing email or password requires re-authenticating
      if ((email && email !== user?.email) || newPassword) {
        if (!currentPassword || !user?.email) {
          throw new Error(
            "Veuillez entrer votre mot de passe actuel pour modifier l'email ou le mot de passe.",
          );
        }
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: user.email,
          password: currentPassword,
        });
        if (signInError) throw new Error("Mot de passe actuel incorrect.");

        const { error: updateError } = await supabase.auth.updateUser({
          email: email !== user.email ? email : undefined,
          password: newPassword || undefined,
        });
        if (updateError) throw updateError;
      }

      setSuccess("Modifications enregistrées !");
      await refreshSession();
    } catch (err) {
      setError(getErrorMessage(err, "Erreur lors de la mise à jour du profil."));
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Modal className="max-w-md rounded-lg p-6">
      <div className="flex items-center space-x-3 mb-4">
        <div className="p-2 bg-primary-100 dark:bg-primary-900/20 rounded-lg">
          <User className="h-6 w-6 text-primary-600 dark:text-primary-400" />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Paramètres du compte
        </h3>
      </div>
      <form className="space-y-4" onSubmit={handleSave}>
        <IconInput
          label="Nom d'utilisateur"
          icon={User}
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Nom d'utilisateur"
          required
        />
        <IconInput
          label="Email"
          icon={Mail}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          required
        />
        <IconInput
          label={
            <>
              Mot de passe actuel{" "}
              <span className="text-xs text-gray-400">
                (requis pour changer l'email ou le mot de passe)
              </span>
            </>
          }
          icon={Lock}
          type="password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          placeholder="Mot de passe actuel"
          autoComplete="current-password"
        />
        <IconInput
          label="Nouveau mot de passe"
          icon={Lock}
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="Nouveau mot de passe"
          autoComplete="new-password"
        />
        {error && <Alert>{error}</Alert>}
        {success && <Alert type="success">{success}</Alert>}
        <div className="flex items-center space-x-3 mt-4">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Enregistrement..." : "Enregistrer"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 rounded-lg"
            disabled={loading}
          >
            Annuler
          </button>
        </div>
      </form>
    </Modal>
  );
};
