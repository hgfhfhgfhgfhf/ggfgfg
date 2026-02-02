import { Response } from 'express';
import pool from '../config/database';
import logger from '../config/logger';
import { AuthRequest } from '../middleware/auth';
import { compressImage } from '../utils/fileUpload';
import path from 'path';

export async function createPost(req: AuthRequest, res: Response): Promise<void> {
  const { content } = req.body;
  const userId = req.user?.userId;

  try {
    let mediaUrl = null;
    let mediaType = null;
    let audioUrl = null;

    if (req.files) {
      const files = req.files as { [fieldname: string]: Express.Multer.File[] };
      
      if (files.media && files.media[0]) {
        const file = files.media[0];
        mediaUrl = `/uploads/posts/${file.filename}`;
        mediaType = file.mimetype.startsWith('image') ? 'image' : 'video';
        
        if (mediaType === 'image') {
          await compressImage(file.path);
        }
      }

      if (files.audio && files.audio[0]) {
        audioUrl = `/uploads/audio/${files.audio[0].filename}`;
      }
    }

    const result = await pool.query(
      `INSERT INTO posts (user_id, content, media_url, media_type, audio_url, created_at)
       VALUES ($1, $2, $3, $4, $5, NOW())
       RETURNING id, user_id, content, media_url, media_type, audio_url, views_count, likes_count, comments_count, created_at`,
      [userId, content, mediaUrl, mediaType, audioUrl]
    );

    const post = result.rows[0];

    const userResult = await pool.query(
      'SELECT username, display_name, avatar_url FROM users WHERE id = $1',
      [userId]
    );

    res.status(201).json({
      ...post,
      user: userResult.rows[0],
      isLiked: false,
    });
  } catch (error) {
    logger.error('Create post error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getPosts(req: AuthRequest, res: Response): Promise<void> {
  const { limit = 20, offset = 0 } = req.query;
  const userId = req.user?.userId;

  try {
    const result = await pool.query(
      `SELECT p.*, 
              u.username, u.display_name, u.avatar_url,
              CASE WHEN l.id IS NOT NULL THEN true ELSE false END as is_liked
       FROM posts p
       JOIN users u ON p.user_id = u.id
       LEFT JOIN likes l ON p.id = l.post_id AND l.user_id = $1
       WHERE u.is_blocked = false
       ORDER BY p.created_at DESC
       LIMIT $2 OFFSET $3`,
      [userId || null, limit, offset]
    );

    const posts = result.rows.map(row => ({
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
      updatedAt: row.updated_at,
      user: {
        username: row.username,
        displayName: row.display_name,
        avatarUrl: row.avatar_url,
      },
      isLiked: row.is_liked,
    }));

    res.json(posts);
  } catch (error) {
    logger.error('Get posts error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getPostById(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const userId = req.user?.userId;

  try {
    const result = await pool.query(
      `SELECT p.*, 
              u.username, u.display_name, u.avatar_url,
              CASE WHEN l.id IS NOT NULL THEN true ELSE false END as is_liked
       FROM posts p
       JOIN users u ON p.user_id = u.id
       LEFT JOIN likes l ON p.id = l.post_id AND l.user_id = $1
       WHERE p.id = $2`,
      [userId || null, id]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }

    const row = result.rows[0];
    res.json({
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
      updatedAt: row.updated_at,
      user: {
        username: row.username,
        displayName: row.display_name,
        avatarUrl: row.avatar_url,
      },
      isLiked: row.is_liked,
    });
  } catch (error) {
    logger.error('Get post error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function updatePost(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const { content } = req.body;
  const userId = req.user?.userId;

  try {
    const postCheck = await pool.query(
      'SELECT user_id FROM posts WHERE id = $1',
      [id]
    );

    if (postCheck.rows.length === 0) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }

    if (postCheck.rows[0].user_id !== userId) {
      res.status(403).json({ error: 'Not authorized to update this post' });
      return;
    }

    const result = await pool.query(
      `UPDATE posts SET content = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING id, user_id, content, media_url, media_type, audio_url, views_count, likes_count, comments_count, created_at, updated_at`,
      [content, id]
    );

    res.json(result.rows[0]);
  } catch (error) {
    logger.error('Update post error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function deletePost(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const userId = req.user?.userId;
  const isAdmin = req.user?.isAdmin;

  try {
    const postCheck = await pool.query(
      'SELECT user_id FROM posts WHERE id = $1',
      [id]
    );

    if (postCheck.rows.length === 0) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }

    if (postCheck.rows[0].user_id !== userId && !isAdmin) {
      res.status(403).json({ error: 'Not authorized to delete this post' });
      return;
    }

    await pool.query('DELETE FROM posts WHERE id = $1', [id]);

    if (isAdmin && postCheck.rows[0].user_id !== userId) {
      await pool.query(
        'INSERT INTO admin_logs (admin_id, action, target_type, target_id, created_at) VALUES ($1, $2, $3, $4, NOW())',
        [userId, 'delete_post', 'post', id]
      );
    }

    res.json({ message: 'Post deleted successfully' });
  } catch (error) {
    logger.error('Delete post error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getUserPosts(req: AuthRequest, res: Response): Promise<void> {
  const { username } = req.params;
  const { limit = 20, offset = 0 } = req.query;
  const currentUserId = req.user?.userId;

  try {
    const result = await pool.query(
      `SELECT p.*, 
              u.username, u.display_name, u.avatar_url,
              CASE WHEN l.id IS NOT NULL THEN true ELSE false END as is_liked
       FROM posts p
       JOIN users u ON p.user_id = u.id
       LEFT JOIN likes l ON p.id = l.post_id AND l.user_id = $1
       WHERE u.username = $2
       ORDER BY p.created_at DESC
       LIMIT $3 OFFSET $4`,
      [currentUserId || null, username, limit, offset]
    );

    const posts = result.rows.map(row => ({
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
      updatedAt: row.updated_at,
      user: {
        username: row.username,
        displayName: row.display_name,
        avatarUrl: row.avatar_url,
      },
      isLiked: row.is_liked,
    }));

    res.json(posts);
  } catch (error) {
    logger.error('Get user posts error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function recordView(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const userId = req.user?.userId;

  try {
    if (userId) {
      const existing = await pool.query(
        'SELECT id FROM post_views WHERE post_id = $1 AND user_id = $2',
        [id, userId]
      );

      if (existing.rows.length === 0) {
        await pool.query(
          'INSERT INTO post_views (post_id, user_id, viewed_at) VALUES ($1, $2, NOW())',
          [id, userId]
        );

        await pool.query(
          'UPDATE posts SET views_count = views_count + 1 WHERE id = $1',
          [id]
        );
      }
    }

    res.json({ message: 'View recorded' });
  } catch (error) {
    logger.error('Record view error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
