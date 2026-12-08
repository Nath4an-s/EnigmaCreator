import React from "react";
import { AlertCircle, CheckCircle, RefreshCw } from "lucide-react";

/** Full-page spinner. */
export const LoadingScreen: React.FC<{ message: string; dark?: boolean }> = ({
  message,
  dark = false,
}) => (
  <div
    className={`min-h-screen flex items-center justify-center ${
      dark ? "bg-gray-900" : "bg-gray-50 dark:bg-gray-900"
    }`}
  >
    <div className="text-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto mb-4"></div>
      <p className={dark ? "text-white" : "text-gray-600 dark:text-gray-300"}>
        {message}
      </p>
    </div>
  </div>
);

const ALERT_STYLES = {
  error: {
    className: "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20",
    Icon: AlertCircle,
  },
  success: {
    className:
      "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20",
    Icon: CheckCircle,
  },
};

/** Inline error or success message, typically inside a form. */
export const Alert: React.FC<{
  type?: keyof typeof ALERT_STYLES;
  children: React.ReactNode;
}> = ({ type = "error", children }) => {
  const { className, Icon } = ALERT_STYLES[type];
  return (
    <div
      className={`flex items-center space-x-2 text-sm p-3 rounded-lg ${className}`}
    >
      <Icon className="h-4 w-4 flex-shrink-0" />
      <span>{children}</span>
    </div>
  );
};

/** Page-level error with a retry button. */
export const ErrorBanner: React.FC<{
  message: string;
  onRetry: () => void;
  className?: string;
}> = ({ message, onRetry, className = "" }) => (
  <div
    className={`flex items-center justify-between bg-red-50 dark:bg-red-900/20 p-4 rounded-lg ${className}`}
  >
    <div className="flex items-center space-x-2 text-red-600 dark:text-red-400">
      <AlertCircle className="h-5 w-5" />
      <span>{message}</span>
    </div>
    <button
      onClick={onRetry}
      className="flex items-center space-x-1 px-3 py-1 bg-red-100 dark:bg-red-800/30 text-red-700 dark:text-red-300 rounded-lg hover:bg-red-200 dark:hover:bg-red-800/50 transition-colors"
    >
      <RefreshCw className="h-4 w-4" />
      <span>Réessayer</span>
    </button>
  </div>
);
