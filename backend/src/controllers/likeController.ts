import { Response } from 'express';
import pool from '../config/database';
import logger from '../config/logger';
import { AuthRequest } from '../middleware/auth';

export async function toggleLike(req: AuthRequest, res: Response): Promise<void> {
  const { postId } = req.params;
  const userId = req.user?.userId;

  try {
    const existingLike = await pool.query(
      'SELECT id FROM likes WHERE post_id = $1 AND user_id = $2',
      [postId, userId]
    );

    if (existingLike.rows.length > 0) {
      await pool.query(
        'DELETE FROM likes WHERE post_id = $1 AND user_id = $2',
        [postId, userId]
      );

      await pool.query(
        'UPDATE posts SET likes_count = GREATEST(likes_count - 1, 0) WHERE id = $1',
        [postId]
      );

      res.json({ liked: false, message: 'Post unliked' });
    } else {
      await pool.query(
        'INSERT INTO likes (post_id, user_id, created_at) VALUES ($1, $2, NOW())',
        [postId, userId]
      );

      await pool.query(
        'UPDATE posts SET likes_count = likes_count + 1 WHERE id = $1',
        [postId]
      );

      res.json({ liked: true, message: 'Post liked' });
    }
  } catch (error) {
    logger.error('Toggle like error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getPostLikes(req: AuthRequest, res: Response): Promise<void> {
  const { postId } = req.params;
  const { limit = 50, offset = 0 } = req.query;

  try {
    const result = await pool.query(
      `SELECT l.created_at, u.id, u.username, u.display_name, u.avatar_url
       FROM likes l
       JOIN users u ON l.user_id = u.id
       WHERE l.post_id = $1
       ORDER BY l.created_at DESC
       LIMIT $2 OFFSET $3`,
      [postId, limit, offset]
    );

    res.json(result.rows);
  } catch (error) {
    logger.error('Get post likes error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
