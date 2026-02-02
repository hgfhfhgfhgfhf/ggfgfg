import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import pool from '../config/database';
import {
  generateAccessToken,
  generateRefreshToken,
  saveRefreshToken,
  verifyRefreshToken,
  validateRefreshToken,
  deleteRefreshToken,
} from '../utils/jwt';
import logger from '../config/logger';
import { AuthRequest } from '../middleware/auth';

export async function register(req: Request, res: Response): Promise<void> {
  const { username, email, password } = req.body;

  try {
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1 OR username = $2',
      [email, username]
    );

    if (existingUser.rows.length > 0) {
      res.status(400).json({ error: 'User with this email or username already exists' });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const result = await pool.query(
      `INSERT INTO users (username, email, password_hash, display_name, created_at)
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING id, username, email, display_name, avatar_url, is_admin, created_at`,
      [username, email, hashedPassword, username]
    );

    const user = result.rows[0];
    const tokenPayload = { userId: user.id, email: user.email, isAdmin: user.is_admin };
    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    await saveRefreshToken(user.id, refreshToken);

    logger.info(`New user registered: ${email}`);

    res.status(201).json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        displayName: user.display_name,
        avatarUrl: user.avatar_url,
        isAdmin: user.is_admin,
        createdAt: user.created_at,
      },
      accessToken,
      refreshToken,
    });
  } catch (error) {
    logger.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function login(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body;

  try {
    const result = await pool.query(
      'SELECT id, username, email, password_hash, display_name, avatar_url, bio, is_admin, is_blocked FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const user = result.rows[0];

    if (user.is_blocked) {
      res.status(403).json({ error: 'Account is blocked' });
      return;
    }

    const isValidPassword = await bcrypt.compare(password, user.password_hash);

    if (!isValidPassword) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const tokenPayload = { userId: user.id, email: user.email, isAdmin: user.is_admin };
    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    await saveRefreshToken(user.id, refreshToken);

    await pool.query(
      `INSERT INTO user_sessions (user_id, last_activity, is_active)
       VALUES ($1, NOW(), true)
       ON CONFLICT (user_id) DO UPDATE SET last_activity = NOW(), is_active = true`,
      [user.id]
    );

    logger.info(`User logged in: ${email}`);

    res.json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        displayName: user.display_name,
        avatarUrl: user.avatar_url,
        bio: user.bio,
        isAdmin: user.is_admin,
      },
      accessToken,
      refreshToken,
    });
  } catch (error) {
    logger.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    res.status(400).json({ error: 'Refresh token required' });
    return;
  }

  try {
    const isValid = await validateRefreshToken(refreshToken);

    if (!isValid) {
      res.status(403).json({ error: 'Invalid or expired refresh token' });
      return;
    }

    const decoded = verifyRefreshToken(refreshToken);

    const result = await pool.query(
      'SELECT id, email, is_admin, is_blocked FROM users WHERE id = $1',
      [decoded.userId]
    );

    if (result.rows.length === 0 || result.rows[0].is_blocked) {
      res.status(403).json({ error: 'User not found or blocked' });
      return;
    }

    const user = result.rows[0];
    const tokenPayload = { userId: user.id, email: user.email, isAdmin: user.is_admin };
    const newAccessToken = generateAccessToken(tokenPayload);
    const newRefreshToken = generateRefreshToken(tokenPayload);

    await deleteRefreshToken(refreshToken);
    await saveRefreshToken(user.id, newRefreshToken);

    res.json({
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    });
  } catch (error) {
    logger.error('Token refresh error:', error);
    res.status(403).json({ error: 'Invalid refresh token' });
  }
}

export async function logout(req: AuthRequest, res: Response): Promise<void> {
  const { refreshToken } = req.body;

  try {
    if (refreshToken) {
      await deleteRefreshToken(refreshToken);
    }

    if (req.user) {
      await pool.query(
        'UPDATE user_sessions SET is_active = false WHERE user_id = $1',
        [req.user.userId]
      );
    }

    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    logger.error('Logout error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getCurrentUser(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    const result = await pool.query(
      `SELECT id, username, email, display_name, bio, avatar_url, cover_url, is_admin, created_at
       FROM users WHERE id = $1`,
      [req.user.userId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json(result.rows[0]);
  } catch (error) {
    logger.error('Get current user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
