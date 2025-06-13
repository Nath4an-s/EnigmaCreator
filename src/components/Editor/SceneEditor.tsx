import React, { useState, useRef, useCallback } from 'react';
import { Plus, Square, Circle, MousePointer, Save, Eye, Trash2 } from 'lucide-react';
import { useGameStore } from '../../stores/gameStore';
import { InteractiveObject } from '../../types';

interface SceneEditorProps {
  sceneId: string;
}

export const SceneEditor: React.FC<SceneEditorProps> = ({ sceneId }) => {
  const { currentScene, currentGame, addInteractiveObject, updateInteractiveObject, deleteInteractiveObject, error, clearError } = useGameStore();
  const [selectedTool, setSelectedTool] = useState<'select' | 'rectangle' | 'circle'>('select');
  const [selectedObject, setSelectedObject] = useState<string | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [localError, setLocalError] = useState('');
  const canvasRef = useRef<HTMLDivElement>(null);

  const handleCanvasMouseDown = useCallback((e: React.MouseEvent) => {
    if (!currentScene || selectedTool === 'select') return;

    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setStartPos({ x, y });
    setIsDrawing(true);
  }, [currentScene, selectedTool]);

  const handleCanvasMouseUp = useCallback(async (e: React.MouseEvent) => {
    if (!isDrawing || !currentScene || selectedTool === 'select') return;

    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const endX = e.clientX - rect.left;
    const endY = e.clientY - rect.top;

    const width = Math.abs(endX - startPos.x);
    const height = Math.abs(endY - startPos.y);

    if (width > 10 && height > 10) {
      setLocalError('');
      clearError();
      
      const newObject: Omit<InteractiveObject, 'id' | 'sceneId'> = {
        type: 'clickable',
        x: Math.min(startPos.x, endX),
        y: Math.min(startPos.y, endY),
        width,
        height,
        shape: selectedTool as 'rectangle' | 'circle',
        properties: {
          name: `Object ${currentScene.interactiveObjects.length + 1}`,
          actionType: 'message',
          dialogText: 'Hello! This is an interactive object.',
        },
        conditions: {},
      };

      const success = await addInteractiveObject(sceneId, newObject);
      if (!success) {
        setLocalError('Failed to create object. Please try again.');
      }
    }

    setIsDrawing(false);
    setSelectedTool('select');
  }, [isDrawing, currentScene, selectedTool, startPos, sceneId, addInteractiveObject, clearError]);

  const handleObjectClick = (objectId: string) => {
    setSelectedObject(selectedObject === objectId ? null : objectId);
  };

  if (!currentScene) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 dark:text-gray-400">No scene selected</p>
        </div>
      </div>
    );
  }

  const displayError = error || localError;

  return (
    <div className="flex-1 flex flex-col">
      {/* Toolbar */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              {currentScene.name}
            </h2>
          </div>
          
          <div className="flex items-center space-x-2">
            {/* Tools */}
            <div className="flex items-center space-x-1 bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
              <button
                onClick={() => setSelectedTool('select')}
                className={`p-2 rounded transition-colors ${
                  selectedTool === 'select'
                    ? 'bg-primary-600 text-white'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
                title="Select"
              >
                <MousePointer className="h-4 w-4" />
              </button>
              <button
                onClick={() => setSelectedTool('rectangle')}
                className={`p-2 rounded transition-colors ${
                  selectedTool === 'rectangle'
                    ? 'bg-primary-600 text-white'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
                title="Rectangle"
              >
                <Square className="h-4 w-4" />
              </button>
              <button
                onClick={() => setSelectedTool('circle')}
                className={`p-2 rounded transition-colors ${
                  selectedTool === 'circle'
                    ? 'bg-primary-600 text-white'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
                title="Circle"
              >
                <Circle className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center space-x-2">
              <button className="px-3 py-1.5 text-sm bg-secondary-600 text-white rounded-lg hover:bg-secondary-700 transition-colors">
                <Save className="h-4 w-4 inline mr-1" />
                Save
              </button>
              <button className="px-3 py-1.5 text-sm bg-accent-600 text-white rounded-lg hover:bg-accent-700 transition-colors">
                <Eye className="h-4 w-4 inline mr-1" />
                Preview
              </button>
            </div>
          </div>
        </div>

        {displayError && (
          <div className="mt-3 text-red-600 dark:text-red-400 text-sm bg-red-50 dark:bg-red-900/20 p-2 rounded">
            {displayError}
          </div>
        )}
      </div>

      {/* Canvas */}
      <div className="flex-1 overflow-auto bg-gray-100 dark:bg-gray-900 p-4">
        <div
          ref={canvasRef}
          className="relative bg-white dark:bg-gray-800 rounded-lg shadow-lg mx-auto"
          style={{
            width: currentScene.width,
            height: currentScene.height,
            backgroundImage: currentScene.backgroundImage ? `url(${currentScene.backgroundImage})` : undefined,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            cursor: selectedTool === 'select' ? 'default' : 'crosshair',
          }}
          onMouseDown={handleCanvasMouseDown}
          onMouseUp={handleCanvasMouseUp}
        >
          {/* Interactive Objects */}
          {currentScene.interactiveObjects.map((obj) => (
            <div
              key={obj.id}
              className={`absolute border-2 transition-all ${
                selectedObject === obj.id
                  ? 'border-primary-500 bg-primary-100/50'
                  : 'border-primary-300 bg-primary-50/30 hover:border-primary-400'
              } ${
                obj.shape === 'circle' ? 'rounded-full' : 'rounded'
              }`}
              style={{
                left: obj.x,
                top: obj.y,
                width: obj.width,
                height: obj.height,
                cursor: 'pointer',
              }}
              onClick={() => handleObjectClick(obj.id)}
            >
              <div className="absolute -top-6 left-0 text-xs bg-primary-600 text-white px-2 py-1 rounded text-nowrap">
                {obj.properties.name}
              </div>
            </div>
          ))}

          {/* Empty state */}
          {currentScene.interactiveObjects.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <Plus className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                <p className="text-gray-400 dark:text-gray-500">
                  Select a tool and click to add interactive objects
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Properties Panel */}
      {selectedObject && (
        <div className="w-80 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 p-4">
          <ObjectPropertiesPanel
            objectId={selectedObject}
            onDelete={async () => {
              clearError();
              const success = await deleteInteractiveObject(selectedObject);
              if (success) {
                setSelectedObject(null);
              } else {
                setLocalError('Failed to delete object. Please try again.');
              }
            }}
          />
        </div>
      )}
    </div>
  );
};

interface ObjectPropertiesPanelProps {
  objectId: string;
  onDelete: () => Promise<void>;
}

const ObjectPropertiesPanel: React.FC<ObjectPropertiesPanelProps> = ({ objectId, onDelete }) => {
  const { currentScene, currentGame, updateInteractiveObject, clearError } = useGameStore();
  const [localError, setLocalError] = useState('');
  const obj = currentScene?.interactiveObjects.find(o => o.id === objectId);

  if (!obj) return null;

  const handlePropertyChange = async (property: string, value: any) => {
    setLocalError('');
    clearError();
    
    const success = await updateInteractiveObject(objectId, {
      properties: { ...obj.properties, [property]: value },
    });
    
    if (!success) {
      setLocalError('Failed to update property. Please try again.');
    }
  };

  const handlePositionChange = async (field: 'x' | 'y' | 'width' | 'height', value: number) => {
    setLocalError('');
    clearError();
    
    const success = await updateInteractiveObject(objectId, { [field]: value });
    
    if (!success) {
      setLocalError('Failed to update position. Please try again.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Object Properties
        </h3>
        <button
          onClick={onDelete}
          className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {localError && (
        <div className="text-red-600 dark:text-red-400 text-sm bg-red-50 dark:bg-red-900/20 p-2 rounded">
          {localError}
        </div>
      )}

      <div className="space-y-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Name
          </label>
          <input
            type="text"
            value={obj.properties.name || ''}
            onChange={(e) => handlePropertyChange('name', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Action Type
          </label>
          <select
            value={obj.properties.actionType || 'message'}
            onChange={(e) => handlePropertyChange('actionType', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          >
            <option value="message">Show Message</option>
            <option value="collect">Collect Item</option>
            <option value="scene_change">Change Scene</option>
            <option value="dialog">Show Dialog</option>
          </select>
        </div>

        {/* Message/Dialog Text */}
        {(obj.properties.actionType === 'message' || obj.properties.actionType === 'dialog') && (
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              {obj.properties.actionType === 'message' ? 'Message' : 'Dialog Text'}
            </label>
            <textarea
              value={obj.properties.dialogText || ''}
              onChange={(e) => handlePropertyChange('dialogText', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              rows={3}
              placeholder={obj.properties.actionType === 'message' ? 'Enter message text...' : 'Enter dialog text...'}
            />
          </div>
        )}

        {/* Collectible Item Settings */}
        {obj.properties.actionType === 'collect' && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Item ID (optional)
              </label>
              <input
                type="text"
                value={obj.properties.collectibleId || ''}
                onChange={(e) => handlePropertyChange('collectibleId', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Leave empty to use object name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Item Description
              </label>
              <textarea
                value={obj.properties.description || ''}
                onChange={(e) => handlePropertyChange('description', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                rows={2}
                placeholder="Describe the item..."
              />
            </div>
          </>
        )}

        {/* Scene Change Settings */}
        {obj.properties.actionType === 'scene_change' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Target Scene
            </label>
            <select
              value={obj.properties.targetSceneId || ''}
              onChange={(e) => handlePropertyChange('targetSceneId', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">Select a scene...</option>
              {currentGame?.scenes.map((scene) => (
                <option key={scene.id} value={scene.id}>
                  {scene.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              X Position
            </label>
            <input
              type="number"
              value={obj.x}
              onChange={(e) => handlePositionChange('x', Number(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Y Position
            </label>
            <input
              type="number"
              value={obj.y}
              onChange={(e) => handlePositionChange('y', Number(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Width
            </label>
            <input
              type="number"
              value={obj.width}
              onChange={(e) => handlePositionChange('width', Number(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Height
            </label>
            <input
              type="number"
              value={obj.height}
              onChange={(e) => handlePositionChange('height', Number(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>
    </div>
  );
};