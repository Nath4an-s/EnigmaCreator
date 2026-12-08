import React from "react";
import {
  ArrowUp,
  ArrowDown,
  ChevronDown,
  ChevronRight,
  Image,
  Pencil,
  X,
} from "lucide-react";
import type { Scene } from "../../../types";

interface SceneListProps {
  /** Scenes, already sorted by position. */
  scenes: Scene[];
  currentSceneId?: string;
  selectedObjectId: string | null;
  expandedScenes: Set<string>;
  isCreatingScene: boolean;
  onCreateScene: () => void;
  onSelectScene: (scene: Scene) => void;
  onMoveScene: (sceneId: string, direction: "up" | "down") => void;
  onEditScene: (scene: Scene) => void;
  onDeleteScene: (sceneId: string) => void;
  onToggleExpanded: (sceneId: string) => void;
  onSelectObject: (objectId: string, sceneId: string) => void;
  onDeleteObject: (objectId: string) => void;
}

/** Keyboard (Enter/Space) and mouse activation for non-button rows. */
const activate = (action: () => void) => ({
  onClick: action,
  tabIndex: 0,
  role: "button",
  onKeyDown: (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") action();
  },
});

/** Icon button inside a clickable row: does not trigger the row. */
const RowButton: React.FC<{
  onClick: () => void;
  title: string;
  className: string;
  disabled?: boolean;
  children: React.ReactNode;
}> = ({ onClick, title, className, disabled, children }) => (
  <button
    onClick={(e) => {
      e.stopPropagation();
      onClick();
    }}
    disabled={disabled}
    className={className}
    title={title}
    tabIndex={-1}
  >
    {children}
  </button>
);

export const SceneList: React.FC<SceneListProps> = ({
  scenes,
  currentSceneId,
  selectedObjectId,
  expandedScenes,
  isCreatingScene,
  onCreateScene,
  onSelectScene,
  onMoveScene,
  onEditScene,
  onDeleteScene,
  onToggleExpanded,
  onSelectObject,
  onDeleteObject,
}) => {
  if (scenes.length === 0) {
    return (
      <div className="text-center py-8">
        <Image className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
        <p className="text-gray-500 dark:text-gray-400 text-sm mb-4">
          Pas de scènes créées pour ce jeu.
        </p>
        <button
          onClick={onCreateScene}
          disabled={isCreatingScene}
          className="text-primary-600 dark:text-primary-400 hover:underline text-sm disabled:opacity-50"
        >
          {isCreatingScene ? "Création..." : "Créer votre première scène"}
        </button>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-2">
      {scenes.map((scene, index) => {
        const isExpanded = expandedScenes.has(scene.id);
        const isCurrent = currentSceneId === scene.id;

        return (
          <div key={scene.id} className="space-y-2">
            <div
              className={`flex justify-between items-center p-3 rounded-lg transition-colors cursor-pointer ${
                isCurrent
                  ? "bg-primary-100 dark:bg-primary-900/20 text-primary-900 dark:text-primary-100"
                  : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
              }`}
              {...activate(() => onSelectScene(scene))}
            >
              <div className="flex flex-col items-center mr-2">
                <RowButton
                  onClick={() => onMoveScene(scene.id, "up")}
                  disabled={index === 0}
                  className="p-1 text-gray-400 hover:text-primary-600 disabled:opacity-30"
                  title="Monter"
                >
                  <ArrowUp className="h-4 w-4" />
                </RowButton>
                <RowButton
                  onClick={() => onMoveScene(scene.id, "down")}
                  disabled={index === scenes.length - 1}
                  className="p-1 text-gray-400 hover:text-primary-600 disabled:opacity-30"
                  title="Descendre"
                >
                  <ArrowDown className="h-4 w-4" />
                </RowButton>
              </div>

              <div className="flex-1 text-left px-2">
                <div className="font-medium">{scene.name}</div>
                <div className="text-sm opacity-75">
                  {scene.interactiveObjects.length} objets
                </div>
              </div>
              <div className="flex space-x-2">
                <RowButton
                  onClick={() => onEditScene(scene)}
                  className="text-blue-600 hover:text-blue-800"
                  title="Modifier la scène"
                >
                  <Pencil className="h-4 w-4" />
                </RowButton>
                <RowButton
                  onClick={() => onDeleteScene(scene.id)}
                  className="text-red-600 hover:text-red-800"
                  title="Supprimer la scène"
                >
                  <X className="h-4 w-4" />
                </RowButton>
                <RowButton
                  onClick={() => onToggleExpanded(scene.id)}
                  className="text-gray-400 hover:text-primary-600"
                  title={isExpanded ? "Masquer les objets" : "Afficher les objets"}
                >
                  {isExpanded ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </RowButton>
              </div>
            </div>

            {isExpanded &&
              (scene.interactiveObjects.length > 0 ? (
                <div className="ml-8 space-y-1 relative">
                  <div className="absolute left-0 top-0 bottom-0 w-px bg-gray-200 dark:bg-gray-700" />
                  <div className="pl-4">
                    {scene.interactiveObjects.map((obj) => (
                      <div
                        key={obj.id}
                        className={`flex items-center justify-between p-2 rounded-lg text-sm transition-colors cursor-pointer ${
                          selectedObjectId === obj.id && isCurrent
                            ? "bg-blue-100 dark:bg-blue-900/20 text-blue-900 dark:text-blue-100"
                            : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700"
                        }`}
                        {...activate(() => onSelectObject(obj.id, scene.id))}
                      >
                        <div className="flex items-center space-x-2 flex-1 min-w-0">
                          <div
                            className={`w-3 h-3 ${
                              obj.shape === "circle" ? "rounded-full" : "rounded-sm"
                            } bg-gray-400 flex-shrink-0`}
                          />
                          <div className="truncate">
                            <div className="font-medium">{obj.properties.name}</div>
                            <div className="text-xs opacity-75">
                              {obj.properties.actionType}
                            </div>
                          </div>
                        </div>
                        <RowButton
                          onClick={() => onDeleteObject(obj.id)}
                          className="p-1 text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                          title="Supprimer l'objet"
                        >
                          <X className="h-3 w-3" />
                        </RowButton>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="ml-8 p-2 text-sm text-gray-500 dark:text-gray-400 italic">
                  Aucun objet dans cette scène
                </div>
              ))}
          </div>
        );
      })}
    </div>
  );
};
