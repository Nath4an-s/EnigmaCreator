import React from 'react';

interface ObjectConditionalPropertiesProps {
  properties: any;
  onPropertyChange: (parentProperty: string, property: string, value: any) => void;
}

export const ObjectConditionalProperties: React.FC<ObjectConditionalPropertiesProps> = ({
  properties,
  onPropertyChange,
}) => {
  if (!properties) return null;

  const enableConditions = properties.enableConditions || {};

  const handleArrayPropertyChange = (property: string, value: string) => {
    const arrayValue = value
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

    onPropertyChange('enableConditions', property, arrayValue);
  };

  return (
    <div className="space-y-4">
      <div className="bg-orange-50 dark:bg-orange-900/20 p-4 rounded-lg border border-orange-200 dark:border-orange-700">
        <h4 className="text-sm font-medium text-orange-700 dark:text-orange-300 mb-3 flex items-center">
          <span className="mr-2">🔒</span>
          Conditional Settings
        </h4>
        <p className="text-xs text-orange-600 dark:text-orange-400 mb-4">
          Define conditions that must be met for this action to be available to the player
        </p>

        <div className="space-y-4">
          {/* Hidden by default */}
          <div className="flex items-start space-x-3 p-3 bg-white dark:bg-gray-800 rounded-lg">
            <input
              type="checkbox"
              id="isHidden"
              checked={properties.isHidden || false}
              onChange={(e) => onPropertyChange('', 'isHidden', e.target.checked)}
              className="h-4 w-4 text-orange-600 focus:ring-orange-500 border-gray-300 rounded mt-0.5"
            />
            <div className="flex-1">
              <label
                htmlFor="isHidden"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 cursor-pointer"
              >
                Hidden by default
              </label>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Object will be invisible until conditions are met
              </p>
            </div>
          </div>

          {/* Required items */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Required items in inventory
            </label>
            <input
              type="text"
              value={enableConditions.requiredItems?.join(', ') || ''}
              onChange={(e) => handleArrayPropertyChange('requiredItems', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              placeholder="item1, item2, item3"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Comma-separated list of item IDs that must be in the player's inventory
            </p>
          </div>

          {/* Required clicks */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Objects that must have been clicked
            </label>
            <input
              type="text"
              value={enableConditions.requiredClicks?.join(', ') || ''}
              onChange={(e) => handleArrayPropertyChange('requiredClicks', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              placeholder="obj1, obj2, obj3"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Comma-separated list of object IDs that must have been clicked first
            </p>
          </div>

          {/* Required switches */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Switches that must be activated
            </label>
            <input
              type="text"
              value={enableConditions.requiredSwitches?.join(', ') || ''}
              onChange={(e) => handleArrayPropertyChange('requiredSwitches', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              placeholder="switch1, switch2, switch3"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Comma-separated list of switch IDs that must be turned on
            </p>
          </div>

          {/* Failure message */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Message when conditions not met
            </label>
            <input
              type="text"
              value={enableConditions.failMessage || ''}
              onChange={(e) => onPropertyChange('enableConditions', 'failMessage', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              placeholder="You need to complete other tasks first..."
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Custom message shown to player when conditions are not met
            </p>
          </div>

          {/* Help section */}
          <div className="mt-4 p-3 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
            <h5 className="text-sm font-medium text-orange-800 dark:text-orange-200 mb-2">
              💡 How Conditions Work
            </h5>
            <ul className="text-xs text-orange-700 dark:text-orange-300 space-y-1">
              <li>• ALL specified conditions must be met for the object to be available</li>
              <li>• Use Object IDs from other objects in the same scene or different scenes</li>
              <li>• Item IDs should match the collectible IDs from collect actions</li>
              <li>• Switch IDs should match the object IDs of switch-type objects</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
