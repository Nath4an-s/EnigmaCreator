/*
  # Remove user_progress table

  1. Changes
    - Drop user_progress table completely
    - Remove all foreign key constraints
    - Clean up any related triggers or functions

  2. Rationale
    - Games should always start fresh
    - No need to save progress between sessions
    - Eliminates potential state conflicts causing item flickering
*/

-- Drop the user_progress table
DROP TABLE IF EXISTS user_progress CASCADE;