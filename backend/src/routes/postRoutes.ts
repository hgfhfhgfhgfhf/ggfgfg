import { Router } from 'express';
import {
  createPost,
  getPosts,
  getPostById,
  updatePost,
  deletePost,
  getUserPosts,
  recordView,
} from '../controllers/postController';
import { toggleLike, getPostLikes } from '../controllers/likeController';
import { createComment, getComments, deleteComment } from '../controllers/commentController';
import { authenticateToken } from '../middleware/auth';
import { validate, postValidation, commentValidation } from '../middleware/validation';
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
  validate(postValidation),
  createPost
);

router.get('/', getPosts);
router.get('/:id', getPostById);
router.put('/:id', authenticateToken, validate(postValidation), updatePost);
router.delete('/:id', authenticateToken, deletePost);
router.get('/user/:username', getUserPosts);
router.post('/:id/view', authenticateToken, recordView);

router.post('/:postId/like', authenticateToken, toggleLike);
router.get('/:postId/likes', getPostLikes);

router.post('/:postId/comments', authenticateToken, validate(commentValidation), createComment);
router.get('/:postId/comments', getComments);
router.delete('/comments/:commentId', authenticateToken, deleteComment);

export default router;
