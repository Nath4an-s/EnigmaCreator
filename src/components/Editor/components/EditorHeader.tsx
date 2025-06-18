import React from "react";
import {
  ArrowLeft,
  Eye,
  Play,
  Save,
  MousePointer,
  Square,
  Circle,
  Move,
  Menu,
  ChevronRight,
} from "lucide-react";

interface EditorHeaderProps {
  gameName: string;
  sceneName: string;
  isPublished: boolean;
  selectedTool: "select" | "rectangle" | "circle" | "drag";
  isSceneListCollapsed: boolean;
  isCreatingObject: boolean;
  onBack: () => void;
  onToggleSceneList: () => void;
  onToolSelect: (tool: "select" | "rectangle" | "circle" | "drag") => void;
  onPreviewScene: () => void;
  onTestGame: () => void;
  onPublish: () => void;
}

export const EditorHeader: React.FC<EditorHeaderProps> = ({
  gameName,
  sceneName,
  isPublished,
  selectedTool,
  isSceneListCollapsed,
  isCreatingObject,
  onBack,
  onToggleSceneList,
  onToolSelect,
  onPreviewScene,
  onTestGame,
  onPublish,
}) => {
  return (
    <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3 flex-shrink-0">
      <div className="flex items-center justify-between">
        {/* Left Section: Navigation and Breadcrumb */}
        <div className="flex items-center space-x-3">
          {/* Back Button */}
          <button
            onClick={onBack}
            className="p-2 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            title="Retour au tableau de bord"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          {/* Scene List Collapse Button */}
          <button
            onClick={onToggleSceneList}
            className={`p-2 rounded-lg transition-colors ${
              isSceneListCollapsed
                ? "text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700"
                : "text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/20"
            }`}
            title={isSceneListCollapsed ? "Afficher la liste des scènes" : "Masquer la liste des scènes"}
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Breadcrumb */}
          <div className="flex items-center space-x-2 text-lg">
            <span className="font-semibold text-gray-900 dark:text-white truncate max-w-48">
              {gameName}
            </span>
            <ChevronRight className="h-4 w-4 text-gray-400" />
            <span className="text-gray-600 dark:text-gray-300 truncate max-w-40">
              {sceneName || "Aucune scène sélectionnée"}
            </span>
            {isPublished && (
              <span className="ml-2 px-2 py-1 text-xs bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-300 rounded-full">
                Publié
              </span>
            )}
          </div>
        </div>

        {/* Center Section: Mode Selection */}
        <div className="flex items-center space-x-1 bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
          <button
            onClick={() => onToolSelect("select")}
            disabled={isCreatingObject}
            className={`p-2 rounded transition-colors disabled:opacity-50 ${
              selectedTool === "select"
                ? "bg-primary-600 text-white"
                : "text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
            }`}
            title="Mode Sélection et redimensionnement"
          >
            <MousePointer className="h-4 w-4" />
          </button>
          <button
            onClick={() => onToolSelect("drag")}
            disabled={isCreatingObject}
            className={`p-2 rounded transition-colors disabled:opacity-50 ${
              selectedTool === "drag"
                ? "bg-primary-600 text-white"
                : "text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
            }`}
            title="Mode Glisser-déposer"
          >
            <Move className="h-4 w-4" />
          </button>
          <button
            onClick={() => onToolSelect("rectangle")}
            disabled={isCreatingObject}
            className={`p-2 rounded transition-colors disabled:opacity-50 ${
              selectedTool === "rectangle"
                ? "bg-primary-600 text-white"
                : "text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
            }`}
            title="Créer un rectangle"
          >
            <Square className="h-4 w-4" />
          </button>
          <button
            onClick={() => onToolSelect("circle")}
            disabled={isCreatingObject}
            className={`p-2 rounded transition-colors disabled:opacity-50 ${
              selectedTool === "circle"
                ? "bg-primary-600 text-white"
                : "text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
            }`}
            title="Créer un cercle"
          >
            <Circle className="h-4 w-4" />
          </button>
        </div>

        {/* Right Section: Action Buttons */}
        <div className="flex items-center space-x-2">
          <button
            onClick={onPreviewScene}
            disabled={isCreatingObject}
            className="flex items-center space-x-1 px-3 py-2 text-sm text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors disabled:opacity-50"
          >
            <Eye className="h-4 w-4" />
            <span>Aperçu de la scène</span>
          </button>

          <button
            onClick={onTestGame}
            disabled={isCreatingObject}
            className="flex items-center space-x-1 px-3 py-2 text-sm text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-lg transition-colors disabled:opacity-50"
          >
            <Play className="h-4 w-4" />
            <span>Tester le jeu</span>
          </button>

          <button
            onClick={onPublish}
            disabled={isCreatingObject}
            className="flex items-center space-x-1 px-4 py-2 bg-accent-600 text-white rounded-lg hover:bg-accent-700 transition-colors disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>{isPublished ? "Mettre à jour" : "Publier"}</span>
          </button>
        </div>
      </div>

      {/* Status Indicator */}
      {isCreatingObject && (
        <div className="mt-2 flex items-center space-x-2 text-sm text-primary-600 dark:text-primary-400">
          <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-primary-500"></div>
          <span>Création d'objet...</span>
        </div>
      )}
    </div>
  );
};
