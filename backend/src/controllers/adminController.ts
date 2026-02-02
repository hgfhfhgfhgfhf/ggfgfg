import { Response } from 'express';
import pool from '../config/database';
import logger from '../config/logger';
import { AuthRequest } from '../middleware/auth';

export async function getAnalytics(req: AuthRequest, res: Response): Promise<void> {
  try {
    const totalUsersResult = await pool.query('SELECT COUNT(*) as count FROM users');
    const totalPostsResult = await pool.query('SELECT COUNT(*) as count FROM posts');
    const totalVisitsResult = await pool.query('SELECT COUNT(*) as count FROM site_visits');
    
    const onlineUsersResult = await pool.query(
      `SELECT COUNT(*) as count FROM user_sessions 
       WHERE is_active = true AND last_activity > NOW() - INTERVAL '15 minutes'`
    );

    const activityResult = await pool.query(
      `SELECT DATE(created_at) as date, COUNT(*) as count
       FROM posts
       WHERE created_at > NOW() - INTERVAL '30 days'
       GROUP BY DATE(created_at)
       ORDER BY date DESC`
    );

    const postsPerDayResult = await pool.query(
      `SELECT DATE(created_at) as date, COUNT(*) as posts_count
       FROM posts
       WHERE created_at > NOW() - INTERVAL '30 days'
       GROUP BY DATE(created_at)
       ORDER BY date ASC`
    );

    const usersPerDayResult = await pool.query(
      `SELECT DATE(created_at) as date, COUNT(*) as users_count
       FROM users
       WHERE created_at > NOW() - INTERVAL '30 days'
       GROUP BY DATE(created_at)
       ORDER BY date ASC`
    );

    res.json({
      totalUsers: parseInt(totalUsersResult.rows[0].count),
      totalPosts: parseInt(totalPostsResult.rows[0].count),
      totalVisits: parseInt(totalVisitsResult.rows[0].count),
      onlineUsers: parseInt(onlineUsersResult.rows[0].count),
      recentActivity: activityResult.rows,
      dailyStats: {
        posts: postsPerDayResult.rows,
        users: usersPerDayResult.rows,
      },
    });
  } catch (error) {
    logger.error('Get analytics error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getAllUsers(req: AuthRequest, res: Response): Promise<void> {
  const { limit = 50, offset = 0, search = '' } = req.query;

  try {
    let query = `
      SELECT id, username, email, display_name, avatar_url, is_admin, is_blocked, created_at,
             (SELECT COUNT(*) FROM posts WHERE user_id = users.id) as posts_count
      FROM users
    `;
    const params: any[] = [];

    if (search && typeof search === 'string') {
      query += ' WHERE username ILIKE $1 OR email ILIKE $1 OR display_name ILIKE $1';
      params.push(`%${search}%`);
      query += ` ORDER BY created_at DESC LIMIT $2 OFFSET $3`;
      params.push(limit, offset);
    } else {
      query += ` ORDER BY created_at DESC LIMIT $1 OFFSET $2`;
      params.push(limit, offset);
    }

    const result = await pool.query(query, params);
    const countResult = await pool.query('SELECT COUNT(*) as count FROM users');

    res.json({
      users: result.rows,
      total: parseInt(countResult.rows[0].count),
    });
  } catch (error) {
    logger.error('Get all users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getAllPosts(req: AuthRequest, res: Response): Promise<void> {
  const { limit = 50, offset = 0 } = req.query;

  try {
    const result = await pool.query(
      `SELECT p.*, u.username, u.display_name, u.avatar_url
       FROM posts p
       JOIN users u ON p.user_id = u.id
       ORDER BY p.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const countResult = await pool.query('SELECT COUNT(*) as count FROM posts');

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
      user: {
        username: row.username,
        displayName: row.display_name,
        avatarUrl: row.avatar_url,
      },
    }));

    res.json({
      posts,
      total: parseInt(countResult.rows[0].count),
    });
  } catch (error) {
    logger.error('Get all posts error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function blockUser(req: AuthRequest, res: Response): Promise<void> {
  const { userId } = req.params;
  const adminId = req.user?.userId;

  try {
    const userCheck = await pool.query('SELECT username, is_admin FROM users WHERE id = $1', [userId]);

    if (userCheck.rows.length === 0) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    if (userCheck.rows[0].is_admin) {
      res.status(403).json({ error: 'Cannot block admin users' });
      return;
    }

    await pool.query('UPDATE users SET is_blocked = true WHERE id = $1', [userId]);

    await pool.query(
      'INSERT INTO admin_logs (admin_id, action, target_type, target_id, details, created_at) VALUES ($1, $2, $3, $4, $5, NOW())',
      [adminId, 'block_user', 'user', userId, `Blocked user: ${userCheck.rows[0].username}`]
    );

    logger.info(`User ${userId} blocked by admin ${adminId}`);

    res.json({ message: 'User blocked successfully' });
  } catch (error) {
    logger.error('Block user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function unblockUser(req: AuthRequest, res: Response): Promise<void> {
  const { userId } = req.params;
  const adminId = req.user?.userId;

  try {
    const userCheck = await pool.query('SELECT username FROM users WHERE id = $1', [userId]);

    if (userCheck.rows.length === 0) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    await pool.query('UPDATE users SET is_blocked = false WHERE id = $1', [userId]);

    await pool.query(
      'INSERT INTO admin_logs (admin_id, action, target_type, target_id, details, created_at) VALUES ($1, $2, $3, $4, $5, NOW())',
      [adminId, 'unblock_user', 'user', userId, `Unblocked user: ${userCheck.rows[0].username}`]
    );

    logger.info(`User ${userId} unblocked by admin ${adminId}`);

    res.json({ message: 'User unblocked successfully' });
  } catch (error) {
    logger.error('Unblock user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function deleteUser(req: AuthRequest, res: Response): Promise<void> {
  const { userId } = req.params;
  const adminId = req.user?.userId;

  try {
    const userCheck = await pool.query('SELECT username, is_admin FROM users WHERE id = $1', [userId]);

    if (userCheck.rows.length === 0) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    if (userCheck.rows[0].is_admin) {
      res.status(403).json({ error: 'Cannot delete admin users' });
      return;
    }

    await pool.query('DELETE FROM users WHERE id = $1', [userId]);

    await pool.query(
      'INSERT INTO admin_logs (admin_id, action, target_type, target_id, details, created_at) VALUES ($1, $2, $3, $4, $5, NOW())',
      [adminId, 'delete_user', 'user', userId, `Deleted user: ${userCheck.rows[0].username}`]
    );

    logger.info(`User ${userId} deleted by admin ${adminId}`);

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    logger.error('Delete user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getAdminLogs(req: AuthRequest, res: Response): Promise<void> {
  const { limit = 100, offset = 0 } = req.query;

  try {
    const result = await pool.query(
      `SELECT l.*, u.username as admin_username
       FROM admin_logs l
       JOIN users u ON l.admin_id = u.id
       ORDER BY l.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    res.json(result.rows);
  } catch (error) {
    logger.error('Get admin logs error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function deletePostAsAdmin(req: AuthRequest, res: Response): Promise<void> {
  const { postId } = req.params;
  const adminId = req.user?.userId;

  try {
    const postCheck = await pool.query(
      'SELECT p.id, p.content, u.username FROM posts p JOIN users u ON p.user_id = u.id WHERE p.id = $1',
      [postId]
    );

    if (postCheck.rows.length === 0) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }

    await pool.query('DELETE FROM posts WHERE id = $1', [postId]);

    await pool.query(
      'INSERT INTO admin_logs (admin_id, action, target_type, target_id, details, created_at) VALUES ($1, $2, $3, $4, $5, NOW())',
      [adminId, 'delete_post', 'post', postId, `Deleted post by ${postCheck.rows[0].username}`]
    );

    logger.info(`Post ${postId} deleted by admin ${adminId}`);

    res.json({ message: 'Post deleted successfully' });
  } catch (error) {
    logger.error('Delete post as admin error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
