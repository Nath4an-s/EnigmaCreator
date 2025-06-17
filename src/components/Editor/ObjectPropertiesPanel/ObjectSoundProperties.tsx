import React from 'react';
import { SoundManager } from '../SoundManager';

interface ObjectSoundPropertiesProps {
  actionType: string;
  properties: any;
  onPropertyChange: (property: string, value: any) => void;
}

export const ObjectSoundProperties: React.FC<ObjectSoundPropertiesProps> = ({
  actionType,
  properties,
  onPropertyChange,
}) => {
  if (!properties) return null;

  const hasSuccessSound = ['password', 'sequence', 'use_item', 'switch'].includes(actionType);
  const hasErrorSound = ['password', 'sequence', 'use_item'].includes(actionType);
  const hasCollectSound = actionType === 'collect';

  return (
    <div className="space-y-4">
      <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-700">
        <h4 className="text-sm font-medium text-blue-700 dark:text-blue-300 mb-3 flex items-center">
          <span className="mr-2">🔊</span>
          Sound Settings
        </h4>
        <p className="text-xs text-blue-600 dark:text-blue-400 mb-4">
          Add audio feedback for different interactions with this object
        </p>

        <div className="space-y-4">
          {/* Click Sound - Available for all objects */}
          <div>
            <SoundManager
              title="Click Sound"
              selectedSound={properties.clickSound || ''}
              onSoundSelect={(url) => onPropertyChange('clickSound', url)}
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Plays when the player clicks on this object
            </p>
          </div>

          {/* Success Sound - For specific action types */}
          {hasSuccessSound && (
            <div>
              <SoundManager
                title="Success Sound"
                selectedSound={properties.successSound || ''}
                onSoundSelect={(url) => onPropertyChange('successSound', url)}
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {actionType === 'password' && 'Plays when the correct password is entered'}
                {actionType === 'sequence' && 'Plays when the sequence is completed successfully'}
                {actionType === 'use_item' && 'Plays when the correct item is used'}
                {actionType === 'switch' && 'Plays when the switch is activated'}
              </p>
            </div>
          )}

          {/* Error Sound - For actions that can fail */}
          {hasErrorSound && (
            <div>
              <SoundManager
                title="Error Sound"
                selectedSound={properties.errorSound || ''}
                onSoundSelect={(url) => onPropertyChange('errorSound', url)}
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {actionType === 'password' && 'Plays when an incorrect password is entered'}
                {actionType === 'sequence' && 'Plays when the sequence is clicked in wrong order'}
                {actionType === 'use_item' && 'Plays when the wrong item is used or no item is available'}
              </p>
            </div>
          )}

          {/* Collect Sound - For collect actions */}
          {hasCollectSound && (
            <div>
              <SoundManager
                title="Collect Sound"
                selectedSound={properties.collectSound || ''}
                onSoundSelect={(url) => onPropertyChange('collectSound', url)}
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Plays when the item is successfully collected
              </p>
            </div>
          )}

          {/* Help section */}
          {!hasSuccessSound && !hasErrorSound && !hasCollectSound && (
            <div className="mt-4 p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <p className="text-xs text-blue-700 dark:text-blue-300">
                💡 This action type ({actionType}) only supports click sounds.
                Try password, sequence, use_item, switch, or collect actions for more sound options.
              </p>
            </div>
          )}

          {/* Sound tips */}
          <div className="mt-4 p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
            <h5 className="text-sm font-medium text-blue-800 dark:text-blue-200 mb-2">
              🎵 Sound Tips
            </h5>
            <ul className="text-xs text-blue-700 dark:text-blue-300 space-y-1">
              <li>• Sounds are loaded from a curated repository for consistency</li>
              <li>• All sounds are optimized for web playback</li>
              <li>• Players can control volume and mute sounds in the game</li>
              <li>• Use different sounds for different actions to provide clear feedback</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
