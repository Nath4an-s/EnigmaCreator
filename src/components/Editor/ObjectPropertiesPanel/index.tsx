import React, { useState, useEffect, useMemo } from 'react';
import { X, Trash2, AlertTriangle } from 'lucide-react';
import { useGameStore } from '../../../stores/gameStore';
import { ObjectBasicProperties } from './ObjectBasicProperties';
import { ObjectActionProperties } from './ObjectActionProperties';
import { ObjectConditionalProperties } from './ObjectConditionalProperties';
import { ObjectSoundProperties } from './ObjectSoundProperties';
import { ObjectSpriteProperties } from './ObjectSpriteProperties';
import { ObjectAdvancedProperties } from './ObjectAdvancedProperties';
import { ObjectIdSection } from './ObjectIdSection';
import { debounceAsync } from '../../../utils/performance';

interface ObjectPropertiesPanelProps {
  objectId: string;
  onClose: () => void;
  onDelete: () => Promise<void>;
}

export const ObjectPropertiesPanel: React.FC<ObjectPropertiesPanelProps> = ({
  objectId,
  onClose,
  onDelete,
}) => {
  const { currentScene, updateInteractiveObject, clearError } = useGameStore();
  const [localError, setLocalError] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [localProperties, setLocalProperties] = useState<any>(null);

  const obj = useMemo(() =>
    currentScene?.interactiveObjects.find(o => o.id === objectId),
    [currentScene?.interactiveObjects, objectId]
  );

  // Debounced update function
  const debouncedUpdate = useMemo(
    () => debounceAsync(async (objectId: string, updates: any) => {
      const success = await updateInteractiveObject(objectId, updates);
      if (!success) {
        throw new Error('Failed to update object properties');
      }
      return success;
    }, 500),
    [updateInteractiveObject]
  );

  useEffect(() => {
    if (obj) {
      setLocalProperties(obj.properties);
    }
  }, [obj]);

  // Cleanup debounced function on unmount
  useEffect(() => {
    return () => {
      debouncedUpdate.cancel();
    };
  }, [debouncedUpdate]);

  if (!obj) {
    return (
      <div className="p-4 text-center">
        <p className="text-gray-500 dark:text-gray-400">Object not found</p>
        <button
          onClick={onClose}
          className="mt-2 px-4 py-2 text-sm bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
        >
          Close
        </button>
      </div>
    );
  }

  const handlePropertyChange = async (property: string, value: any, immediate = false) => {
    const updatedProperties = {
      ...localProperties,
      [property]: value,
    };

    setLocalProperties(updatedProperties);

    if (immediate) {
      // For critical properties, update immediately
      setLocalError('');
      clearError();

      try {
        await updateInteractiveObject(objectId, {
          properties: updatedProperties,
        });
      } catch (error) {
        setLocalError('Failed to update property. Please try again.');
        console.error('Error updating property:', error);
      }
    } else {
      // For non-critical properties, use debounced update
      try {
        setLocalError('');
        clearError();

        await debouncedUpdate.execute(objectId, {
          properties: updatedProperties,
        });
      } catch (error) {
        setLocalError('Failed to update property. Please try again.');
        console.error('Error updating property:', error);
      }
    }
  };

  const handleNestedPropertyChange = async (
    parentProperty: string,
    property: string,
    value: any,
    immediate = false
  ) => {
    const updatedProperties = {
      ...localProperties,
      [parentProperty]: {
        ...localProperties?.[parentProperty],
        [property]: value,
      },
    };

    setLocalProperties(updatedProperties);

    if (immediate) {
      setLocalError('');
      clearError();

      try {
        await updateInteractiveObject(objectId, {
          properties: updatedProperties,
        });
      } catch (error) {
        setLocalError('Failed to update property. Please try again.');
        console.error('Error updating property:', error);
      }
    } else {
      try {
        setLocalError('');
        clearError();

        await debouncedUpdate.execute(objectId, {
          properties: updatedProperties,
        });
      } catch (error) {
        setLocalError('Failed to update property. Please try again.');
        console.error('Error updating property:', error);
      }
    }
  };

  const handleDeleteClick = () => {
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = async () => {
    try {
      await onDelete();
      setShowDeleteConfirm(false);
    } catch (error) {
      setLocalError('Failed to delete object. Please try again.');
      console.error('Error deleting object:', error);
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Object Properties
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

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Error Display */}
        {localError && (
          <div className="text-red-600 dark:text-red-400 text-sm bg-red-50 dark:bg-red-900/20 p-3 rounded-lg">
            {localError}
          </div>
        )}

        {/* Object ID Section */}
        <ObjectIdSection
          objectId={objectId}
          currentScene={currentScene}
        />

        {/* Basic Properties */}
        <ObjectBasicProperties
          properties={localProperties}
          onPropertyChange={handlePropertyChange}
        />

        {/* Action-Specific Properties */}
        <ObjectActionProperties
          actionType={localProperties?.actionType}
          properties={localProperties}
          onPropertyChange={handlePropertyChange}
          currentGame={currentScene?.gameId ? { scenes: [] } : undefined}
        />

        {/* Conditional Properties */}
        <ObjectConditionalProperties
          properties={localProperties}
          onPropertyChange={handleNestedPropertyChange}
        />

        {/* Sound Properties */}
        <ObjectSoundProperties
          actionType={localProperties?.actionType}
          properties={localProperties}
          onPropertyChange={(property, value) => handlePropertyChange(property, value, true)}
        />

        {/* Sprite Properties */}
        <ObjectSpriteProperties
          properties={localProperties}
          onPropertyChange={handlePropertyChange}
        />

        {/* Advanced Properties */}
        <ObjectAdvancedProperties
          object={obj}
          objectId={objectId}
        />
      </div>

      {/* Delete Confirmation Dialog */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-sm w-full mx-4">
            <div className="p-6">
              <div className="flex items-center space-x-3 mb-4">
                <div className="p-2 bg-red-100 dark:bg-red-900/20 rounded-lg">
                  <AlertTriangle className="h-6 w-6 text-red-600 dark:text-red-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Delete Object
                </h3>
              </div>

              <p className="text-gray-600 dark:text-gray-300 mb-6">
                Are you sure you want to delete "{obj.properties.name}"? This action cannot be undone.
              </p>

              <div className="flex items-center space-x-3">
                <button
                  onClick={handleConfirmDelete}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  Delete Object
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
