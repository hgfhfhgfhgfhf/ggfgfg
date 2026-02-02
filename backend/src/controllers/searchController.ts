import { Response } from 'express';
import pool from '../config/database';
import logger from '../config/logger';
import { AuthRequest } from '../middleware/auth';

export async function search(req: AuthRequest, res: Response): Promise<void> {
  const { q, type = 'all', limit = 20, offset = 0 } = req.query;

  if (!q || typeof q !== 'string') {
    res.status(400).json({ error: 'Search query required' });
    return;
  }

  try {
    const searchTerm = `%${q}%`;
    let users = [];
    let posts = [];

    if (type === 'users' || type === 'all') {
      const usersResult = await pool.query(
        `SELECT id, username, display_name, avatar_url, bio
         FROM users
         WHERE (username ILIKE $1 OR display_name ILIKE $1)
           AND is_blocked = false
         ORDER BY 
           CASE 
             WHEN username ILIKE $2 THEN 1
             WHEN display_name ILIKE $2 THEN 2
             ELSE 3
           END
         LIMIT $3 OFFSET $4`,
        [searchTerm, `${q}%`, limit, offset]
      );
      users = usersResult.rows;
    }

    if (type === 'posts' || type === 'all') {
      const postsResult = await pool.query(
        `SELECT p.*, u.username, u.display_name, u.avatar_url
         FROM posts p
         JOIN users u ON p.user_id = u.id
         WHERE p.content ILIKE $1
           AND u.is_blocked = false
         ORDER BY p.created_at DESC
         LIMIT $2 OFFSET $3`,
        [searchTerm, limit, offset]
      );
      posts = postsResult.rows.map(row => ({
        id: row.id,
        userId: row.user_id,
        content: row.content,
        mediaUrl: row.media_url,
        mediaType: row.media_type,
        audioUrl: row.audio_url,
        viewsCount: row.views_count,
        likesCount: row.likes_count,
        commentsCount: row.comments_count,
        createdAt: row.created_at,
        user: {
          username: row.username,
          displayName: row.display_name,
          avatarUrl: row.avatar_url,
        },
      }));
    }

    res.json({ users, posts });
  } catch (error) {
    logger.error('Search error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
