import { Router } from 'express';
import authRoutes from './authRoutes';
import postRoutes from './postRoutes';
import userRoutes from './userRoutes';
import messageRoutes from './messageRoutes';
import searchRoutes from './searchRoutes';
import adminRoutes from './adminRoutes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/posts', postRoutes);
router.use('/users', userRoutes);
router.use('/messages', messageRoutes);
router.use('/search', searchRoutes);
router.use('/admin', adminRoutes);

export default router;
