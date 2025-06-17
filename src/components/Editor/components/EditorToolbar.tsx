import React from "react";
import {
  MousePointer,
  Square,
  Circle,
  Move,
  Save,
  Eye,
} from "lucide-react";

interface EditorToolbarProps {
  selectedTool: "select" | "rectangle" | "circle" | "drag";
  onToolSelect: (tool: "select" | "rectangle" | "circle" | "drag") => void;
  onSave: () => void;
  onPreview: () => void;
  isCreatingObject: boolean;
  sceneName: string;
}

export const EditorToolbar: React.FC<EditorToolbarProps> = ({
  selectedTool,
  onToolSelect,
  onSave,
  onPreview,
  isCreatingObject,
  sceneName,
}) => {
  return (
    <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            {sceneName}
          </h2>
          {isCreatingObject && (
            <span className="text-sm text-primary-600 dark:text-primary-400">
              Creating object...
            </span>
          )}
        </div>

        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-1 bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
            <button
              onClick={() => onToolSelect("select")}
              disabled={isCreatingObject}
              className={`p-2 rounded transition-colors disabled:opacity-50 ${
                selectedTool === "select"
                  ? "bg-primary-600 text-white"
                  : "text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
              }`}
              title="Select"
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
              title="Drag and Drop"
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
              title="Rectangle"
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
              title="Circle"
            >
              <Circle className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={onSave}
              disabled={isCreatingObject}
              className="px-3 py-1.5 text-sm bg-secondary-600 text-white rounded-lg hover:bg-secondary-700 transition-colors disabled:opacity-50"
            >
              <Save className="h-4 w-4 inline mr-1" />
              Save
            </button>
            <button
              onClick={onPreview}
              disabled={isCreatingObject}
              className="px-3 py-1.5 text-sm bg-accent-600 text-white rounded-lg hover:bg-accent-700 transition-colors disabled:opacity-50"
            >
              <Eye className="h-4 w-4 inline mr-1" />
              Preview
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
