import React from "react";
import { useEscapeKey } from "../../hooks/useEscapeKey";

interface ModalProps {
  children: React.ReactNode;
  /** Closes the modal on Escape when given. */
  onClose?: () => void;
  /** Size, padding and shape of the panel. */
  className?: string;
}

/** Dimmed full-screen overlay with a centered panel. */
export const Modal: React.FC<ModalProps> = ({
  children,
  onClose,
  className = "max-w-md rounded-xl p-6 animate-bounce-in",
}) => {
  useEscapeKey(!!onClose, () => onClose?.());

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className={`bg-white dark:bg-gray-800 shadow-xl w-full ${className}`}>
        {children}
      </div>
    </div>
  );
};
