import React, { useState, useEffect } from "react";
import { Trash2, X, Settings, Copy, Check } from "lucide-react";
import { useGameStore } from "../../../stores/gameStore";
import { SoundManager } from "../SoundManager";
import {
  Section,
  TextField,
  CheckboxField,
  SelectField,
  ImagePreview,
} from "./PropertyFields";
import type {
  ObjectProperties,
  PanelSection,
  PanelStates,
  Scene,
  SecondaryAction,
} from "../../../types";

interface ObjectPropertiesPanelProps {
  objectId: string;
  onDeleteRequest: () => void;
  onClose: () => void;
  panelStates: PanelStates;
  onPanelToggle: (section: PanelSection) => void;
}

const ACTION_TYPES = [
  { value: "message", label: "Afficher un message" },
  { value: "collect", label: "Collecter un objet" },
  { value: "scene_change", label: "Changer de scène" },
  { value: "password", label: "Tester un mot-de-passe" },
  { value: "use_item", label: "Utiliser un objet" },
  { value: "sequence", label: "Séquence d'objets" },
  { value: "switch", label: "Switch" },
  { value: "inspect", label: "Inspecter un objet" },
];

const SECONDARY_ACTION_TYPES = [
  { value: "", label: "Aucune" },
  ...ACTION_TYPES.slice(0, 3),
];

const PASSWORD_FIELDS = [
  ["password", "Mot-de-passe"],
  ["passwordPrompt", "Invitation à saisir"],
  ["successMessage", "Message de succès"],
  ["failureMessage", "Message d'échec"],
] as const;

/** Sounds, and the action types that use them (all when undefined). */
const SOUND_FIELDS: {
  key: "clickSound" | "successSound" | "errorSound" | "collectSound";
  title: string;
  actions?: string[];
}[] = [
  { key: "clickSound", title: "Click Sound" },
  {
    key: "successSound",
    title: "Success Sound",
    actions: ["password", "sequence", "use_item", "switch"],
  },
  {
    key: "errorSound",
    title: "Error Sound",
    actions: ["password", "sequence", "use_item"],
  },
  { key: "collectSound", title: "Collect Sound", actions: ["collect"] },
];

const ID_LIST_FIELDS = [
  {
    key: "requiredItems",
    label: "Objets requis dans l'inventaire (ID séparés par des virgules)",
    placeholder: "obj1, obj2, obj3",
    error: "Invalid UUID format. Please use valid object IDs.",
  },
  {
    key: "requiredClicks",
    label: "Objets qui doivent avoir été cliqués (ID séparés par des virgules)",
    placeholder: "obj1, obj2, obj3",
    error: "Invalid UUID format in Required Clicks",
  },
  {
    key: "requiredSwitches",
    label:
      "Interrupteurs qui doivent être activés (ID séparés par des virgules)",
    placeholder: "switch1, switch2, switch3",
    error: "Invalid UUID format in Required Switches",
  },
] as const;

// First option is empty: no hover color
const PREDEFINED_COLORS = [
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

const UUID_PATTERN =
  /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

const isValidUUIDList = (input: string) =>
  input
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean)
    .every((id) => UUID_PATTERN.test(id));

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const sceneOptions = (scenes: Scene[] = []) => [
  { value: "", label: "Selectionnez une scène..." },
  ...scenes.map((scene) => ({ value: scene.id, label: scene.name })),
];

