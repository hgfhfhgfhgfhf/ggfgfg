import { Router } from 'express';
import {
  sendMessage,
  getConversation,
  getConversations,
  markAsRead,
  deleteMessage,
} from '../controllers/messageController';
import { authenticateToken } from '../middleware/auth';
import { validate, messageValidation } from '../middleware/validation';
import { upload } from '../utils/fileUpload';
import { uploadLimiter } from '../middleware/rateLimiter';

const router = Router();

router.post(
  '/',
  authenticateToken,
  uploadLimiter,
  upload.fields([
    { name: 'media', maxCount: 1 },
    { name: 'audio', maxCount: 1 },
  ]),
  validate(messageValidation),
  sendMessage
);

router.get('/', authenticateToken, getConversations);
router.get('/:userId', authenticateToken, getConversation);
router.put('/:userId/read', authenticateToken, markAsRead);
router.delete('/:messageId', authenticateToken, deleteMessage);

export default router;
