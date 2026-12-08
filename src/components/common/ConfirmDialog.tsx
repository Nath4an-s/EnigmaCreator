import React, { useEffect, useRef } from "react";
import { AlertTriangle, type LucideIcon } from "lucide-react";
import { useEscapeKey } from "../../hooks/useEscapeKey";

const VARIANTS = {
  danger: {
    iconBox: "bg-red-100 dark:bg-red-900/20",
    icon: "text-red-600 dark:text-red-400",
    button: "bg-red-600 hover:bg-red-700 focus:ring-red-500",
  },
  warning: {
    iconBox: "bg-yellow-100 dark:bg-yellow-900/20",
    icon: "text-yellow-600 dark:text-yellow-400",
    button: "bg-primary-600 hover:bg-primary-700 focus:ring-primary-500",
  },
  accent: {
    iconBox: "bg-accent-100 dark:bg-accent-900/20",
    icon: "text-accent-600 dark:text-accent-400",
    button: "bg-primary-600 hover:bg-primary-700 focus:ring-primary-500",
  },
};

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: React.ReactNode;
  confirmLabel: string;
  variant?: keyof typeof VARIANTS;
  icon?: LucideIcon;
  /** Show the "Enter / Escape" keyboard hint. */
  showKeyboardHint?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Yes/no confirmation. Enter confirms, Escape cancels. */
export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  message,
  confirmLabel,
  variant = "danger",
  icon: Icon = AlertTriangle,
  showKeyboardHint = false,
  onConfirm,
  onCancel,
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const styles = VARIANTS[variant];

  useEffect(() => {
    if (isOpen) panelRef.current?.focus();
  }, [isOpen]);

  useEscapeKey(isOpen, onCancel);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        ref={panelRef}
        tabIndex={0}
        className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full p-6 animate-bounce-in focus:outline-none"
        onKeyDown={(e) => {
          // Only when the panel itself has focus: a focused button handles Enter natively
          if (e.key === "Enter" && e.target === e.currentTarget) {
            e.preventDefault();
            onConfirm();
          }
        }}
      >
        <div className="flex items-center space-x-3 mb-4">
          <div className={`p-2 rounded-lg ${styles.iconBox}`}>
            <Icon className={`h-6 w-6 ${styles.icon}`} />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
            {title}
          </h3>
        </div>

        <p className="text-gray-600 dark:text-gray-300 mb-6">{message}</p>

        <div className="flex items-center space-x-3">
          <button
            onClick={onConfirm}
            className={`flex-1 px-4 py-2 text-white rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 ${styles.button}`}
          >
            {confirmLabel}
          </button>
          <button
            onClick={onCancel}
            className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white transition-colors rounded-lg"
          >
            Annuler
          </button>
        </div>

        {showKeyboardHint && (
          <div className="mt-3 text-xs text-gray-500 dark:text-gray-400 text-center">
            Appuyez sur Entrée pour confirmer ou Échap pour annuler
          </div>
        )}
      </div>
    </div>
  );
};
