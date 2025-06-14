import React, { useState, useRef, useCallback } from 'react';
import { Plus, Square, Circle, MousePointer, Save, Eye, Trash2, Settings, Copy, Check } from 'lucide-react';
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
  const [isCreatingObject, setIsCreatingObject] = useState(false);
  const [showObjectIds, setShowObjectIds] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);

  const handleCanvasMouseDown = useCallback((e: React.MouseEvent) => {
    if (!currentScene || selectedTool === 'select' || isCreatingObject) return;

    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setStartPos({ x, y });
    setIsDrawing(true);
  }, [currentScene, selectedTool, isCreatingObject]);

  const handleCanvasMouseUp = useCallback(async (e: React.MouseEvent) => {
    if (!isDrawing || !currentScene || selectedTool === 'select' || isCreatingObject) return;

    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const endX = e.clientX - rect.left;
    const endY = e.clientY - rect.top;

    const width = Math.abs(endX - startPos.x);
    const height = Math.abs(endY - startPos.y);

    if (width > 10 && height > 10) {
      setLocalError('');
      clearError();
      setIsCreatingObject(true);
      
      const newObject: Omit<InteractiveObject, 'id' | 'sceneId'> = {
        type: 'clickable',
        x: Math.round(Math.min(startPos.x, endX)),
        y: Math.round(Math.min(startPos.y, endY)),
        width: Math.round(width),
        height: Math.round(height),
        shape: selectedTool as 'rectangle' | 'circle',
        properties: {
          name: `Objet ${currentScene.interactiveObjects.length + 1}`,
          actionType: 'message',
          dialogText: 'Bonjour! Ceci est un objet interactif.',
        },
        conditions: {},
      };

      try {
        const success = await addInteractiveObject(sceneId, newObject);
        if (!success) {
          setLocalError('Échec de la création de l\'objet. Veuillez réessayer.');
        }
      } catch (err) {
        setLocalError('Erreur réseau. Veuillez vérifier votre connexion.');
      } finally {
        setIsCreatingObject(false);
      }
    }

    setIsDrawing(false);
    setSelectedTool('select');
  }, [isDrawing, currentScene, selectedTool, startPos, sceneId, addInteractiveObject, clearError, isCreatingObject]);

  const handleObjectClick = (objectId: string) => {
    if (selectedTool === 'select') {
      setSelectedObject(selectedObject === objectId ? null : objectId);
    }
  };

  if (!currentScene) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 dark:text-gray-400">Aucune scène sélectionnée</p>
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
            {isCreatingObject && (
              <span className="text-sm text-primary-600 dark:text-primary-400">
                Création d'objet...
              </span>
            )}
          </div>
          
          <div className="flex items-center space-x-2">
            {/* Tools */}
            <div className="flex items-center space-x-1 bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
              <button
                onClick={() => setSelectedTool('select')}
                disabled={isCreatingObject}
                className={`p-2 rounded transition-colors disabled:opacity-50 ${
                  selectedTool === 'select'
                    ? 'bg-primary-600 text-white'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
                title="Sélectionner"
              >
                <MousePointer className="h-4 w-4" />
              </button>
              <button
                onClick={() => setSelectedTool('rectangle')}
                disabled={isCreatingObject}
                className={`p-2 rounded transition-colors disabled:opacity-50 ${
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
                disabled={isCreatingObject}
                className={`p-2 rounded transition-colors disabled:opacity-50 ${
                  selectedTool === 'circle'
                    ? 'bg-primary-600 text-white'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
                title="Cercle"
              >
                <Circle className="h-4 w-4" />
              </button>
            </div>

            {/* Show IDs Toggle */}
            <button
              onClick={() => setShowObjectIds(!showObjectIds)}
              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                showObjectIds
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-500'
              }`}
              title="Afficher/Masquer les IDs des objets"
            >
              IDs
            </button>

            <div className="flex items-center space-x-2">
              <button 
                disabled={isCreatingObject}
                className="px-3 py-1.5 text-sm bg-secondary-600 text-white rounded-lg hover:bg-secondary-700 transition-colors disabled:opacity-50"
              >
                <Save className="h-4 w-4 inline mr-1" />
                Sauvegarder
              </button>
              <button 
                disabled={isCreatingObject}
                className="px-3 py-1.5 text-sm bg-accent-600 text-white rounded-lg hover:bg-accent-700 transition-colors disabled:opacity-50"
              >
                <Eye className="h-4 w-4 inline mr-1" />
                Aperçu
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
            cursor: selectedTool === 'select' ? 'default' : isCreatingObject ? 'wait' : 'crosshair',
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
              } ${selectedTool === 'select' ? 'cursor-pointer' : 'pointer-events-none'}`}
              style={{
                left: obj.x,
                top: obj.y,
                width: obj.width,
                height: obj.height,
              }}
              onClick={() => handleObjectClick(obj.id)}
            >
              <div className="absolute -top-6 left-0 text-xs bg-primary-600 text-white px-2 py-1 rounded text-nowrap">
                {obj.properties.name}
              </div>
              {/* Action type indicator */}
              <div className="absolute -bottom-6 left-0 text-xs bg-gray-600 text-white px-2 py-1 rounded text-nowrap">
                {obj.properties.actionType}
              </div>
              {/* Object ID display */}
              {showObjectIds && (
                <div className="absolute -right-2 -top-2 text-xs bg-purple-600 text-white px-2 py-1 rounded text-nowrap font-mono">
                  {obj.id.slice(-8)}
                </div>
              )}
            </div>
          ))}

          {/* Empty state */}
          {currentScene.interactiveObjects.length === 0 && !isCreatingObject && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <Plus className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                <p className="text-gray-400 dark:text-gray-500">
                  Sélectionnez un outil et cliquez pour ajouter des objets interactifs
                </p>
              </div>
            </div>
          )}

          {/* Creating indicator */}
          {isCreatingObject && (
            <div className="absolute inset-0 bg-black/10 flex items-center justify-center">
              <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-lg">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-500 mx-auto mb-2"></div>
                <p className="text-sm text-gray-600 dark:text-gray-300">Création d'objet...</p>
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
                setLocalError('Échec de la suppression de l\'objet. Veuillez réessayer.');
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
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const obj = currentScene?.interactiveObjects.find(o => o.id === objectId);

  if (!obj) return null;

  const handlePropertyChange = async (property: string, value: any) => {
    setLocalError('');
    clearError();
    
    const success = await updateInteractiveObject(objectId, {
      properties: { ...obj.properties, [property]: value },
    });
    
    if (!success) {
      setLocalError('Échec de la mise à jour de la propriété. Veuillez réessayer.');
    }
  };

  const handlePositionChange = async (field: 'x' | 'y' | 'width' | 'height', value: number) => {
    setLocalError('');
    clearError();
    
    const success = await updateInteractiveObject(objectId, { [field]: Math.round(value) });
    
    if (!success) {
      setLocalError('Échec de la mise à jour de la position. Veuillez réessayer.');
    }
  };

  const handleConditionsChange = async (conditions: any) => {
    setLocalError('');
    clearError();
    
    const success = await updateInteractiveObject(objectId, { conditions });
    
    if (!success) {
      setLocalError('Échec de la mise à jour des conditions. Veuillez réessayer.');
    }
  };

  const copyToClipboard = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(type);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error('Failed to copy to clipboard:', err);
    }
  };

  return (
    <div className="space-y-4 max-h-full overflow-y-auto">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Propriétés de l'objet
        </h3>
        <button
          onClick={onDelete}
          className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {/* Object ID Section */}
      <div className="bg-purple-50 dark:bg-purple-900/20 p-3 rounded-lg">
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-medium text-purple-700 dark:text-purple-300">
            ID de l'objet
          </label>
          <button
            onClick={() => copyToClipboard(obj.id, 'full')}
            className="flex items-center space-x-1 px-2 py-1 text-xs bg-purple-600 text-white rounded hover:bg-purple-700 transition-colors"
          >
            {copiedId === 'full' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            <span>{copiedId === 'full' ? 'Copié!' : 'Copier'}</span>
          </button>
        </div>
        <div className="font-mono text-sm text-purple-800 dark:text-purple-200 bg-white dark:bg-gray-800 p-2 rounded border break-all">
          {obj.id}
        </div>
        <p className="text-xs text-purple-600 dark:text-purple-400 mt-1">
          Utilisez cet ID pour référencer cet objet dans les conditions ou actions
        </p>
      </div>

      {/* Available Objects List */}
      {currentScene?.interactiveObjects.length > 1 && (
        <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
          <h4 className="text-sm font-medium text-blue-700 dark:text-blue-300 mb-2">
            Objets disponibles dans cette scène
          </h4>
          <div className="space-y-1 max-h-32 overflow-y-auto">
            {currentScene?.interactiveObjects
              .filter(o => o.id !== obj.id)
              .map((otherObj) => (
                <div key={otherObj.id} className="flex items-center justify-between text-xs bg-white dark:bg-gray-800 p-2 rounded">
                  <span className="text-gray-700 dark:text-gray-300 truncate">
                    {otherObj.properties.name}
                  </span>
                  <button
                    onClick={() => copyToClipboard(otherObj.id, otherObj.id)}
                    className="flex items-center space-x-1 px-1 py-0.5 text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-800/30 rounded transition-colors"
                  >
                    {copiedId === otherObj.id ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  </button>
                </div>
              ))}
          </div>
        </div>
      )}

      {localError && (
        <div className="text-red-600 dark:text-red-400 text-sm bg-red-50 dark:bg-red-900/20 p-2 rounded">
          {localError}
        </div>
      )}

      <div className="space-y-3">
        {/* Basic Properties */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Nom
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
            Type d'action
          </label>
          <select
            value={obj.properties.actionType || 'message'}
            onChange={(e) => handlePropertyChange('actionType', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          >
            <option value="message">Afficher un message</option>
            <option value="collect">Collecter un objet</option>
            <option value="scene_change">Changer de scène</option>
            <option value="dialog">Afficher un dialogue</option>
            <option value="password">Vérifier un mot de passe</option>
            <option value="use_item">Utiliser un objet</option>
            <option value="sequence">Séquence d'objets</option>
            <option value="switch">Interrupteur</option>
          </select>
        </div>

        {/* Action-specific properties */}
        {(obj.properties.actionType === 'message' || obj.properties.actionType === 'dialog') && (
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              {obj.properties.actionType === 'message' ? 'Message' : 'Texte du dialogue'}
            </label>
            <textarea
              value={obj.properties.dialogText || ''}
              onChange={(e) => handlePropertyChange('dialogText', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              rows={3}
              placeholder="Entrez le texte..."
            />
          </div>
        )}

        {obj.properties.actionType === 'password' && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Mot de passe
              </label>
              <input
                type="text"
                value={obj.properties.password || ''}
                onChange={(e) => handlePropertyChange('password', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Mot de passe requis"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Invite de saisie
              </label>
              <input
                type="text"
                value={obj.properties.passwordPrompt || ''}
                onChange={(e) => handlePropertyChange('passwordPrompt', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Entrez le mot de passe:"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Message de succès
              </label>
              <input
                type="text"
                value={obj.properties.successMessage || ''}
                onChange={(e) => handlePropertyChange('successMessage', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Mot de passe correct!"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Message d'échec
              </label>
              <input
                type="text"
                value={obj.properties.failureMessage || ''}
                onChange={(e) => handlePropertyChange('failureMessage', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Mot de passe incorrect."
              />
            </div>
          </>
        )}

        {obj.properties.actionType === 'use_item' && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Objet requis (ID)
              </label>
              <input
                type="text"
                value={obj.properties.requiredItem || ''}
                onChange={(e) => handlePropertyChange('requiredItem', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="ID de l'objet requis"
              />
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                checked={obj.properties.consumeItem || false}
                onChange={(e) => handlePropertyChange('consumeItem', e.target.checked)}
                className="mr-2"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">Consommer l'objet après utilisation</span>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Message d'utilisation
              </label>
              <input
                type="text"
                value={obj.properties.useItemMessage || ''}
                onChange={(e) => handlePropertyChange('useItemMessage', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Objet utilisé avec succès!"
              />
            </div>
          </>
        )}

        {obj.properties.actionType === 'sequence' && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                ID de séquence
              </label>
              <input
                type="text"
                value={obj.properties.sequenceId || ''}
                onChange={(e) => handlePropertyChange('sequenceId', e.target.value)}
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
                value={obj.properties.sequencePosition || 1}
                onChange={(e) => handlePropertyChange('sequencePosition', parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                checked={obj.properties.sequenceResetOnError || false}
                onChange={(e) => handlePropertyChange('sequenceResetOnError', e.target.checked)}
                className="mr-2"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">Réinitialiser en cas d'erreur</span>
            </div>
          </>
        )}

        {obj.properties.actionType === 'switch' && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                ID de l'interrupteur
              </label>
              <input
                type="text"
                value={obj.properties.switchId || ''}
                onChange={(e) => handlePropertyChange('switchId', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="switch1"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Objets affectés (JSON)
              </label>
              <textarea
                value={JSON.stringify(obj.properties.affectedObjects || [], null, 2)}
                onChange={(e) => {
                  try {
                    const parsed = JSON.parse(e.target.value);
                    handlePropertyChange('affectedObjects', parsed);
                  } catch (err) {
                    // Invalid JSON, don't update
                  }
                }}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent font-mono text-sm"
                rows={4}
                placeholder='[{"sceneId": "scene1", "objectId": "obj1", "action": "show"}]'
              />
            </div>
          </>
        )}

        {obj.properties.actionType === 'collect' && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                ID de l'objet (optionnel)
              </label>
              <input
                type="text"
                value={obj.properties.collectibleId || ''}
                onChange={(e) => handlePropertyChange('collectibleId', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Laisser vide pour utiliser le nom de l'objet"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Description de l'objet
              </label>
              <textarea
                value={obj.properties.description || ''}
                onChange={(e) => handlePropertyChange('description', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                rows={2}
                placeholder="Décrivez l'objet..."
              />
            </div>
          </>
        )}

        {obj.properties.actionType === 'scene_change' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Scène cible
            </label>
            <select
              value={obj.properties.targetSceneId || ''}
              onChange={(e) => handlePropertyChange('targetSceneId', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">Sélectionnez une scène...</option>
              {currentGame?.scenes.map((scene) => (
                <option key={scene.id} value={scene.id}>
                  {scene.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Conditional Settings - Available for ALL action types */}
        <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
          <div className="bg-orange-50 dark:bg-orange-900/20 p-3 rounded-lg">
            <h4 className="text-sm font-medium text-orange-700 dark:text-orange-300 mb-3">
              🔒 Paramètres conditionnels
            </h4>
            <p className="text-xs text-orange-600 dark:text-orange-400 mb-3">
              Définissez des conditions pour que cette action soit disponible
            </p>
            
            <div className="space-y-3">
              {/* Visibility and Availability */}
              <div className="flex items-center space-x-4">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={obj.properties.isHidden || false}
                    onChange={(e) => handlePropertyChange('isHidden', e.target.checked)}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">Caché par défaut</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={obj.properties.isDisabled || false}
                    onChange={(e) => handlePropertyChange('isDisabled', e.target.checked)}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">Désactivé par défaut</span>
                </label>
              </div>

              {/* Required Items */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Objets requis dans l'inventaire (IDs séparés par des virgules)
                </label>
                <input
                  type="text"
                  value={obj.properties.enableConditions?.requiredItems?.join(', ') || ''}
                  onChange={(e) => handlePropertyChange('enableConditions', {
                    ...obj.properties.enableConditions,
                    requiredItems: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                  })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="item1, item2, item3"
                />
              </div>

              {/* Required Clicks */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Objets qui doivent avoir été cliqués (IDs séparés par des virgules)
                </label>
                <input
                  type="text"
                  value={obj.properties.enableConditions?.requiredClicks?.join(', ') || ''}
                  onChange={(e) => handlePropertyChange('enableConditions', {
                    ...obj.properties.enableConditions,
                    requiredClicks: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                  })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="obj1, obj2, obj3"
                />
              </div>

              {/* Required Switches */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Interrupteurs qui doivent être activés (IDs séparés par des virgules)
                </label>
                <input
                  type="text"
                  value={obj.properties.enableConditions?.requiredSwitches?.join(', ') || ''}
                  onChange={(e) => handlePropertyChange('enableConditions', {
                    ...obj.properties.enableConditions,
                    requiredSwitches: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                  })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="switch1, switch2, switch3"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Advanced Settings */}
        <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
          >
            <Settings className="h-4 w-4" />
            <span>Paramètres avancés</span>
          </button>
          
          {showAdvanced && (
            <div className="mt-3 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Position X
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
                    Position Y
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
                    Largeur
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
                    Hauteur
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
          )}
        </div>
      </div>
    </div>
  );
};