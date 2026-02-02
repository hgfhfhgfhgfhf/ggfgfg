import { Response } from 'express';
import pool from '../config/database';
import logger from '../config/logger';
import { AuthRequest } from '../middleware/auth';

export async function createComment(req: AuthRequest, res: Response): Promise<void> {
  const { postId } = req.params;
  const { content } = req.body;
  const userId = req.user?.userId;

  try {
    const postCheck = await pool.query('SELECT id FROM posts WHERE id = $1', [postId]);
    
    if (postCheck.rows.length === 0) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }

    const result = await pool.query(
      `INSERT INTO comments (post_id, user_id, content, created_at)
       VALUES ($1, $2, $3, NOW())
       RETURNING id, post_id, user_id, content, created_at`,
      [postId, userId, content]
    );

    await pool.query(
      'UPDATE posts SET comments_count = comments_count + 1 WHERE id = $1',
      [postId]
    );

    const userResult = await pool.query(
      'SELECT username, display_name, avatar_url FROM users WHERE id = $1',
      [userId]
    );

    res.status(201).json({
      ...result.rows[0],
      user: userResult.rows[0],
    });
  } catch (error) {
    logger.error('Create comment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getComments(req: AuthRequest, res: Response): Promise<void> {
  const { postId } = req.params;
  const { limit = 50, offset = 0 } = req.query;

  try {
    const result = await pool.query(
      `SELECT c.*, u.username, u.display_name, u.avatar_url
       FROM comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.post_id = $1
       ORDER BY c.created_at DESC
       LIMIT $2 OFFSET $3`,
      [postId, limit, offset]
    );

    const comments = result.rows.map(row => ({
      id: row.id,
      postId: row.post_id,
      userId: row.user_id,
      content: row.content,
      createdAt: row.created_at,
      user: {
        username: row.username,
        displayName: row.display_name,
        avatarUrl: row.avatar_url,
      },
    }));

    res.json(comments);
  } catch (error) {
    logger.error('Get comments error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function deleteComment(req: AuthRequest, res: Response): Promise<void> {
  const { commentId } = req.params;
  const userId = req.user?.userId;
  const isAdmin = req.user?.isAdmin;

  try {
    const commentCheck = await pool.query(
      'SELECT user_id, post_id FROM comments WHERE id = $1',
      [commentId]
    );

    if (commentCheck.rows.length === 0) {
      res.status(404).json({ error: 'Comment not found' });
      return;
    }

    const comment = commentCheck.rows[0];

    if (comment.user_id !== userId && !isAdmin) {
      res.status(403).json({ error: 'Not authorized to delete this comment' });
      return;
    }

    await pool.query('DELETE FROM comments WHERE id = $1', [commentId]);

    await pool.query(
      'UPDATE posts SET comments_count = GREATEST(comments_count - 1, 0) WHERE id = $1',
      [comment.post_id]
    );

    res.json({ message: 'Comment deleted successfully' });
  } catch (error) {
    logger.error('Delete comment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
