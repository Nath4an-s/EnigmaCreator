# Migration Guide: localStorage to Supabase

This guide explains how to migrate your Enigma Creator platform from localStorage to Supabase.

## Overview

The migration process involves:
1. Setting up Supabase project and database
2. Configuring environment variables
3. Running database migrations
4. Migrating existing data
5. Validating the migration

## Prerequisites

- Supabase account and project
- Environment variables configured
- Existing localStorage data (optional)

## Step 1: Supabase Setup

1. Create a new Supabase project at [supabase.com](https://supabase.com)
2. Get your project URL and anon key from the project settings
3. Add environment variables to your `.env` file:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

## Step 2: Database Schema

The database schema includes the following tables:

### profiles
- `id` (uuid, references auth.users)
- `username` (text, unique)
- `role` (text: 'creator' or 'player')
- `created_at` (timestamp)

### games
- `id` (uuid, primary key)
- `title` (text)
- `description` (text)
- `creator_id` (uuid, references profiles)
- `published` (boolean)
- `thumbnail` (text, optional)
- `created_at` (timestamp)
- `updated_at` (timestamp)

### scenes
- `id` (uuid, primary key)
- `game_id` (uuid, references games)
- `name` (text)
- `background_image` (text)
- `position` (integer)
- `width` (integer)
- `height` (integer)

### interactive_objects
- `id` (uuid, primary key)
- `scene_id` (uuid, references scenes)
- `type` (text)
- `x`, `y`, `width`, `height` (integers)
- `shape` (text: 'rectangle' or 'circle')
- `properties` (jsonb)
- `conditions` (jsonb)

### user_progress
- `id` (uuid, primary key)
- `user_id` (uuid, references profiles)
- `game_id` (uuid, references games)
- `current_scene_id` (uuid, references scenes)
- `inventory` (jsonb)
- `game_state` (jsonb)
- `last_played` (timestamp)

## Step 3: Row Level Security (RLS)

All tables have RLS enabled with appropriate policies:

- **profiles**: Users can read/update their own profile
- **games**: Creators can manage their own games, anyone can read published games
- **scenes**: Creators can manage scenes of their games, anyone can read scenes of published games
- **interactive_objects**: Same as scenes
- **user_progress**: Users can only access their own progress

## Step 4: Authentication

The platform uses Supabase Auth with:
- Email/password authentication
- Password reset functionality
- Automatic profile creation on signup
- Session management

## Step 5: Data Migration

### Automatic Migration

The platform includes a migration utility that can automatically transfer data from localStorage to Supabase:

```typescript
import { DataMigration } from './utils/migration';

// Migrate user data
const result = await DataMigration.migrateFromLocalStorage(userId);
if (result.success) {
  console.log('Migration completed successfully');
} else {
  console.error('Migration failed:', result.error);
}
```

### Manual Migration

If you need to manually migrate data:

1. Export localStorage data:
```javascript
const games = JSON.parse(localStorage.getItem('enigma_games') || '[]');
const users = JSON.parse(localStorage.getItem('enigma_users') || '[]');
```

2. Transform and insert data using the Supabase client
3. Validate data integrity

## Step 6: Validation

After migration, validate that all data was transferred correctly:

```typescript
const validation = await DataMigration.validateMigration(userId);
console.log('Validation report:', validation.report);
```

## Step 7: Testing

1. Test user authentication (login/register/logout)
2. Test game creation and editing
3. Test game publishing and playing
4. Test data persistence across sessions
5. Test multi-user functionality

## Key Differences from localStorage

### Before (localStorage)
- Data stored in browser only
- No user authentication
- No data sharing between users
- No real-time updates
- Limited by browser storage

### After (Supabase)
- Data stored in cloud database
- Secure user authentication
- Multi-user support with permissions
- Real-time capabilities
- Unlimited storage
- Automatic backups

## Security Considerations

1. **Row Level Security**: All tables have RLS enabled
2. **Authentication**: Only authenticated users can access data
3. **Authorization**: Users can only access their own data or published content
4. **Data Validation**: Input validation on both client and server
5. **Environment Variables**: Sensitive keys stored securely

## Performance Optimizations

1. **Efficient Queries**: Use select with specific columns and joins
2. **Caching**: Implement client-side caching for frequently accessed data
3. **Pagination**: Implement pagination for large datasets
4. **Indexes**: Database indexes on frequently queried columns
5. **Real-time**: Use Supabase real-time features sparingly

## Troubleshooting

### Common Issues

1. **Environment Variables**: Ensure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set
2. **RLS Policies**: Check that RLS policies allow the intended operations
3. **Authentication**: Verify user is authenticated before accessing protected data
4. **CORS**: Ensure your domain is added to Supabase allowed origins

### Error Handling

The application includes comprehensive error handling:
- Network errors
- Authentication errors
- Permission errors
- Data validation errors

## Backup and Recovery

1. **Automatic Backups**: Supabase provides automatic daily backups
2. **Export Functionality**: Use the export utility to backup user data
3. **Point-in-time Recovery**: Available with Supabase Pro plans

## Monitoring

Monitor your application using:
1. Supabase Dashboard analytics
2. Error logging and reporting
3. Performance monitoring
4. User activity tracking

## Support

For issues with the migration:
1. Check the browser console for errors
2. Review Supabase logs in the dashboard
3. Validate environment variables
4. Test with a fresh user account

## Conclusion

The migration to Supabase provides:
- Scalable, secure data storage
- Multi-user functionality
- Real-time capabilities
- Professional authentication
- Automatic backups
- Better performance

The platform is now ready for production use with proper user management, data security, and scalability.