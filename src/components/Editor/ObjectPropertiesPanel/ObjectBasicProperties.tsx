import React from 'react';

interface ObjectBasicPropertiesProps {
  properties: any;
  onPropertyChange: (property: string, value: any) => void;
}

export const ObjectBasicProperties: React.FC<ObjectBasicPropertiesProps> = ({
  properties,
  onPropertyChange,
}) => {
  if (!properties) return null;

  return (
    <div className="space-y-4">
      <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-gray-600 pb-2">
        Basic Properties
      </h4>

      {/* Object Name */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Object Name *
        </label>
        <input
          type="text"
          value={properties.name || ''}
          onChange={(e) => onPropertyChange('name', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          placeholder="Enter object name..."
        />
      </div>

      {/* Action Type */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Action Type *
        </label>
        <select
          value={properties.actionType || 'message'}
          onChange={(e) => onPropertyChange('actionType', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        >
          <option value="message">📝 Show Message</option>
          <option value="collect">📦 Collect Item</option>
          <option value="scene_change">🚪 Change Scene</option>
          <option value="dialog">💬 Show Dialog</option>
          <option value="password">🔒 Password Test</option>
          <option value="use_item">🔧 Use Item</option>
          <option value="sequence">🔢 Sequence</option>
          <option value="switch">🔌 Switch</option>
        </select>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          Choose what happens when the player interacts with this object
        </p>
      </div>

      {/* Delete when complete checkbox */}
      <div className="flex items-start space-x-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
        <input
          type="checkbox"
          id="deleteWhenComplete"
          checked={properties.deleteWhenComplete || false}
          onChange={(e) => onPropertyChange('deleteWhenComplete', e.target.checked)}
          className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded mt-0.5"
        />
        <div className="flex-1">
          <label
            htmlFor="deleteWhenComplete"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 cursor-pointer"
          >
            Delete object when action is completed
          </label>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            The object will disappear after the player successfully interacts with it
            {properties.actionType === 'password' && (
              <span className="block text-primary-600 dark:text-primary-400 font-medium">
                💡 Recommended for password actions
              </span>
            )}
          </p>
        </div>
      </div>
    </div>
  );
};
