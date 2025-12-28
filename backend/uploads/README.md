# Uploads Directory

This directory stores uploaded files from the application.

## Structure

- `/avatars` - User profile avatar images
- `/products` - Product images (if needed)

## Security Notes

- Max file size: 5MB for avatars
- Allowed formats: JPEG, PNG, GIF, WebP
- Files are validated server-side before upload

## Git Ignore

User uploaded files should be in `.gitignore` but the directory structure is preserved with `.gitkeep` files.
