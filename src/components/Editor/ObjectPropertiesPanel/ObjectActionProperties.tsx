import React from 'react';

interface ObjectActionPropertiesProps {
  actionType: string;
  properties: any;
  onPropertyChange: (property: string, value: any) => void;
  currentGame?: any;
}

export const ObjectActionProperties: React.FC<ObjectActionPropertiesProps> = ({
  actionType,
  properties,
  onPropertyChange,
  currentGame,
}) => {
  if (!properties || !actionType) return null;

  const renderMessageProperties = () => (
    <div>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
        Message Text
      </label>
      <textarea
        value={properties.dialogText || ''}
        onChange={(e) => onPropertyChange('dialogText', e.target.value)}
        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        rows={3}
        placeholder="Enter the message to display..."
      />
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
        This message will appear when the player clicks the object
      </p>
    </div>
  );

  const renderDialogProperties = () => (
    <div>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
        Dialog Text
      </label>
      <textarea
        value={properties.dialogText || ''}
        onChange={(e) => onPropertyChange('dialogText', e.target.value)}
        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        rows={3}
        placeholder="Enter the dialog text..."
      />
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
        Dialog text supports longer conversations and interactions
      </p>
    </div>
  );

  const renderPasswordProperties = () => (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Password *
        </label>
        <input
          type="text"
          value={properties.password || ''}
          onChange={(e) => onPropertyChange('password', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          placeholder="Enter the correct password"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Password Prompt
        </label>
        <input
          type="text"
          value={properties.passwordPrompt || ''}
          onChange={(e) => onPropertyChange('passwordPrompt', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          placeholder="Enter the password:"
        />
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          This text will be shown to the player when asking for the password
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Success Message
        </label>
        <input
          type="text"
          value={properties.successMessage || ''}
          onChange={(e) => onPropertyChange('successMessage', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          placeholder="Correct password!"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Failure Message
        </label>
        <input
          type="text"
          value={properties.failureMessage || ''}
          onChange={(e) => onPropertyChange('failureMessage', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          placeholder="Incorrect password."
        />
      </div>
    </div>
  );

  const renderCollectProperties = () => (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Item ID (optional)
        </label>
        <input
          type="text"
          value={properties.collectibleId || ''}
          onChange={(e) => onPropertyChange('collectibleId', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          placeholder="Leave blank to use the object name"
        />
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          Custom ID for the inventory item. If empty, the object name will be used
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Item Description
        </label>
        <textarea
          value={properties.description || ''}
          onChange={(e) => onPropertyChange('description', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          rows={2}
          placeholder="Describe the item..."
        />
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          This description will appear in the player's inventory
        </p>
      </div>

      <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
        <p className="text-sm text-blue-700 dark:text-blue-300">
          💡 <strong>Tip:</strong> Set a sprite in the "Sprite Settings" section to customize how this item appears in the inventory.
        </p>
      </div>
    </div>
  );

  const renderSceneChangeProperties = () => (
    <div>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
        Target Scene *
      </label>
      <select
        value={properties.targetSceneId || ''}
        onChange={(e) => onPropertyChange('targetSceneId', e.target.value)}
        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
      >
        <option value="">Select a scene...</option>
        {currentGame?.scenes?.map((scene: any) => (
          <option key={scene.id} value={scene.id}>
            {scene.name}
          </option>
        ))}
      </select>
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
        Choose which scene the player will move to when they interact with this object
      </p>
    </div>
  );

  const renderUseItemProperties = () => (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Required Item (ID) *
        </label>
        <input
          type="text"
          value={properties.requiredItem || ''}
          onChange={(e) => onPropertyChange('requiredItem', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          placeholder="ID of the required item"
        />
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          The player must have this item in their inventory to use this object
        </p>
      </div>

      <div className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
        <input
          type="checkbox"
          id="consumeItem"
          checked={properties.consumeItem || false}
          onChange={(e) => onPropertyChange('consumeItem', e.target.checked)}
          className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
        />
        <label htmlFor="consumeItem" className="text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
          Consume the used item
        </label>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Use Item Message
        </label>
        <input
          type="text"
          value={properties.useItemMessage || ''}
          onChange={(e) => onPropertyChange('useItemMessage', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          placeholder="Item used successfully!"
        />
      </div>
    </div>
  );

  const renderSequenceProperties = () => (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Sequence ID *
        </label>
        <input
          type="text"
          value={properties.sequenceId || ''}
          onChange={(e) => onPropertyChange('sequenceId', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          placeholder="sequence1"
        />
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          Objects with the same sequence ID will form a sequence puzzle
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Position in Sequence *
        </label>
        <input
          type="number"
          min="1"
          value={properties.sequencePosition || 1}
          onChange={(e) => onPropertyChange('sequencePosition', parseInt(e.target.value))}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        />
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          The order in which this object should be clicked (1 = first, 2 = second, etc.)
        </p>
      </div>

      <div className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
        <input
          type="checkbox"
          id="sequenceResetOnError"
          checked={properties.sequenceResetOnError || false}
          onChange={(e) => onPropertyChange('sequenceResetOnError', e.target.checked)}
          className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
        />
        <div>
          <label htmlFor="sequenceResetOnError" className="text-sm font-medium text-gray-700 dark:text-gray-300 cursor-pointer">
            Reset sequence on error
          </label>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            If checked, clicking objects in wrong order will reset the entire sequence
          </p>
        </div>
      </div>
    </div>
  );

  if (!actionType || actionType === 'switch') {
    return null;
  }

  return (
    <div className="space-y-4">
      <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-gray-600 pb-2 flex items-center">
        <span className="mr-2">⚙️</span>
        Action Properties - {actionType.replace('_', ' ')}
      </h4>

      {actionType === 'message' && renderMessageProperties()}
      {actionType === 'dialog' && renderDialogProperties()}
      {actionType === 'password' && renderPasswordProperties()}
      {actionType === 'collect' && renderCollectProperties()}
      {actionType === 'scene_change' && renderSceneChangeProperties()}
      {actionType === 'use_item' && renderUseItemProperties()}
      {actionType === 'sequence' && renderSequenceProperties()}
    </div>
  );
};
