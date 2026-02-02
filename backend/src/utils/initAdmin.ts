import pool from '../config/database';
import bcrypt from 'bcrypt';
import logger from '../config/logger';

export async function initializeAdmin(): Promise<void> {
  try {
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@example.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

    const existingAdmin = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [adminEmail]
    );

    if (existingAdmin.rows.length === 0) {
      const hashedPassword = await bcrypt.hash(adminPassword, 12);
      
      await pool.query(
        `INSERT INTO users (username, email, password_hash, display_name, is_admin, created_at)
         VALUES ($1, $2, $3, $4, $5, NOW())`,
        ['admin', adminEmail, hashedPassword, 'Administrator', true]
      );

      logger.info('Admin user created successfully');
    } else {
      logger.info('Admin user already exists');
    }
  } catch (error) {
    logger.error('Error initializing admin user:', error);
  }
}
