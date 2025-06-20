import React, { useState, useEffect } from "react";
import {
  Trash2,
  X,
  Settings,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useGameStore } from "../../../stores/gameStore";
import { SoundManager } from "../SoundManager";

interface ObjectPropertiesPanelProps {
  objectId: string;
  onDeleteRequest?: () => void;
  onClose: () => void;
  propertiesPanelStates?: {
    showBasic: boolean;
    showIdentifiers: boolean;
    showHoverColor: boolean;
    showAdvanced: boolean;
    showSound: boolean;
    showSprite: boolean;
    showConditional: boolean;
  };
  onPropertiesPanelStateChange?: {
    setShowBasic: (value: boolean) => void;
    setShowIdentifiers: (value: boolean) => void;
    setShowHoverColor: (value: boolean) => void;
    setShowAdvanced: (value: boolean) => void;
    setShowSound: (value: boolean) => void;
    setShowSprite: (value: boolean) => void;
    setShowConditional: (value: boolean) => void;
  };
}

export const ObjectPropertiesPanel: React.FC<ObjectPropertiesPanelProps> = ({
  objectId,
  onDeleteRequest,
  onClose,
  propertiesPanelStates,
  onPropertiesPanelStateChange,
}) => {
  // Use external state if provided, otherwise fallback to internal state
  const [internalShowBasic, setInternalShowBasic] = useState(false);
  const [internalShowIdentifiers, setInternalShowIdentifiers] = useState(false);
  const [internalShowHoverColor, setInternalShowHoverColor] = useState(false);
  const [internalShowAdvanced, setInternalShowAdvanced] = useState(false);
  const [internalShowSound, setInternalShowSound] = useState(false);
  const [internalShowSprite, setInternalShowSprite] = useState(false);
  const [internalShowConditional, setInternalShowConditional] = useState(false);

  const showBasic = propertiesPanelStates?.showBasic ?? internalShowBasic;
  const showIdentifiers =
    propertiesPanelStates?.showIdentifiers ?? internalShowIdentifiers;
  const showHoverColor =
    propertiesPanelStates?.showHoverColor ?? internalShowHoverColor;
  const showAdvanced =
    propertiesPanelStates?.showAdvanced ?? internalShowAdvanced;
  const showSound = propertiesPanelStates?.showSound ?? internalShowSound;
  const showSprite = propertiesPanelStates?.showSprite ?? internalShowSprite;
  const showConditional =
    propertiesPanelStates?.showConditional ?? internalShowConditional;

  const setShowBasic =
    onPropertiesPanelStateChange?.setShowBasic ?? setInternalShowBasic;
  const setShowIdentifiers =
    onPropertiesPanelStateChange?.setShowIdentifiers ??
    setInternalShowIdentifiers;
  const setShowHoverColor =
    onPropertiesPanelStateChange?.setShowHoverColor ??
    setInternalShowHoverColor;
  const setShowAdvanced =
    onPropertiesPanelStateChange?.setShowAdvanced ?? setInternalShowAdvanced;
  const setShowSound =
    onPropertiesPanelStateChange?.setShowSound ?? setInternalShowSound;
  const setShowSprite =
    onPropertiesPanelStateChange?.setShowSprite ?? setInternalShowSprite;
  const setShowConditional =
    onPropertiesPanelStateChange?.setShowConditional ??
    setInternalShowConditional;

  const [isDragOver, setIsDragOver] = useState(false);
  const { currentScene, currentGame, updateInteractiveObject, clearError } =
    useGameStore();
  const [localError, setLocalError] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [localProperties, setLocalProperties] = useState<any>(null);
  const obj = currentScene?.interactiveObjects.find((o) => o.id === objectId);

  useEffect(() => {
    if (obj) {
      setLocalProperties(obj.properties);
    }
  }, [obj]);

  if (!obj) return null;

  const handlePropertyChange = (property: string, value: any) => {
    setLocalProperties((prev: any) => ({
      ...prev,
      [property]: value,
    }));
  };

  // New handler for secondary action properties
  const handleSecondaryPropertyChange = (property: string, value: any) => {
    setLocalProperties((prev: any) => ({
      ...prev,
      secondaryAction: {
        ...(prev.secondaryAction || {}),
        [property]: value,
      },
    }));
  };

  // New handler to cleanly switch secondary action type
  const handleSecondaryActionTypeChange = (newActionType: string) => {
    setLocalProperties((prev: any) => {
      if (!newActionType) {
        const { secondaryAction, ...rest } = prev;
        return rest; // Remove secondaryAction from properties
      }
      // Reset the action to just its type, clearing out old properties
      return {
        ...prev,
        secondaryAction: { actionType: newActionType },
      };
    });
  };

  // Helper function to handle image file processing
  const handleImageFile = async (file: File) => {
    try {
      // Vérifier la taille du fichier (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setLocalError("L'image est trop volumineuse (max 5MB)");
        return;
      }

      // Vérifier le type de fichier
      if (!file.type.startsWith("image/")) {
        setLocalError("Le fichier doit être une image");
        return;
      }

      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64 = event.target?.result as string;

        // Mettre à jour les propriétés locales
        const updatedProperties = { ...localProperties, inspectImage: base64 };
        setLocalProperties(updatedProperties);

        // Sauvegarder immédiatement en base
        setLocalError("");
        clearError();
        const success = await updateInteractiveObject(objectId, {
          properties: updatedProperties,
        });

        if (!success) {
          setLocalError(
            "Échec de la sauvegarde de l'image. Veuillez réessayer.",
          );
          // Revenir à l'état précédent en cas d'échec
          setLocalProperties(localProperties);
        }
      };
      reader.onerror = () => {
        setLocalError("Erreur lors de la lecture du fichier");
      };
      reader.readAsDataURL(file);
    } catch (error) {
      setLocalError("Erreur lors de l'import de l'image");
    }
  };

  // FIXED: Immediate save function for sound properties
  const handleSoundPropertyChange = async (property: string, value: any) => {
    setLocalProperties((prev: any) => ({
      ...prev,
      [property]: value,
    }));

    setLocalError("");
    clearError();

    const success = await updateInteractiveObject(objectId, {
      properties: {
        ...localProperties,
        [property]: value,
      },
    });

    if (!success) {
      setLocalError("Failed to update sound property. Please try again.");
      // Revert local state on failure
      setLocalProperties((prev: any) => ({
        ...prev,
        [property]: (obj.properties as any)[property] || "",
      }));
    }
  };

  const handleBlur = async () => {
    if (!localProperties) return;

    setLocalError("");
    clearError();

    const success = await updateInteractiveObject(objectId, {
      properties: localProperties,
    });

    if (!success) {
      setLocalError("Failed to update object properties. Please try again.");
    }
  };

  const copyToClipboard = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(type);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error("Failed to copy to clipboard:", err);
    }
  };

  const handleDeleteClick = () => {
    onDeleteRequest?.();
  };

  const validateUUIDList = (input: string): boolean => {
    if (!input.trim()) return true;
    const uuidPattern =
      /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    const ids = input
      .split(",")
      .map((id) => id.trim())
      .filter((id) => id.length > 0);
    return ids.every((id) => uuidPattern.test(id));
  };

  // Définissez une liste de couleurs pré-définies (la première option est vide => aucune couleur)
  const predefinedColors = [
    "",
    "#ff000033", // Rouge transparent
    "#00ff0033", // Vert transparent
    "#0000ff33", // Bleu transparent
    "#ffff0033", // Jaune transparent
    "#ff00ff33", // Magenta transparent
    "#00ffff33", // Cyan transparent
    "#00000033", // Noir transparent
    "#ffffff33", // Blanc transparent
    "#ffa50033", // Orange transparent
    "#80008033", // Violet transparent
  ];

  const updatePropertyImmediately = async (property: string, value: any) => {
    // Met à jour localProperties et enregistre la modification immédiatement
    const updated = { ...localProperties, [property]: value };
    setLocalProperties(updated);
    setLocalError("");
    clearError();
    const success = await updateInteractiveObject(objectId, {
      properties: updated,
    });
    if (!success) {
      setLocalError(`Failed to update ${property}. Please try again.`);
      setLocalProperties((prev: any) => ({
        ...prev,
        [property]: (obj.properties as any)[property] || "",
      }));
    }
  };

  return (
    <div className="h-full flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Propriétés de l'objet
          </h3>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleDeleteClick}
              className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
              title="Delete object"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Identifiers Section */}
        <div className="border border-indigo-200 dark:border-indigo-800 rounded-lg">
          <button
            onClick={() => setShowIdentifiers(!showIdentifiers)}
            className="w-full flex items-center justify-between p-3 text-left hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-colors"
          >
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-indigo-700 dark:text-indigo-300">
                🔑 Identifiants
              </span>
            </div>
            {showIdentifiers ? (
              <ChevronUp className="h-4 w-4 text-gray-600 dark:text-gray-300" />
            ) : (
              <ChevronDown className="h-4 w-4 text-gray-600 dark:text-gray-300" />
            )}
          </button>

          {showIdentifiers && (
            <div className="p-3 border-t border-indigo-200 dark:border-indigo-800 space-y-4">
              {/* Move existing ID section here */}
              <div className="bg-purple-50 dark:bg-purple-900/20 p-3 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-purple-700 dark:text-purple-300">
                    ID de l'objet
                  </label>
                  <button
                    onClick={() => copyToClipboard(obj.id, "full")}
                    className="flex items-center space-x-1 px-2 py-1 text-xs bg-purple-600 text-white rounded hover:bg-purple-700 transition-colors"
                  >
                    {copiedId === "full" ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>{copiedId === "full" ? "Copied!" : "Copy"}</span>
                  </button>
                </div>
                <div className="font-mono text-sm text-purple-800 dark:text-purple-200 bg-white dark:bg-gray-800 p-2 rounded border break-all">
                  {obj.id}
                </div>
                <p className="text-xs text-purple-600 dark:text-purple-400 mt-1">
                  Utilisez cet ID pour référencer cet objet dans les conditions
                  ou les actions
                </p>
              </div>

              {/* Move existing Available Objects section here */}
              {currentScene?.interactiveObjects &&
                currentScene.interactiveObjects.length > 1 && (
                  <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
                    <h4 className="text-sm font-medium text-blue-700 dark:text-blue-300 mb-2">
                      Objets disponibles dans cette scène
                    </h4>
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                      {currentScene?.interactiveObjects
                        .filter((o) => o.id !== obj.id)
                        .map((otherObj) => (
                          <div
                            key={otherObj.id}
                            className="flex items-center justify-between text-xs bg-white dark:bg-gray-800 p-2 rounded"
                          >
                            <span className="text-gray-700 dark:text-gray-300 truncate">
                              {otherObj.properties.name}
                            </span>
                            <button
                              onClick={() =>
                                copyToClipboard(otherObj.id, otherObj.id)
                              }
                              className="flex items-center space-x-1 px-1 py-0.5 text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-800/30 rounded transition-colors"
                            >
                              {copiedId === otherObj.id ? (
                                <Check className="h-3 w-3" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                            </button>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
            </div>
          )}
        </div>

        {/* Basic Settings Section */}
        <div className="border border-emerald-200 dark:border-emerald-800 rounded-lg">
          <button
            onClick={() => setShowBasic(!showBasic)}
            className="w-full flex items-center justify-between p-3 text-left hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors"
          >
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
                ⚙️ Options de base
              </span>
            </div>
            {showBasic ? (
              <ChevronUp className="h-4 w-4 text-gray-600 dark:text-gray-300" />
            ) : (
              <ChevronDown className="h-4 w-4 text-gray-600 dark:text-gray-300" />
            )}
          </button>

          {showBasic && (
            <div className="p-3 border-t border-emerald-200 dark:border-emerald-800">
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Nom de l'objet
                  </label>
                  <input
                    type="text"
                    value={localProperties?.name || ""}
                    onChange={(e) =>
                      handlePropertyChange("name", e.target.value)
                    }
                    onBlur={handleBlur}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Type d'action
                  </label>
                  <select
                    value={localProperties?.actionType || "message"}
                    onChange={(e) =>
                      handlePropertyChange("actionType", e.target.value)
                    }
                    onBlur={handleBlur}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="message">Afficher un message</option>
                    <option value="collect">Collecter un objet</option>
                    <option value="scene_change">Changer de scène</option>
                    <option value="password">Tester un mot-de-passe</option>
                    <option value="use_item">Utiliser un objet</option>
                    <option value="sequence">Séquence d'objets</option>
                    <option value="switch">Switch</option>
                    <option value="inspect">Inspecter un objet</option>
                  </select>
                </div>

                {/* Paramètres spécifiques selon le type d'action */}
                {(localProperties?.actionType === "message" ||
                  localProperties?.actionType === "dialog") && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      {localProperties?.actionType === "message"
                        ? "Message"
                        : "Texte du dialogue"}
                    </label>
                    <textarea
                      value={localProperties?.dialogText || ""}
                      onChange={(e) =>
                        handlePropertyChange("dialogText", e.target.value)
                      }
                      onBlur={handleBlur}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      rows={3}
                    />
                  </div>
                )}

                {localProperties?.actionType === "inspect" && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Image d'inspection
                    </label>

                    {/* Upload d'image */}
                    <div className="mb-3">
                      <label className="block text-xs text-gray-600 dark:text-gray-400 mb-2">
                        Importer une image
                      </label>
                      <div className="relative">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              await handleImageFile(file);
                              // Reset the input value to allow re-selecting the same file
                              e.target.value = "";
                            }
                          }}
                          className="hidden"
                          id="inspectImageUpload"
                        />
                        <label
                          htmlFor="inspectImageUpload"
                          className={`flex items-center justify-center w-full px-4 py-3 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${
                            isDragOver
                              ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20"
                              : "border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600"
                          }`}
                          onDragOver={(e) => {
                            e.preventDefault();
                            setIsDragOver(true);
                          }}
                          onDragLeave={(e) => {
                            e.preventDefault();
                            setIsDragOver(false);
                          }}
                          onDrop={async (e) => {
                            e.preventDefault();
                            setIsDragOver(false);
                            const files = Array.from(e.dataTransfer.files);
                            const imageFile = files.find((file) =>
                              file.type.startsWith("image/"),
                            );
                            if (imageFile) {
                              await handleImageFile(imageFile);
                            } else {
                              setLocalError(
                                "Veuillez déposer un fichier image",
                              );
                            }
                          }}
                        >
                          <div className="text-center">
                            <svg
                              className={`w-6 h-6 mx-auto mb-2 ${isDragOver ? "text-primary-500" : "text-gray-400"}`}
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                              />
                            </svg>
                            <p
                              className={`text-sm ${isDragOver ? "text-primary-600 dark:text-primary-400" : "text-gray-600 dark:text-gray-300"}`}
                            >
                              <span className="font-medium text-primary-600 dark:text-primary-400">
                                {isDragOver
                                  ? "Déposer l'image ici"
                                  : "Cliquer pour importer"}
                              </span>
                              {!isDragOver && " ou glisser-déposer"}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                              PNG, JPG, GIF jusqu'à 5MB
                            </p>
                          </div>
                        </label>
                      </div>
                    </div>

                    {/* Ou URL */}
                    <div className="mb-3">
                      <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                        Ou entrer une URL
                      </label>
                      <input
                        type="text"
                        value={localProperties?.inspectImage || ""}
                        onChange={(e) =>
                          handlePropertyChange("inspectImage", e.target.value)
                        }
                        onBlur={handleBlur}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        placeholder="https://exemple.com/image.jpg"
                      />
                    </div>

                    {localProperties?.inspectImage && (
                      <div className="mt-2">
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                          Aperçu de l'image d'inspection:
                        </p>
                        <div className="relative bg-gray-100 dark:bg-gray-700 rounded-lg p-2 w-32 h-32 mx-auto">
                          <img
                            src={localProperties.inspectImage}
                            alt="Aperçu inspection"
                            className="w-full h-full object-contain"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.src =
                                "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJjdXJyZW50Q29sb3IiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBjbGFzcz0ibHVjaWRlIGx1Y2lkZS1pbWFnZS1vZmYiPjxsaW5lIHgxPSIyIiB5MT0iMiIgeDI9IjIyIiB5Mj0iMjIiLz48cGF0aCBkPSJNMTAuNSAxMC41IDQgNSIvPjxwYXRoIGQ9Im0xNCAxNCA1IDUiLz48cGF0aCBkPSJNMTYuNSA3LjVDMTggOSAyMSAxMi41IDIxIDEyLjVjMCAwLTEuODggMi0zLjUgMy41Ii8+PHBhdGggZD0iTTIgMTIuNUMyIDEyLjUgNS41IDcgOS41IDVNNSAyMWgxNC4zNGE0IDQgMCAwIDAgMS42Ni03LjI1TTMgM2gxOCIvPjwvc3ZnPg==";
                            }}
                          />
                        </div>

                        {/* Bouton pour supprimer l'image */}
                        <div className="text-center mt-2">
                          <button
                            type="button"
                            onClick={async () => {
                              const updatedProperties = {
                                ...localProperties,
                                inspectImage: "",
                              };
                              setLocalProperties(updatedProperties);

                              // Sauvegarder immédiatement
                              setLocalError("");
                              clearError();
                              const success = await updateInteractiveObject(
                                objectId,
                                {
                                  properties: updatedProperties,
                                },
                              );

                              if (!success) {
                                setLocalError(
                                  "Échec de la suppression de l'image. Veuillez réessayer.",
                                );
                                // Revenir à l'état précédent
                                setLocalProperties(localProperties);
                              }
                            }}
                            className="text-xs text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                          >
                            Supprimer l'image
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {localProperties?.actionType === "password" && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Mot-de-passe
                      </label>
                      <input
                        type="text"
                        value={localProperties?.password || ""}
                        onChange={(e) =>
                          handlePropertyChange("password", e.target.value)
                        }
                        onBlur={handleBlur}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Invitation à saisir
                      </label>
                      <input
                        type="text"
                        value={localProperties?.passwordPrompt || ""}
                        onChange={(e) =>
                          handlePropertyChange("passwordPrompt", e.target.value)
                        }
                        onBlur={handleBlur}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Message de succès
                      </label>
                      <input
                        type="text"
                        value={localProperties?.successMessage || ""}
                        onChange={(e) =>
                          handlePropertyChange("successMessage", e.target.value)
                        }
                        onBlur={handleBlur}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Message d'échec
                      </label>
                      <input
                        type="text"
                        value={localProperties?.failureMessage || ""}
                        onChange={(e) =>
                          handlePropertyChange("failureMessage", e.target.value)
                        }
                        onBlur={handleBlur}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    </div>
                  </>
                )}

                {localProperties?.actionType === "use_item" && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Objet requis (ID)
                      </label>
                      <input
                        type="text"
                        value={localProperties?.requiredItem || ""}
                        onChange={(e) =>
                          handlePropertyChange("requiredItem", e.target.value)
                        }
                        onBlur={handleBlur}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Message d'utilisation
                      </label>
                      <textarea
                        value={localProperties?.useItemMessage || ""}
                        onChange={(e) =>
                          handlePropertyChange("useItemMessage", e.target.value)
                        }
                        onBlur={handleBlur}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        rows={3}
                      />
                    </div>
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        checked={localProperties?.consumeItem || false}
                        onChange={(e) =>
                          handlePropertyChange("consumeItem", e.target.checked)
                        }
                        onBlur={handleBlur}
                        className="mr-2"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        Consumer l'objet utilisé
                      </span>
                    </div>
                  </>
                )}

                {localProperties?.actionType === "scene_change" && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Scène cible
                    </label>
                    <select
                      value={localProperties?.targetSceneId || ""}
                      onChange={(e) =>
                        handlePropertyChange("targetSceneId", e.target.value)
                      }
                      onBlur={handleBlur}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    >
                      <option value="">Selectionnez une scène...</option>
                      {currentGame?.scenes.map((scene) => (
                        <option key={scene.id} value={scene.id}>
                          {scene.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {localProperties?.actionType === "collect" && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        ID de l'objet (optionnel)
                      </label>
                      <input
                        type="text"
                        value={localProperties?.collectibleId || ""}
                        onChange={(e) =>
                          handlePropertyChange("collectibleId", e.target.value)
                        }
                        onBlur={handleBlur}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Description de l'objet
                      </label>
                      <textarea
                        value={localProperties?.description || ""}
                        onChange={(e) =>
                          handlePropertyChange("description", e.target.value)
                        }
                        onBlur={handleBlur}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        rows={2}
                        placeholder="Describe the object..."
                      />
                    </div>
                  </>
                )}

                {localProperties?.actionType === "sequence" && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        ID de la séquence
                      </label>
                      <input
                        type="text"
                        value={localProperties?.sequenceId || ""}
                        onChange={(e) =>
                          handlePropertyChange("sequenceId", e.target.value)
                        }
                        onBlur={handleBlur}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        placeholder="sequence1"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Position dans la séquence
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={localProperties?.sequencePosition || 1}
                        onChange={(e) =>
                          handlePropertyChange(
                            "sequencePosition",
                            parseInt(e.target.value),
                          )
                        }
                        onBlur={handleBlur}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    </div>
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        checked={localProperties?.sequenceResetOnError || false}
                        onChange={(e) =>
                          handlePropertyChange(
                            "sequenceResetOnError",
                            e.target.checked,
                          )
                        }
                        onBlur={handleBlur}
                        className="mr-2"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        Réinitialiser la séquence en cas d'erreur
                      </span>
                    </div>
                  </>
                )}

                <div className="flex items-center mt-2">
                  <input
                    type="checkbox"
                    id="deleteWhenComplete"
                    checked={localProperties?.deleteWhenComplete || false}
                    onChange={async (e) => {
                      const newValue = e.target.checked;
                      handlePropertyChange("deleteWhenComplete", newValue);
                      // Sauvegarde immédiate pour cette propriété critique
                      await updatePropertyImmediately(
                        "deleteWhenComplete",
                        newValue,
                      );
                    }}
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                  <label
                    htmlFor="deleteWhenComplete"
                    className="ml-2 block text-sm text-gray-700 dark:text-gray-300"
                  >
                    Supprimer l'objet lorsque l'action est complétée
                    {localProperties?.actionType === "password" && (
                      <span className="ml-1 text-xs text-primary-600 dark:text-primary-400">
                        (Recommandé pour les actions de mot de passe)
                      </span>
                    )}
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sprite Settings Section */}
        <div className="border border-amber-200 dark:border-amber-800 rounded-lg">
          <button
            onClick={() => setShowSprite(!showSprite)}
            className="w-full flex items-center justify-between p-3 text-left hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-colors"
          >
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-amber-700 dark:text-amber-300">
                🎨 Paramètres du Sprite
              </span>
            </div>
            {showSprite ? (
              <ChevronUp className="h-4 w-4 text-gray-600 dark:text-gray-300" />
            ) : (
              <ChevronDown className="h-4 w-4 text-gray-600 dark:text-gray-300" />
            )}
          </button>

          {showSprite && (
            <div className="p-3 border-t border-amber-200 dark:border-amber-800 space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  URL du Sprite
                </label>
                <input
                  type="text"
                  value={localProperties?.sprite || ""}
                  onChange={(e) =>
                    handlePropertyChange("sprite", e.target.value)
                  }
                  onBlur={handleBlur}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="https://example.com/sprite.png"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Échelle du Sprite
                </label>
                <input
                  type="number"
                  value={localProperties?.spriteScale || 1}
                  onChange={(e) =>
                    handlePropertyChange(
                      "spriteScale",
                      parseFloat(e.target.value),
                    )
                  }
                  onBlur={handleBlur}
                  step="0.1"
                  min="0.1"
                  max="10"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>

              {localProperties?.sprite && (
                <div className="mt-2">
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    Aperçu:
                  </p>
                  <div className="relative bg-gray-100 dark:bg-gray-700 rounded-lg p-2 w-32 h-32 mx-auto">
                    <img
                      src={localProperties.sprite}
                      alt="Sprite preview"
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src =
                          "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJjdXJyZW50Q29sb3IiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBjbGFzcz0ibHVjaWRlIGx1Y2lkZS1pbWFnZS1vZmYiPjxsaW5lIHgxPSIyIiB5MT0iMiIgeDI9IjIyIiB5Mj0iMjIiLz48cGF0aCBkPSJNMTAuNSAxMC41IDQgNSIvPjxwYXRoIGQ9Im0xNCAxNCA1IDUiLz48cGF0aCBkPSJNMTYuNSA3LjVDMTggOSAyMSAxMi41IDIxIDEyLjVjMCAwLTEuODggMi0zLjUgMy41Ii8+PHBhdGggZD0iTTIgMTIuNUMyIDEyLjUgNS41IDcgOS41IDVNNSAyMWgxNC4zNGE0IDQgMCAwIDAgMS42Ni03LjI1TTMgM2gxOCIvPjwvc3ZnPg==";
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sound Settings Section - Update colors */}
        <div className="border border-cyan-200 dark:border-cyan-800 rounded-lg">
          <button
            onClick={() => setShowSound(!showSound)}
            className="w-full flex items-center justify-between p-3 text-left hover:bg-cyan-50 dark:hover:bg-cyan-900/20 transition-colors"
          >
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-cyan-700 dark:text-cyan-300">
                🔊 Réglages sonores
              </span>
            </div>
            {showSound ? (
              <ChevronUp className="h-4 w-4 text-gray-600 dark:text-gray-300" />
            ) : (
              <ChevronDown className="h-4 w-4 text-gray-600 dark:text-gray-300" />
            )}
          </button>

          {showSound && (
            <div className="p-3 border-t border-cyan-200 dark:border-cyan-800">
              <p className="text-xs text-gray-600 dark:text-gray-400 mb-3">
                Ajouter un retour audio pour différentes actions
              </p>

              <div className="space-y-4">
                {/* Click Sound */}
                <div>
                  <SoundManager
                    title="Click Sound"
                    selectedSound={localProperties?.clickSound || ""}
                    onSoundSelect={(url) =>
                      handleSoundPropertyChange("clickSound", url)
                    }
                  />
                </div>

                {/* Success Sound - for password, sequence, use_item, switch */}
                {["password", "sequence", "use_item", "switch"].includes(
                  localProperties?.actionType,
                ) && (
                  <div>
                    <SoundManager
                      title="Success Sound"
                      selectedSound={localProperties?.successSound || ""}
                      onSoundSelect={(url) =>
                        handleSoundPropertyChange("successSound", url)
                      }
                    />
                  </div>
                )}

                {/* Error Sound - for password, sequence, use_item */}
                {["password", "sequence", "use_item"].includes(
                  localProperties?.actionType,
                ) && (
                  <div>
                    <SoundManager
                      title="Error Sound"
                      selectedSound={localProperties?.errorSound || ""}
                      onSoundSelect={(url) =>
                        handleSoundPropertyChange("errorSound", url)
                      }
                    />
                  </div>
                )}

                {/* Collect Sound - for collect action */}
                {localProperties?.actionType === "collect" && (
                  <div>
                    <SoundManager
                      title="Collect Sound"
                      selectedSound={localProperties?.collectSound || ""}
                      onSoundSelect={(url) =>
                        handleSoundPropertyChange("collectSound", url)
                      }
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Conditional Settings Section - Update colors */}
        <div className="border border-violet-200 dark:border-violet-800 rounded-lg">
          <button
            onClick={() => setShowConditional(!showConditional)}
            className="w-full flex items-center justify-between p-3 text-left hover:bg-violet-50 dark:hover:bg-violet-900/20 transition-colors"
          >
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-violet-700 dark:text-violet-300">
                🔒 Paramètres Conditionnels
              </span>
            </div>
            {showConditional ? (
              <ChevronUp className="h-4 w-4 text-gray-600 dark:text-gray-300" />
            ) : (
              <ChevronDown className="h-4 w-4 text-gray-600 dark:text-gray-300" />
            )}
          </button>

          {showConditional && (
            <div className="p-3 border-t border-violet-200 dark:border-violet-800">
              <p className="text-xs text-gray-600 dark:text-gray-400 mb-3">
                Définissez les conditions pour que cette action soit disponible
              </p>

              <div className="space-y-3">
                <div className="flex items-center">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={localProperties?.isHidden || false}
                      onChange={(e) =>
                        handlePropertyChange("isHidden", e.target.checked)
                      }
                      onBlur={handleBlur}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">
                      Caché par défaut
                    </span>
                  </label>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Objets requis dans l'inventaire (ID séparés par des
                    virgules)
                  </label>
                  <input
                    type="text"
                    value={
                      localProperties?.enableConditions?.requiredItems?.join(
                        ", ",
                      ) || ""
                    }
                    onChange={(e) => {
                      const input = e.target.value;
                      // Allow typing even if invalid for better UX
                      handlePropertyChange("enableConditions", {
                        ...localProperties?.enableConditions,
                        requiredItems: input
                          ? input.split(",").map((id) => id.trim())
                          : [],
                      });
                    }}
                    onBlur={(e) => {
                      const input = e.target.value;
                      if (input && !validateUUIDList(input)) {
                        setLocalError(
                          "Invalid UUID format. Please use valid object IDs.",
                        );
                        return;
                      }
                      setLocalError("");
                      handleBlur();
                    }}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="obj1, obj2, obj3"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Objets qui doivent avoir été cliqués (ID séparés par des
                    virgules)
                  </label>
                  <input
                    type="text"
                    value={
                      localProperties?.enableConditions?.requiredClicks?.join(
                        ", ",
                      ) || ""
                    }
                    onChange={(e) => {
                      const input = e.target.value;
                      handlePropertyChange("enableConditions", {
                        ...localProperties?.enableConditions,
                        requiredClicks: input
                          ? input.split(",").map((id) => id.trim())
                          : [],
                      });
                    }}
                    onBlur={(e) => {
                      const input = e.target.value;
                      if (input && !validateUUIDList(input)) {
                        setLocalError("Invalid UUID format in Required Clicks");
                        return;
                      }
                      setLocalError("");
                      handleBlur();
                    }}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="obj1, obj2, obj3"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Interrupteurs qui doivent être activés (ID séparés par des
                    virgules)
                  </label>
                  <input
                    type="text"
                    value={
                      localProperties?.enableConditions?.requiredSwitches?.join(
                        ", ",
                      ) || ""
                    }
                    onChange={(e) => {
                      const input = e.target.value;
                      handlePropertyChange("enableConditions", {
                        ...localProperties?.enableConditions,
                        requiredSwitches: input
                          ? input.split(",").map((id) => id.trim())
                          : [],
                      });
                    }}
                    onBlur={(e) => {
                      const input = e.target.value;
                      if (input && !validateUUIDList(input)) {
                        setLocalError(
                          "Invalid UUID format in Required Switches",
                        );
                        return;
                      }
                      setLocalError("");
                      handleBlur();
                    }}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="switch1, switch2, switch3"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Message si conditions non remplies
                  </label>
                  <textarea
                    value={localProperties?.enableConditions?.failMessage || ""}
                    onChange={(e) =>
                      handlePropertyChange("enableConditions", {
                        ...localProperties?.enableConditions,
                        failMessage: e.target.value,
                      })
                    }
                    onBlur={handleBlur}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="Message personnalisé quand les conditions ne sont pas remplies"
                    rows={3}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Advanced Settings Section - REFACTORED */}
        {/* Advanced Settings Section */}
        <div className="border border-rose-200 dark:border-rose-800 rounded-lg">
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="w-full flex items-center justify-between p-3 text-left hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors"
          >
            <div className="flex items-center space-x-2">
              <Settings className="h-4 w-4 text-rose-700 dark:text-rose-300" />
              <span className="text-sm font-medium text-rose-700 dark:text-rose-300">
                Action Secondaire (Avancé)
              </span>
            </div>
            {showAdvanced ? (
              <ChevronUp className="h-4 w-4 text-gray-600 dark:text-gray-300" />
            ) : (
              <ChevronDown className="h-4 w-4 text-gray-600 dark:text-gray-300" />
            )}
          </button>

          {showAdvanced && (
            <div className="p-3 border-t border-rose-200 dark:border-rose-800 space-y-4">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Déclenche une action supplémentaire lorsque l'action principale
                réussit. Par exemple, après avoir entré un mot de passe, donnez
                un objet au joueur.
              </p>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Type d'action secondaire
                </label>
                <select
                  value={localProperties?.secondaryAction?.actionType || ""}
                  onChange={(e) =>
                    handleSecondaryActionTypeChange(e.target.value)
                  }
                  onBlur={handleBlur}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="">Aucune</option>
                  <option value="message">Afficher un message</option>
                  <option value="collect">Collecter un objet</option>
                  <option value="scene_change">Changer de scène</option>
                </select>
              </div>

              {localProperties?.secondaryAction?.actionType === "message" && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Message
                  </label>
                  <textarea
                    value={localProperties.secondaryAction.dialogText || ""}
                    onChange={(e) =>
                      handleSecondaryPropertyChange(
                        "dialogText",
                        e.target.value,
                      )
                    }
                    onBlur={handleBlur}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    rows={3}
                  />
                </div>
              )}

              {localProperties?.secondaryAction?.actionType === "collect" && (
                <div className="space-y-3 p-3 bg-gray-50 dark:bg-gray-900/30 rounded-lg">
                  <h5 className="text-sm font-medium text-gray-800 dark:text-gray-200">
                    Paramètres de collecte
                  </h5>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Nom de l'objet collecté
                    </label>
                    <input
                      type="text"
                      value={localProperties.secondaryAction.name || ""}
                      onChange={(e) =>
                        handleSecondaryPropertyChange("name", e.target.value)
                      }
                      onBlur={handleBlur}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      ID de l'objet (optionnel)
                    </label>
                    <input
                      type="text"
                      value={
                        localProperties.secondaryAction.collectibleId || ""
                      }
                      onChange={(e) =>
                        handleSecondaryPropertyChange(
                          "collectibleId",
                          e.target.value,
                        )
                      }
                      onBlur={handleBlur}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Description de l'objet
                    </label>
                    <textarea
                      value={localProperties.secondaryAction.description || ""}
                      onChange={(e) =>
                        handleSecondaryPropertyChange(
                          "description",
                          e.target.value,
                        )
                      }
                      onBlur={handleBlur}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      rows={2}
                    />
                  </div>
                </div>
              )}

              {localProperties?.secondaryAction?.actionType ===
                "scene_change" && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Scène cible
                  </label>
                  <select
                    value={localProperties.secondaryAction.targetSceneId || ""}
                    onChange={(e) =>
                      handleSecondaryPropertyChange(
                        "targetSceneId",
                        e.target.value,
                      )
                    }
                    onBlur={handleBlur}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value="">Selectionnez une scène...</option>
                    {currentGame?.scenes.map((scene) => (
                      <option key={scene.id} value={scene.id}>
                        {scene.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Nouvelle section pour la couleur de hover */}
        <div className="border border-violet-200 dark:border-violet-800 rounded-lg">
          <button
            onClick={() => setShowHoverColor(!showHoverColor)}
            className="w-full flex items-center justify-between p-3 text-left hover:bg-violet-50 dark:hover:bg-violet-900/20 transition-colors"
          >
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-violet-700 dark:text-violet-300">
                🎨 Couleur de hover
              </span>
            </div>
            {showHoverColor ? (
              <ChevronUp className="h-4 w-4 text-gray-600 dark:text-gray-300" />
            ) : (
              <ChevronDown className="h-4 w-4 text-gray-600 dark:text-gray-300" />
            )}
          </button>
          {showHoverColor && (
            <div className="p-3 border-t border-violet-200 dark:border-violet-800 space-y-3">
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Sélectionnez une couleur pour le hover (laissez vide pour la
                valeur par défaut):
              </p>
              <div className="flex flex-wrap gap-2">
                {predefinedColors.map((color) => (
                  <button
                    key={color}
                    onClick={() =>
                      setLocalProperties((prev: any) => ({
                        ...prev,
                        hoverColor: color,
                      }))
                    }
                    className={`w-8 h-8 rounded-full border-2 ${
                      localProperties?.hoverColor === color
                        ? "border-violet-700 dark:border-violet-300"
                        : "border-transparent"
                    }`}
                    style={{ background: color || "transparent" }}
                    title={color || "Défaut"}
                  />
                ))}
              </div>
              {/* Option d'entrée manuelle */}
              <div className="mt-3">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Couleur personnalisée
                </label>
                <input
                  type="text"
                  value={localProperties?.hoverColor || ""}
                  onChange={(e) =>
                    setLocalProperties((prev: any) => ({
                      ...prev,
                      hoverColor: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="e.g. rgba(0,0,0,0.3) ou #00000033"
                />
              </div>
              <div className="mt-3">
                <button
                  onClick={async () => {
                    await updatePropertyImmediately(
                      "hoverColor",
                      localProperties?.hoverColor || "",
                    );
                    setCopiedId("hoverColorConfirmed");
                    setTimeout(() => setCopiedId(null), 2000);
                  }}
                  className={`px-4 py-2 rounded-md transition-colors ${
                    copiedId === "hoverColorConfirmed"
                      ? "bg-green-600 text-white"
                      : "bg-violet-600 hover:bg-violet-700 text-white"
                  }`}
                >
                  {copiedId === "hoverColorConfirmed"
                    ? "Couleur confirmée !"
                    : "Confirmer la couleur"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
