import { Response } from 'express';
import pool from '../config/database';
import logger from '../config/logger';
import { AuthRequest } from '../middleware/auth';
import { compressImage } from '../utils/fileUpload';

export async function getUserProfile(req: AuthRequest, res: Response): Promise<void> {
  const { username } = req.params;

  try {
    const result = await pool.query(
      `SELECT id, username, email, display_name, bio, avatar_url, cover_url, created_at,
              (SELECT COUNT(*) FROM posts WHERE user_id = users.id) as posts_count
       FROM users
       WHERE username = $1 AND is_blocked = false`,
      [username]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const user = result.rows[0];
    res.json({
      id: user.id,
      username: user.username,
      displayName: user.display_name,
      bio: user.bio,
      avatarUrl: user.avatar_url,
      coverUrl: user.cover_url,
      createdAt: user.created_at,
      postsCount: user.posts_count,
    });
  } catch (error) {
    logger.error('Get user profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function updateProfile(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user?.userId;
  const { displayName, bio } = req.body;

  try {
    let avatarUrl = null;
    let coverUrl = null;

    if (req.files) {
      const files = req.files as { [fieldname: string]: Express.Multer.File[] };
      
      if (files.avatar && files.avatar[0]) {
        const file = files.avatar[0];
        avatarUrl = `/uploads/avatars/${file.filename}`;
        await compressImage(file.path);
      }

      if (files.cover && files.cover[0]) {
        const file = files.cover[0];
        coverUrl = `/uploads/avatars/${file.filename}`;
        await compressImage(file.path);
      }
    }

    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (displayName !== undefined) {
      updates.push(`display_name = $${paramIndex++}`);
      values.push(displayName);
    }

    if (bio !== undefined) {
      updates.push(`bio = $${paramIndex++}`);
      values.push(bio);
    }

    if (avatarUrl) {
      updates.push(`avatar_url = $${paramIndex++}`);
      values.push(avatarUrl);
    }

    if (coverUrl) {
      updates.push(`cover_url = $${paramIndex++}`);
      values.push(coverUrl);
    }

    if (updates.length === 0) {
      res.status(400).json({ error: 'No fields to update' });
      return;
    }

    values.push(userId);

    const result = await pool.query(
      `UPDATE users SET ${updates.join(', ')}, updated_at = NOW()
       WHERE id = $${paramIndex}
       RETURNING id, username, email, display_name, bio, avatar_url, cover_url`,
      values
    );

    res.json(result.rows[0]);
  } catch (error) {
    logger.error('Update profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function searchUsers(req: AuthRequest, res: Response): Promise<void> {
  const { q, limit = 20, offset = 0 } = req.query;

  if (!q || typeof q !== 'string') {
    res.status(400).json({ error: 'Search query required' });
    return;
  }

  try {
    const searchTerm = `%${q}%`;
    const result = await pool.query(
      `SELECT id, username, display_name, avatar_url, bio
       FROM users
       WHERE (username ILIKE $1 OR display_name ILIKE $1)
         AND is_blocked = false
       ORDER BY 
         CASE 
           WHEN username ILIKE $2 THEN 1
           WHEN display_name ILIKE $2 THEN 2
           ELSE 3
         END,
         username
       LIMIT $3 OFFSET $4`,
      [searchTerm, `${q}%`, limit, offset]
    );

    res.json(result.rows);
  } catch (error) {
    logger.error('Search users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
