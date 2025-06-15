/*
  # Add sound properties to interactive objects

  1. Changes
    - Add sound properties to interactive_objects table properties column
    - The properties column already exists as JSONB, so sounds will be stored there
    - No schema changes needed, just documenting the new sound properties structure

  2. Sound Properties Structure
    - clickSound: URL string for click sound
    - successSound: URL string for success actions
    - errorSound: URL string for error/failure actions  
    - collectSound: URL string for collect actions

  3. Notes
    - Sounds are stored as URLs in the properties JSONB column
    - No additional columns needed since JSONB is flexible
    - This migration serves as documentation for the sound feature
*/

-- No actual schema changes needed since we're using the existing properties JSONB column
-- This file documents the sound properties structure for reference

-- Example of how sound properties are stored in the properties JSONB column:
-- {
--   "name": "Button Name",
--   "actionType": "password",
--   "clickSound": "https://example.com/click.mp3",
--   "successSound": "https://example.com/success.mp3", 
--   "errorSound": "https://example.com/error.mp3",
--   "collectSound": "https://example.com/collect.mp3"
-- }