export const ObjectPropertiesPanel: React.FC<ObjectPropertiesPanelProps> = ({
  objectId,
  onDeleteRequest,
  onClose,
  panelStates,
  onPanelToggle,
}) => {
  const { currentScene, currentGame, updateInteractiveObject, clearError } =
    useGameStore();
  const [isDragOver, setIsDragOver] = useState(false);
  const [localError, setLocalError] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const obj = currentScene?.interactiveObjects.find((o) => o.id === objectId);
  // Edited copy of the properties, saved on blur (or immediately for some fields)
  const [local, setLocal] = useState<ObjectProperties | null>(
    obj?.properties ?? null,
  );

  useEffect(() => {
    if (obj) setLocal(obj.properties);
  }, [obj]);

  if (!obj || !local) return null;

  const section = (key: PanelSection) => ({
    open: panelStates[key],
    onToggle: () => onPanelToggle(key),
  });

  const setProperty = <K extends keyof ObjectProperties>(
    key: K,
    value: ObjectProperties[K],
  ) => setLocal((prev) => prev && { ...prev, [key]: value });

  const save = async (properties: ObjectProperties, failMessage: string) => {
    setLocalError("");
    clearError();
    const success = await updateInteractiveObject(objectId, { properties });
    if (!success) setLocalError(failMessage);
    return success;
  };

  const handleBlur = () =>
    save(local, "Failed to update object properties. Please try again.");

  /** Sets one property and saves right away, reverting it on failure. */
  const saveProperty = async <K extends keyof ObjectProperties>(
    key: K,
    value: ObjectProperties[K],
    failMessage = `Failed to update ${key}. Please try again.`,
  ) => {
    setProperty(key, value);
    const success = await save({ ...local, [key]: value }, failMessage);
    if (!success) setProperty(key, obj.properties[key]);
    return success;
  };

  const setSecondary = (key: keyof SecondaryAction, value: string) =>
    setLocal(
      (prev) =>
        prev && {
          ...prev,
          secondaryAction: {
            ...prev.secondaryAction,
            [key]: value,
          } as SecondaryAction,
        },
    );

  // Switching type resets the secondary action, dropping the old type's fields
  const setSecondaryType = (actionType: string) =>
    setLocal((prev) => {
      if (!prev) return prev;
      const next = { ...prev };
      if (actionType) {
        next.secondaryAction = {
          actionType: actionType as SecondaryAction["actionType"],
        };
      } else {
        delete next.secondaryAction;
      }
      return next;
    });

  const setCondition = (
    key: keyof NonNullable<ObjectProperties["enableConditions"]>,
    value: string | string[],
  ) =>
    setProperty("enableConditions", {
      ...local.enableConditions,
      [key]: value,
    });

  const handleImageFile = (file: File) => {
    if (file.size > MAX_IMAGE_SIZE) {
      setLocalError("L'image est trop volumineuse (max 5MB)");
      return;
    }
    if (!file.type.startsWith("image/")) {
      setLocalError("Le fichier doit être une image");
      return;
    }

    // Stored inline as a data URL
    const reader = new FileReader();
    reader.onload = (event) =>
      saveProperty(
        "inspectImage",
        event.target?.result as string,
        "Échec de la sauvegarde de l'image. Veuillez réessayer.",
      );
    reader.onerror = () => setLocalError("Erreur lors de la lecture du fichier");
    reader.readAsDataURL(file);
  };

  const flashCopied = (id: string) => {
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const copyToClipboard = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      flashCopied(id);
    } catch (err) {
      console.error("Failed to copy to clipboard:", err);
    }
  };

  const copyIcon = (id: string) =>
    copiedId === id ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />;

  const actionType = local.actionType;
  const otherObjects = currentScene?.interactiveObjects.filter(
    (o) => o.id !== obj.id,
  );

  return (
    <div className="h-full flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Propriétés de l'objet
          </h3>
          <div className="flex items-center space-x-2">
            <button
              onClick={onDeleteRequest}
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

        {localError && (
          <div className="text-red-600 dark:text-red-400 text-sm bg-red-50 dark:bg-red-900/20 p-2 rounded">
            {localError}
          </div>
        )}

        <Section title="🔑 Identifiants" color="indigo" {...section("identifiers")}>
          <div className="bg-purple-50 dark:bg-purple-900/20 p-3 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-purple-700 dark:text-purple-300">
                ID de l'objet
              </label>
              <button
                onClick={() => copyToClipboard(obj.id, "full")}
                className="flex items-center space-x-1 px-2 py-1 text-xs bg-purple-600 text-white rounded hover:bg-purple-700 transition-colors"
              >
                {copyIcon("full")}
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

          {otherObjects && otherObjects.length > 0 && (
            <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
              <h4 className="text-sm font-medium text-blue-700 dark:text-blue-300 mb-2">
                Objets disponibles dans cette scène
              </h4>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {otherObjects.map((otherObj) => (
                  <div
                    key={otherObj.id}
                    className="flex items-center justify-between text-xs bg-white dark:bg-gray-800 p-2 rounded"
                  >
                    <span className="text-gray-700 dark:text-gray-300 truncate">
                      {otherObj.properties.name}
                    </span>
                    <button
                      onClick={() => copyToClipboard(otherObj.id, otherObj.id)}
                      className="flex items-center space-x-1 px-1 py-0.5 text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-800/30 rounded transition-colors"
                    >
                      {copyIcon(otherObj.id)}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Section>

        <Section title="⚙️ Options de base" color="emerald" {...section("basic")}>
          <TextField
            label="Nom de l'objet"
            value={local.name || ""}
            onValue={(v) => setProperty("name", v)}
            onBlur={handleBlur}
          />

          <SelectField
            label="Type d'action"
            value={actionType || "message"}
            onChange={(v) => setProperty("actionType", v)}
            onBlur={handleBlur}
            options={ACTION_TYPES}
          />

          {(actionType === "message" || actionType === "dialog") && (
            <TextField
              label={actionType === "message" ? "Message" : "Texte du dialogue"}
              value={local.dialogText || ""}
              onValue={(v) => setProperty("dialogText", v)}
              onBlur={handleBlur}
              rows={3}
            />
          )}

          {actionType === "inspect" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Image d'inspection
              </label>

              <div className="mb-3">
                <label className="block text-xs text-gray-600 dark:text-gray-400 mb-2">
                  Importer une image
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleImageFile(file);
                    // Allow re-selecting the same file
                    e.target.value = "";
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
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragOver(false);
                    const imageFile = Array.from(e.dataTransfer.files).find(
                      (file) => file.type.startsWith("image/"),
                    );
                    if (imageFile) {
                      handleImageFile(imageFile);
                    } else {
                      setLocalError("Veuillez déposer un fichier image");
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
                        {isDragOver ? "Déposer l'image ici" : "Cliquer pour importer"}
                      </span>
                      {!isDragOver && " ou glisser-déposer"}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      PNG, JPG, GIF jusqu'à 5MB
                    </p>
                  </div>
                </label>
              </div>

              <TextField
                label="Ou entrer une URL"
                value={local.inspectImage || ""}
                onValue={(v) => setProperty("inspectImage", v)}
                onBlur={handleBlur}
                placeholder="https://exemple.com/image.jpg"
              />

              {local.inspectImage && (
                <>
                  <ImagePreview
                    src={local.inspectImage}
                    alt="Aperçu inspection"
                    label="Aperçu de l'image d'inspection:"
                  />
                  <div className="text-center mt-2">
                    <button
                      type="button"
                      onClick={() =>
                        saveProperty(
                          "inspectImage",
                          "",
                          "Échec de la suppression de l'image. Veuillez réessayer.",
                        )
                      }
                      className="text-xs text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                    >
                      Supprimer l'image
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {actionType === "password" &&
            PASSWORD_FIELDS.map(([key, label]) => (
              <TextField
                key={key}
                label={label}
                value={local[key] || ""}
                onValue={(v) => setProperty(key, v)}
                onBlur={handleBlur}
              />
            ))}

          {actionType === "use_item" && (
            <>
              <TextField
                label="Objet requis (ID)"
                value={local.requiredItem || ""}
                onValue={(v) => setProperty("requiredItem", v)}
                onBlur={handleBlur}
              />
              <TextField
                label="Message d'utilisation"
                value={local.useItemMessage || ""}
                onValue={(v) => setProperty("useItemMessage", v)}
                onBlur={handleBlur}
                rows={3}
              />
              <CheckboxField
                label="Consumer l'objet utilisé"
                checked={local.consumeItem || false}
                onChange={(v) => setProperty("consumeItem", v)}
                onBlur={handleBlur}
              />
            </>
          )}

          {actionType === "scene_change" && (
            <SelectField
              label="Scène cible"
              value={local.targetSceneId || ""}
              onChange={(v) => setProperty("targetSceneId", v)}
              onBlur={handleBlur}
              options={sceneOptions(currentGame?.scenes)}
            />
          )}

          {actionType === "collect" && (
            <>
              <TextField
                label="ID de l'objet (optionnel)"
                value={local.collectibleId || ""}
                onValue={(v) => setProperty("collectibleId", v)}
                onBlur={handleBlur}
              />
              <TextField
                label="Description de l'objet"
                value={local.description || ""}
                onValue={(v) => setProperty("description", v)}
                onBlur={handleBlur}
                rows={2}
                placeholder="Describe the object..."
              />
            </>
          )}

          {actionType === "sequence" && (
            <>
              <TextField
                label="ID de la séquence"
                value={local.sequenceId || ""}
                onValue={(v) => setProperty("sequenceId", v)}
                onBlur={handleBlur}
                placeholder="sequence1"
              />
              <TextField
                label="Position dans la séquence"
                type="number"
                min={1}
                value={local.sequencePosition || 1}
                onValue={(v) => setProperty("sequencePosition", parseInt(v))}
                onBlur={handleBlur}
              />
              <CheckboxField
                label="Réinitialiser la séquence en cas d'erreur"
                checked={local.sequenceResetOnError || false}
                onChange={(v) => setProperty("sequenceResetOnError", v)}
                onBlur={handleBlur}
              />
            </>
          )}

          <CheckboxField
            label={
              <>
                Supprimer l'objet lorsque l'action est complétée
                {actionType === "password" && (
                  <span className="ml-1 text-xs text-primary-600 dark:text-primary-400">
                    (Recommandé pour les actions de mot de passe)
                  </span>
                )}
              </>
            }
            checked={local.deleteWhenComplete || false}
            onChange={(v) => saveProperty("deleteWhenComplete", v)}
          />
        </Section>

        <Section title="🎨 Paramètres du Sprite" color="amber" {...section("sprite")}>
          <TextField
            label="URL du Sprite"
            value={local.sprite || ""}
            onValue={(v) => setProperty("sprite", v)}
            onBlur={handleBlur}
            placeholder="https://example.com/sprite.png"
          />
          <TextField
            label="Échelle du Sprite"
            type="number"
            value={local.spriteScale || 1}
            onValue={(v) => setProperty("spriteScale", parseFloat(v))}
            onBlur={handleBlur}
            step={0.1}
            min={0.1}
            max={10}
          />
          {local.sprite && (
            <ImagePreview src={local.sprite} alt="Sprite preview" label="Aperçu:" />
          )}
        </Section>

        <Section title="🔊 Réglages sonores" color="cyan" {...section("sound")}>
          <p className="text-xs text-gray-600 dark:text-gray-400">
            Ajouter un retour audio pour différentes actions
          </p>
          <div className="space-y-4">
            {SOUND_FIELDS.filter(
              ({ actions }) => !actions || actions.includes(actionType),
            ).map(({ key, title }) => (
              <SoundManager
                key={key}
                title={title}
                selectedSound={local[key] || ""}
                onSoundSelect={(url) =>
                  saveProperty(
                    key,
                    url,
                    "Failed to update sound property. Please try again.",
                  )
                }
              />
            ))}
          </div>
        </Section>

        <Section
          title="🔒 Paramètres Conditionnels"
          color="violet"
          {...section("conditional")}
        >
          <p className="text-xs text-gray-600 dark:text-gray-400">
            Définissez les conditions pour que cette action soit disponible
          </p>

          <CheckboxField
            label="Caché par défaut"
            checked={local.isHidden || false}
            onChange={(v) => setProperty("isHidden", v)}
            onBlur={handleBlur}
          />

          {ID_LIST_FIELDS.map(({ key, label, placeholder, error }) => (
            <TextField
              key={key}
              label={label}
              placeholder={placeholder}
              value={local.enableConditions?.[key]?.join(", ") || ""}
              // Invalid input is allowed while typing, and checked on blur
              onValue={(input) =>
                setCondition(
                  key,
                  input ? input.split(",").map((id) => id.trim()) : [],
                )
              }
              onBlur={(input) => {
                if (input && !isValidUUIDList(input)) {
                  setLocalError(error);
                  return;
                }
                handleBlur();
              }}
            />
          ))}

          <TextField
            label="Message si conditions non remplies"
            value={local.enableConditions?.failMessage || ""}
            onValue={(v) => setCondition("failMessage", v)}
            onBlur={handleBlur}
            placeholder="Message personnalisé quand les conditions ne sont pas remplies"
            rows={3}
          />
        </Section>

        <Section
          title={
            <>
              <Settings className="h-4 w-4" />
              <span>Action Secondaire (Avancé)</span>
            </>
          }
          color="rose"
          {...section("advanced")}
        >
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Déclenche une action supplémentaire lorsque l'action principale
            réussit. Par exemple, après avoir entré un mot de passe, donnez un
            objet au joueur.
          </p>
          <SelectField
            label="Type d'action secondaire"
            value={local.secondaryAction?.actionType || ""}
            onChange={setSecondaryType}
            onBlur={handleBlur}
            options={SECONDARY_ACTION_TYPES}
          />

          {local.secondaryAction?.actionType === "message" && (
            <TextField
              label="Message"
              value={local.secondaryAction.dialogText || ""}
              onValue={(v) => setSecondary("dialogText", v)}
              onBlur={handleBlur}
              rows={3}
            />
          )}

          {local.secondaryAction?.actionType === "collect" && (
            <div className="space-y-3 p-3 bg-gray-50 dark:bg-gray-900/30 rounded-lg">
              <h5 className="text-sm font-medium text-gray-800 dark:text-gray-200">
                Paramètres de collecte
              </h5>
              <TextField
                label="Nom de l'objet collecté"
                value={local.secondaryAction.name || ""}
                onValue={(v) => setSecondary("name", v)}
                onBlur={handleBlur}
              />
              <TextField
                label="ID de l'objet (optionnel)"
                value={local.secondaryAction.collectibleId || ""}
                onValue={(v) => setSecondary("collectibleId", v)}
                onBlur={handleBlur}
              />
              <TextField
                label="Description de l'objet"
                value={local.secondaryAction.description || ""}
                onValue={(v) => setSecondary("description", v)}
                onBlur={handleBlur}
                rows={2}
              />
            </div>
          )}

          {local.secondaryAction?.actionType === "scene_change" && (
            <SelectField
              label="Scène cible"
              value={local.secondaryAction.targetSceneId || ""}
              onChange={(v) => setSecondary("targetSceneId", v)}
              onBlur={handleBlur}
              options={sceneOptions(currentGame?.scenes)}
            />
          )}
        </Section>

        <Section title="🎨 Couleur de hover" color="violet" {...section("hoverColor")}>
          <p className="text-xs text-gray-600 dark:text-gray-400">
            Sélectionnez une couleur pour le hover (laissez vide pour la valeur
            par défaut):
          </p>
          <div className="flex flex-wrap gap-2">
            {PREDEFINED_COLORS.map((color) => (
              <button
                key={color}
                onClick={() => setProperty("hoverColor", color)}
                className={`w-8 h-8 rounded-full border-2 ${
                  local.hoverColor === color
                    ? "border-violet-700 dark:border-violet-300"
                    : "border-transparent"
                }`}
                style={{ background: color || "transparent" }}
                title={color || "Défaut"}
              />
            ))}
          </div>
          <TextField
            label="Couleur personnalisée"
            value={local.hoverColor || ""}
            onValue={(v) => setProperty("hoverColor", v)}
            placeholder="e.g. rgba(0,0,0,0.3) ou #00000033"
          />
          <button
            onClick={async () => {
              await saveProperty("hoverColor", local.hoverColor || "");
              flashCopied("hoverColorConfirmed");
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
        </Section>
      </div>
    </div>
  );
};
