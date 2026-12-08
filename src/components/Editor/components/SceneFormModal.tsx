import React, { useState } from "react";
import { Image, X } from "lucide-react";
import { uploadGameAsset } from "../../../lib/supabase";
import { Modal } from "../../common/Modal";

export interface SceneFormData {
  name: string;
  backgroundImage: string;
}

interface SceneFormModalProps {
  title: string;
  submitLabel: string;
  initial: SceneFormData;
  isSubmitting?: boolean;
  error: string;
  onError: (message: string) => void;
  onSubmit: (data: SceneFormData) => void;
  onCancel: () => void;
}

const INPUT_CLASS =
  "w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent";

const MAX_NAME_LENGTH = 25;

/** Background image picker: upload (click or drop) or paste a URL. */
const BackgroundImageField: React.FC<{
  value: string;
  onChange: (url: string) => void;
  onError: (message: string) => void;
  disabled: boolean;
}> = ({ value, onChange, onError, disabled }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const upload = async (file: File | undefined) => {
    if (!file || !file.type.startsWith("image/")) return;
    setSelectedFile(file);
    try {
      onChange(await uploadGameAsset(file));
    } catch (err) {
      console.error("Error uploading image:", err);
      onError("Error uploading image.");
    }
  };

  const clear = () => {
    onChange("");
    setSelectedFile(null);
  };

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
        Image de fond
      </label>
      <div
        className={`mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-dashed rounded-lg ${
          isDragging
            ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20"
            : "border-gray-300 dark:border-gray-600"
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setIsDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          upload(e.dataTransfer.files[0]);
        }}
      >
        {value ? (
          <div className="relative w-full aspect-video rounded-lg overflow-hidden">
            <img
              src={value}
              alt="Background preview"
              className="w-full h-full object-cover"
              onError={() => {
                onError("Failed to load image preview");
                onChange("");
              }}
            />
            <button
              type="button"
              onClick={clear}
              className="absolute top-2 right-2 p-1 bg-black/50 hover:bg-black/70 rounded-full text-white transition-colors"
              title="Retirer l'image"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        ) : (
          <div className="space-y-2 text-center">
            <Image className="mx-auto h-12 w-12 text-gray-400" />
            <div className="flex text-sm text-gray-600 dark:text-gray-400">
              <label className="relative cursor-pointer bg-white dark:bg-gray-700 rounded-md font-medium text-primary-600 dark:text-primary-400 hover:text-primary-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-primary-500">
                <span>Importer un fichier</span>
                <input
                  type="file"
                  className="sr-only"
                  accept="image/*"
                  onChange={(e) => upload(e.target.files?.[0])}
                  disabled={disabled}
                />
              </label>
              <p className="pl-1">ou glisser-déposer</p>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              PNG, JPG, GIF jusqu'à 10MB
            </p>
            {selectedFile && (
              <p className="text-sm text-primary-600 dark:text-primary-400">
                Sélectionné: {selectedFile.name}
              </p>
            )}
          </div>
        )}
      </div>
      <input
        type="url"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`mt-2 ${INPUT_CLASS}`}
        placeholder="Ou coller l'URL d'une image"
        disabled={disabled}
      />
    </div>
  );
};

/** Create or edit a scene: name and background image. */
export const SceneFormModal: React.FC<SceneFormModalProps> = ({
  title,
  submitLabel,
  initial,
  isSubmitting = false,
  error,
  onError,
  onSubmit,
  onCancel,
}) => {
  const [data, setData] = useState(initial);

  return (
    <Modal
      onClose={onCancel}
      className="max-w-md rounded-xl p-6 max-h-[90vh] overflow-y-auto animate-bounce-in"
    >
      <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
        {title}
      </h3>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (data.name.trim() && !isSubmitting) {
            onSubmit({ ...data, name: data.name.trim() });
          }
        }}
        className="space-y-4"
      >
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Nom de la scène *
          </label>
          <input
            type="text"
            required
            autoFocus
            maxLength={MAX_NAME_LENGTH}
            value={data.name}
            onChange={(e) => setData((prev) => ({ ...prev, name: e.target.value }))}
            className={INPUT_CLASS}
            placeholder="Nom de la scène..."
            disabled={isSubmitting}
          />
          <div className="text-xs text-gray-500 dark:text-gray-400 mt-1 text-right">
            {data.name.length}/{MAX_NAME_LENGTH}
          </div>
        </div>

        <BackgroundImageField
          value={data.backgroundImage}
          onChange={(backgroundImage) =>
            setData((prev) => ({ ...prev, backgroundImage }))
          }
          onError={onError}
          disabled={isSubmitting}
        />

        {error && (
          <div className="text-red-600 dark:text-red-400 text-sm bg-red-50 dark:bg-red-900/20 p-2 rounded">
            {error}
          </div>
        )}

        <div className="flex items-center space-x-3 pt-4">
          <button
            type="submit"
            disabled={isSubmitting || !data.name.trim()}
            className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "En cours..." : submitLabel}
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white transition-colors disabled:opacity-50"
          >
            Annuler
          </button>
        </div>
      </form>
    </Modal>
  );
};
