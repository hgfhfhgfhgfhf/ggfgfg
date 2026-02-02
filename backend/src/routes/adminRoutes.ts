import { Router } from 'express';
import {
  getAnalytics,
  getAllUsers,
  getAllPosts,
  blockUser,
  unblockUser,
  deleteUser,
  getAdminLogs,
  deletePostAsAdmin,
} from '../controllers/adminController';
import { authenticateToken, requireAdmin } from '../middleware/auth';

const router = Router();

router.use(authenticateToken, requireAdmin);

router.get('/analytics', getAnalytics);
router.get('/users', getAllUsers);
router.get('/posts', getAllPosts);
router.put('/users/:userId/block', blockUser);
router.put('/users/:userId/unblock', unblockUser);
router.delete('/users/:userId', deleteUser);
router.delete('/posts/:postId', deletePostAsAdmin);
router.get('/logs', getAdminLogs);

export default router;
