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
  onDelete: () => Promise<void>;
  onClose: () => void;
}

export const ObjectPropertiesPanel: React.FC<ObjectPropertiesPanelProps> = ({
  objectId,
  onDelete,
  onClose,
}) => {
  // Ajouter un nouveau state
  const [showBasic, setShowBasic] = useState(false);
  const [showIdentifiers, setShowIdentifiers] = useState(false);
  const { currentScene, currentGame, updateInteractiveObject, clearError } =
    useGameStore();
  const [localError, setLocalError] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showSound, setShowSound] = useState(false);
  const [showSprite, setShowSprite] = useState(false);
  const [showConditional, setShowConditional] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [localProperties, setLocalProperties] = useState<any>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showHoverColor, setShowHoverColor] = useState(false);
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
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = async () => {
    await onDelete();
    setShowDeleteConfirm(false);
  };

  const validateUUIDList = (input: string): boolean => {
    if (!input.trim()) return true;
    const uuidPattern = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    const ids = input.split(",").map((id) => id.trim()).filter((id) => id.length > 0);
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
    const success = await updateInteractiveObject(objectId, { properties: updated });
    if (!success) {
      setLocalError(`Failed to update ${property}. Please try again.`);
      setLocalProperties((prev: any) => ({
        ...prev,
        [property]: (obj.properties as any)[property] || ""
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
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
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
                  Utilisez cet ID pour référencer cet objet dans les conditions ou
                  les actions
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
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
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
                    onChange={(e) => handlePropertyChange("name", e.target.value)}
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
                    <option value="dialog">Afficher un dialogue</option>
                    <option value="password">Tester un mot-de-passe</option>
                    <option value="use_item">Utiliser un objet</option>
                    <option value="sequence">Séquence d'objets</option>
                    <option value="switch">Switch</option>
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
                      <input
                        type="text"
                        value={localProperties?.useItemMessage || ""}
                        onChange={(e) =>
                          handlePropertyChange("useItemMessage", e.target.value)
                        }
                        onBlur={handleBlur}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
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
                    id="popupFullscreen"
                    checked={localProperties?.popupFullscreen || false}
                    onChange={(e) => handlePropertyChange("popupFullscreen", e.target.checked)}
                    onBlur={handleBlur}
                    className="h-4 w-4"
                  />
                  <label htmlFor="popupFullscreen" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                    Ouvrir en popup plein écran
                  </label>
                </div>

                {/* Checkbox for deleteWhenComplete - common to all actions */}
                <div className="flex items-center mt-2">
                  <input
                    type="checkbox"
                    id="deleteWhenComplete"
                    checked={localProperties?.deleteWhenComplete || false}
                    onChange={(e) =>
                      handlePropertyChange("deleteWhenComplete", e.target.checked)
                    }
                    onBlur={handleBlur}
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
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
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
                  Sprite Scale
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
                    Preview:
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
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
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
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>

          {showConditional && (
            <div className="p-3 border-t border-violet-200 dark:border-violet-800">
              <p className="text-xs text-gray-600 dark:text-gray-400 mb-3">
                Définissez les conditions pour que cette action soit
                disponible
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
                        requiredItems: input ? input.split(',').map(id => id.trim()) : []
                      });
                    }}
                    onBlur={(e) => {
                      const input = e.target.value;
                      if (input && !validateUUIDList(input)) {
                        setLocalError("Invalid UUID format. Please use valid object IDs.");
                        return;
                      }
                      setLocalError("");
                    }}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="Enter object IDs separated by commas"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Objets qui doivent avoir été cliqués (ID séparés par des
                    virgules)
                  </label>
                  <input
                    type="text"
                    value={localProperties?.enableConditions?.requiredClicks?.join(", ") || ""}
                    onChange={(e) => {
                      const input = e.target.value;
                      handlePropertyChange("enableConditions", {
                        ...localProperties?.enableConditions,
                        requiredClicks: input ? input.split(',').map(id => id.trim()) : []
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
                    value={localProperties?.enableConditions?.requiredSwitches?.join(", ") || ""}
                    onChange={(e) => {
                      const input = e.target.value;
                      handlePropertyChange("enableConditions", {
                        ...localProperties?.enableConditions,
                        requiredSwitches: input ? input.split(',').map(id => id.trim()) : []
                      });
                    }}
                    onBlur={(e) => {
                      const input = e.target.value;
                      if (input && !validateUUIDList(input)) {
                        setLocalError("Invalid UUID format in Required Switches");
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
                  <input
                    type="text"
                    value={
                      localProperties?.enableConditions?.failMessage || ""
                    }
                    onChange={(e) =>
                      handlePropertyChange("enableConditions", {
                        ...localProperties?.enableConditions,
                        failMessage: e.target.value,
                      })
                    }
                    onBlur={handleBlur}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="Message personnalisé quand les conditions ne sont pas remplies"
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
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>

          {showAdvanced && (
            <div className="p-3 border-t border-rose-200 dark:border-rose-800 space-y-4">
               <p className="text-xs text-gray-500 dark:text-gray-400">
                Déclenche une action supplémentaire lorsque l'action principale réussit.
                Par exemple, après avoir entré un mot de passe, donnez un objet au joueur.
              </p>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Type d'action secondaire
                </label>
                <select
                  value={localProperties?.secondaryAction?.actionType || ""}
                  onChange={(e) => handleSecondaryActionTypeChange(e.target.value)}
                  onBlur={handleBlur}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="">Aucune</option>
                  <option value="message">Afficher un message</option>
                  <option value="collect">Collecter un objet</option>
                  <option value="scene_change">Changer de scène</option>
                </select>
              </div>

              {localProperties?.secondaryAction?.actionType === 'message' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Message
                  </label>
                  <textarea
                    value={localProperties.secondaryAction.dialogText || ''}
                    onChange={(e) => handleSecondaryPropertyChange('dialogText', e.target.value)}
                    onBlur={handleBlur}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    rows={3}
                  />
                </div>
              )}

              {localProperties?.secondaryAction?.actionType === 'collect' && (
                <div className="space-y-3 p-3 bg-gray-50 dark:bg-gray-900/30 rounded-lg">
                  <h5 className="text-sm font-medium text-gray-800 dark:text-gray-200">Paramètres de collecte</h5>
                   <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Nom de l'objet collecté
                      </label>
                      <input
                        type="text"
                        value={localProperties.secondaryAction.name || ''}
                        onChange={(e) => handleSecondaryPropertyChange('name', e.target.value)}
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
                        value={localProperties.secondaryAction.collectibleId || ''}
                        onChange={(e) => handleSecondaryPropertyChange('collectibleId', e.target.value)}
                        onBlur={handleBlur}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Description de l'objet
                      </label>
                      <textarea
                        value={localProperties.secondaryAction.description || ''}
                        onChange={(e) => handleSecondaryPropertyChange('description', e.target.value)}
                        onBlur={handleBlur}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        rows={2}
                      />
                    </div>
                </div>
              )}
              
              {localProperties?.secondaryAction?.actionType === 'scene_change' && (
                 <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Scène cible
                    </label>
                    <select
                      value={localProperties.secondaryAction.targetSceneId || ""}
                      onChange={(e) => handleSecondaryPropertyChange("targetSceneId", e.target.value)}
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
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>
          {showHoverColor && (
            <div className="p-3 border-t border-violet-200 dark:border-violet-800 space-y-3">
              <p className="text-xs text-gray-600 dark:text-gray-400">
          Sélectionnez une couleur pour le hover (laissez vide pour la valeur par défaut):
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
              await updatePropertyImmediately("hoverColor", localProperties?.hoverColor || "");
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

        {/* Delete Confirmation Dialog */}
        {showDeleteConfirm && (
          <div
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            role="dialog"
            aria-modal="true"
          >
            <div
              className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-sm w-full p-6"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleConfirmDelete();
                } else if (e.key === "Escape") {
                  setShowDeleteConfirm(false);
                }
              }}
              tabIndex={0}
              ref={(el) => el?.focus()}
            >
              <div className="flex items-center space-x-3 mb-4">
                <div className="p-2 bg-red-100 dark:bg-red-900/20 rounded-lg">
                  <Trash2 className="h-6 w-6 text-red-600 dark:text-red-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Supprimer l'objet
                </h3>
              </div>

              <p className="text-gray-600 dark:text-gray-300 mb-6">
                êtes-vous sûr de vouloir supprimer "{obj.properties.name}" ?
                Cette action ne peut pas être annulée.
              </p>

              <div className="flex items-center space-x-3">
                <button
                  onClick={handleConfirmDelete}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  Supprimer l'objet
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white transition-colors"
                >
                  Annuler
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};