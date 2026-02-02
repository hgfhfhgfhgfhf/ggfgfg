import { Router } from 'express';
import {
  getUserProfile,
  updateProfile,
  searchUsers,
} from '../controllers/userController';
import { authenticateToken } from '../middleware/auth';
import { validate, profileUpdateValidation } from '../middleware/validation';
import { upload } from '../utils/fileUpload';
import { uploadLimiter } from '../middleware/rateLimiter';

const router = Router();

router.get('/search', searchUsers);
router.get('/:username', getUserProfile);

router.put(
  '/profile',
  authenticateToken,
  uploadLimiter,
  upload.fields([
    { name: 'avatar', maxCount: 1 },
    { name: 'cover', maxCount: 1 },
  ]),
  validate(profileUpdateValidation),
  updateProfile
);

export default router;
