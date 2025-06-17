import React from 'react';

interface ObjectSpritePropertiesProps {
  properties: any;
  onPropertyChange: (property: string, value: any) => void;
}

export const ObjectSpriteProperties: React.FC<ObjectSpritePropertiesProps> = ({
  properties,
  onPropertyChange,
}) => {
  if (!properties) return null;

  return (
    <div className="space-y-4">
      <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg border border-green-200 dark:border-green-700">
        <h4 className="text-sm font-medium text-green-700 dark:text-green-300 mb-3 flex items-center">
          <span className="mr-2">🎨</span>
          Sprite Settings
        </h4>
        <p className="text-xs text-green-600 dark:text-green-400 mb-4">
          Customize the visual appearance of this object
        </p>

        <div className="space-y-4">
          {/* Sprite URL */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Sprite URL
            </label>
            <input
              type="text"
              value={properties.sprite || ''}
              onChange={(e) => onPropertyChange('sprite', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent"
              placeholder="https://example.com/sprite.png"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              URL to an image that will be displayed on this object. Supports PNG, JPG, GIF, and SVG formats.
            </p>
          </div>

          {/* Sprite Scale */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Sprite Scale
            </label>
            <div className="flex items-center space-x-3">
              <input
                type="range"
                min="0.1"
                max="3"
                step="0.1"
                value={properties.spriteScale || 1}
                onChange={(e) => onPropertyChange('spriteScale', parseFloat(e.target.value))}
                className="flex-1 h-2 bg-gray-200 dark:bg-gray-600 rounded-lg appearance-none cursor-pointer"
              />
              <input
                type="number"
                min="0.1"
                max="10"
                step="0.1"
                value={properties.spriteScale || 1}
                onChange={(e) => onPropertyChange('spriteScale', parseFloat(e.target.value))}
                className="w-20 px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Scale factor for the sprite (1.0 = original size, 0.5 = half size, 2.0 = double size)
            </p>
          </div>

          {/* Sprite Preview */}
          {properties.sprite && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Preview
              </label>
              <div className="relative bg-gray-100 dark:bg-gray-700 rounded-lg p-4 border-2 border-dashed border-gray-300 dark:border-gray-600">
                <div className="flex items-center justify-center" style={{ minHeight: '120px' }}>
                  <img
                    src={properties.sprite}
                    alt="Sprite preview"
                    className="max-w-full max-h-32 object-contain"
                    style={{
                      transform: properties.spriteScale ? `scale(${properties.spriteScale})` : undefined,
                      transformOrigin: 'center',
                    }}
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                      const errorDiv = target.parentElement?.querySelector('.error-message');
                      if (!errorDiv) {
                        const errorMessage = document.createElement('div');
                        errorMessage.className = 'error-message text-red-500 dark:text-red-400 text-sm text-center p-4';
                        errorMessage.innerHTML = '❌ Failed to load image<br/>Please check the URL';
                        target.parentElement?.appendChild(errorMessage);
                      }
                    }}
                    onLoad={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'block';
                      const errorDiv = target.parentElement?.querySelector('.error-message');
                      if (errorDiv) {
                        errorDiv.remove();
                      }
                    }}
                  />
                </div>
                <div className="absolute top-2 right-2 bg-black/50 text-white text-xs px-2 py-1 rounded">
                  Scale: {properties.spriteScale || 1}x
                </div>
              </div>
            </div>
          )}

          {/* No sprite state */}
          {!properties.sprite && (
            <div className="p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg text-center">
              <div className="text-gray-400 dark:text-gray-500 mb-2">
                🖼️
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                No sprite set. The object will display with a default appearance.
              </p>
            </div>
          )}

          {/* Usage tips */}
          <div className="mt-4 p-3 bg-green-100 dark:bg-green-900/30 rounded-lg">
            <h5 className="text-sm font-medium text-green-800 dark:text-green-200 mb-2">
              🎨 Sprite Tips
            </h5>
            <ul className="text-xs text-green-700 dark:text-green-300 space-y-1">
              <li>• Use transparent PNG images for best results</li>
              <li>• Recommended size: 64x64 to 256x256 pixels</li>
              <li>• For collect actions, this sprite will also appear in the inventory</li>
              <li>• Use consistent art style across all objects in your game</li>
              <li>• Host images on reliable CDN services for best performance</li>
            </ul>
          </div>

          {/* Quick actions */}
          {properties.sprite && (
            <div className="flex items-center space-x-2 pt-2">
              <button
                onClick={() => onPropertyChange('sprite', '')}
                className="px-3 py-1 text-xs bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded hover:bg-red-200 dark:hover:bg-red-900/30 transition-colors"
              >
                Remove Sprite
              </button>
              <button
                onClick={() => onPropertyChange('spriteScale', 1)}
                className="px-3 py-1 text-xs bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                Reset Scale
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
