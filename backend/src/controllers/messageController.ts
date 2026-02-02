import { Response } from 'express';
import pool from '../config/database';
import logger from '../config/logger';
import { AuthRequest } from '../middleware/auth';

export async function sendMessage(req: AuthRequest, res: Response): Promise<void> {
  const { receiverId, content } = req.body;
  const senderId = req.user?.userId;

  try {
    let mediaUrl = null;
    let audioUrl = null;

    if (req.files) {
      const files = req.files as { [fieldname: string]: Express.Multer.File[] };
      
      if (files.media && files.media[0]) {
        mediaUrl = `/uploads/posts/${files.media[0].filename}`;
      }

      if (files.audio && files.audio[0]) {
        audioUrl = `/uploads/audio/${files.audio[0].filename}`;
      }
    }

    if (!content && !mediaUrl && !audioUrl) {
      res.status(400).json({ error: 'Message must have content, media, or audio' });
      return;
    }

    const result = await pool.query(
      `INSERT INTO messages (sender_id, receiver_id, content, media_url, audio_url, created_at)
       VALUES ($1, $2, $3, $4, $5, NOW())
       RETURNING id, sender_id, receiver_id, content, media_url, audio_url, is_read, created_at`,
      [senderId, receiverId, content, mediaUrl, audioUrl]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    logger.error('Send message error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getConversation(req: AuthRequest, res: Response): Promise<void> {
  const { userId: otherUserId } = req.params;
  const currentUserId = req.user?.userId;
  const { limit = 50, offset = 0 } = req.query;

  try {
    const result = await pool.query(
      `SELECT m.*, 
              sender.username as sender_username, sender.display_name as sender_display_name, sender.avatar_url as sender_avatar_url,
              receiver.username as receiver_username, receiver.display_name as receiver_display_name, receiver.avatar_url as receiver_avatar_url
       FROM messages m
       JOIN users sender ON m.sender_id = sender.id
       JOIN users receiver ON m.receiver_id = receiver.id
       WHERE (m.sender_id = $1 AND m.receiver_id = $2)
          OR (m.sender_id = $2 AND m.receiver_id = $1)
       ORDER BY m.created_at DESC
       LIMIT $3 OFFSET $4`,
      [currentUserId, otherUserId, limit, offset]
    );

    const messages = result.rows.map(row => ({
      id: row.id,
      senderId: row.sender_id,
      receiverId: row.receiver_id,
      content: row.content,
      mediaUrl: row.media_url,
      audioUrl: row.audio_url,
      isRead: row.is_read,
      createdAt: row.created_at,
      sender: {
        username: row.sender_username,
        displayName: row.sender_display_name,
        avatarUrl: row.sender_avatar_url,
      },
      receiver: {
        username: row.receiver_username,
        displayName: row.receiver_display_name,
        avatarUrl: row.receiver_avatar_url,
      },
    }));

    await pool.query(
      'UPDATE messages SET is_read = true WHERE sender_id = $1 AND receiver_id = $2 AND is_read = false',
      [otherUserId, currentUserId]
    );

    res.json(messages);
  } catch (error) {
    logger.error('Get conversation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getConversations(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user?.userId;

  try {
    const result = await pool.query(
      `SELECT DISTINCT ON (other_user_id)
              other_user_id,
              u.username, u.display_name, u.avatar_url,
              last_message_content,
              last_message_time,
              unread_count
       FROM (
         SELECT 
           CASE 
             WHEN sender_id = $1 THEN receiver_id
             ELSE sender_id
           END as other_user_id,
           content as last_message_content,
           created_at as last_message_time,
           (SELECT COUNT(*) FROM messages 
            WHERE sender_id = CASE WHEN sender_id = $1 THEN receiver_id ELSE sender_id END
              AND receiver_id = $1 
              AND is_read = false) as unread_count
         FROM messages
         WHERE sender_id = $1 OR receiver_id = $1
         ORDER BY created_at DESC
       ) as conv
       JOIN users u ON u.id = conv.other_user_id
       ORDER BY other_user_id, last_message_time DESC`,
      [userId]
    );

    res.json(result.rows);
  } catch (error) {
    logger.error('Get conversations error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function markAsRead(req: AuthRequest, res: Response): Promise<void> {
  const { userId: senderId } = req.params;
  const receiverId = req.user?.userId;

  try {
    await pool.query(
      'UPDATE messages SET is_read = true WHERE sender_id = $1 AND receiver_id = $2',
      [senderId, receiverId]
    );

    res.json({ message: 'Messages marked as read' });
  } catch (error) {
    logger.error('Mark as read error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function deleteMessage(req: AuthRequest, res: Response): Promise<void> {
  const { messageId } = req.params;
  const userId = req.user?.userId;

  try {
    const messageCheck = await pool.query(
      'SELECT sender_id FROM messages WHERE id = $1',
      [messageId]
    );

    if (messageCheck.rows.length === 0) {
      res.status(404).json({ error: 'Message not found' });
      return;
    }

    if (messageCheck.rows[0].sender_id !== userId) {
      res.status(403).json({ error: 'Not authorized to delete this message' });
      return;
    }

    await pool.query('DELETE FROM messages WHERE id = $1', [messageId]);

    res.json({ message: 'Message deleted successfully' });
  } catch (error) {
    logger.error('Delete message error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
