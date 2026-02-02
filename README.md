# Social Network - Twitter Clone

Full-featured Twitter-like social network built with React, TypeScript, Node.js, Express, and PostgreSQL.

## Features

### Frontend
- News feed with posts (text, images, audio)
- Post creation, editing, deletion
- Likes, comments, views system
- User profiles with customization
- Real-time search (users and posts)
- Direct messaging with media support
- Dark theme with glassmorphism design
- Fully responsive mobile design
- Lazy loading and optimized images

### Backend
- JWT authentication with refresh tokens
- Secure password hashing with bcrypt
- CRUD operations for posts
- Comment and like system
- Direct messaging
- User profile management
- Full-text search
- View tracking with deduplication
- Input validation and sanitization
- SQL injection protection
- CORS configuration
- Rate limiting
- Admin logging

### Admin Panel
- Analytics dashboard
  - Total users, posts, visits
  - Online users count
  - Activity graphs
- User management
  - View all users
  - Block/unblock accounts
  - Delete accounts
- Content moderation
  - View all posts
  - Delete posts
- Admin action logging

## Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS, Vite
- **Backend**: Node.js, Express, TypeScript
- **Database**: PostgreSQL
- **Security**: bcrypt, JWT, Helmet
- **Deployment**: Docker, Docker Compose

## Prerequisites

### Option 1: Docker (Recommended)
- Docker Desktop (Windows/Mac) or Docker Engine (Linux)
- Docker Compose

### Option 2: Manual Installation
- Node.js 18+
- PostgreSQL 15+
- npm or yarn

## Quick Start with Docker

### 1. Clone and Setup

```bash
git clone <repository-url>
cd project
```

### 2. Create Environment File

```bash
cp .env.example .env
```

Edit `.env` and set secure values:

```env
JWT_SECRET=your_super_secure_random_string_here
JWT_REFRESH_SECRET=another_super_secure_random_string_here
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=secure_admin_password
POSTGRES_PASSWORD=secure_database_password
```

### 3. Start with Docker Compose

**Windows (PowerShell/CMD):**
```cmd
docker-compose up --build
```

**Linux/Mac:**
```bash
docker-compose up --build
```

### 4. Access the Application

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- Health Check: http://localhost:5000/health

### 5. Admin Access

Login with credentials from `.env`:
- Email: admin@example.com
- Password: secure_admin_password

### 6. Stop the Application

```bash
docker-compose down
```

To remove all data:
```bash
docker-compose down -v
```

## Manual Installation

### 1. Database Setup

Install PostgreSQL and create database:

```sql
CREATE DATABASE twitter_clone;
CREATE USER admin WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE twitter_clone TO admin;
```

Run initialization script:
```bash
psql -U admin -d twitter_clone -f backend/init.sql
```

### 2. Backend Setup

```bash
cd backend
npm install
cp ../.env.example ../.env
```

Edit `.env` with your database credentials.

Start backend:
```bash
npm run dev
```

Production build:
```bash
npm run build
npm start
```

### 3. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
```

Edit `.env`:
```env
VITE_API_URL=http://localhost:5000
```

Start frontend:
```bash
npm run dev
```

Production build:
```bash
npm run build
npm run preview
```

## Ubuntu Server Deployment

### Using Docker

```bash
# Install Docker
sudo apt update
sudo apt install docker.io docker-compose
sudo systemctl start docker
sudo systemctl enable docker

# Clone and deploy
git clone <repository-url>
cd project
cp .env.example .env
nano .env  # Edit with secure values

# Start services
sudo docker-compose up -d

# View logs
sudo docker-compose logs -f

# Stop services
sudo docker-compose down
```

### Manual Deployment with systemd

1. Install dependencies:
```bash
sudo apt update
sudo apt install nodejs npm postgresql nginx
```

2. Setup PostgreSQL:
```bash
sudo -u postgres psql
CREATE DATABASE twitter_clone;
CREATE USER admin WITH PASSWORD 'secure_password';
GRANT ALL PRIVILEGES ON DATABASE twitter_clone TO admin;
\q

sudo -u postgres psql -d twitter_clone -f backend/init.sql
```

3. Build backend:
```bash
cd backend
npm install
npm run build
```

4. Create systemd service `/etc/systemd/system/twitter-backend.service`:
```ini
[Unit]
Description=Twitter Clone Backend
After=network.target postgresql.service

[Service]
Type=simple
User=www-data
WorkingDirectory=/path/to/project/backend
Environment="NODE_ENV=production"
Environment="PORT=5000"
EnvironmentFile=/path/to/project/.env
ExecStart=/usr/bin/node dist/server.js
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

5. Build frontend:
```bash
cd frontend
npm install
npm run build
```

6. Configure Nginx `/etc/nginx/sites-available/twitter-clone`:
```nginx
server {
    listen 80;
    server_name your-domain.com;

    root /path/to/project/frontend/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    location /uploads {
        proxy_pass http://localhost:5000;
    }
}
```

7. Start services:
```bash
sudo systemctl enable twitter-backend
sudo systemctl start twitter-backend
sudo ln -s /etc/nginx/sites-available/twitter-clone /etc/nginx/sites-enabled/
sudo systemctl restart nginx
```

## API Documentation

### Authentication

- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Get current user

### Posts

- `GET /api/posts` - Get all posts
- `GET /api/posts/:id` - Get post by ID
- `POST /api/posts` - Create post (with media/audio)
- `PUT /api/posts/:id` - Update post
- `DELETE /api/posts/:id` - Delete post
- `POST /api/posts/:id/view` - Record view
- `POST /api/posts/:postId/like` - Toggle like
- `GET /api/posts/:postId/likes` - Get post likes

### Comments

- `GET /api/posts/:postId/comments` - Get comments
- `POST /api/posts/:postId/comments` - Create comment
- `DELETE /api/posts/comments/:commentId` - Delete comment

### Users

- `GET /api/users/:username` - Get user profile
- `PUT /api/users/profile` - Update profile
- `GET /api/users/search` - Search users

### Messages

- `GET /api/messages` - Get conversations
- `GET /api/messages/:userId` - Get conversation with user
- `POST /api/messages` - Send message
- `PUT /api/messages/:userId/read` - Mark as read
- `DELETE /api/messages/:messageId` - Delete message

### Search

- `GET /api/search?q=query&type=all` - Search users and posts

### Admin (Requires admin role)

- `GET /api/admin/analytics` - Get analytics
- `GET /api/admin/users` - Get all users
- `GET /api/admin/posts` - Get all posts
- `PUT /api/admin/users/:userId/block` - Block user
- `PUT /api/admin/users/:userId/unblock` - Unblock user
- `DELETE /api/admin/users/:userId` - Delete user
- `DELETE /api/admin/posts/:postId` - Delete post
- `GET /api/admin/logs` - Get admin logs

## Security Features

- Password hashing with bcrypt (12 rounds)
- JWT access tokens (1 hour expiration)
- JWT refresh tokens (7 days expiration)
- HTTPS ready
- SQL injection protection (prepared statements)
- CORS configuration
- Rate limiting (100 req/15min general, 5 req/15min auth)
- Input validation and sanitization
- XSS protection
- Helmet security headers
- File upload validation
- Session management

## Development

### Backend Development

```bash
cd backend
npm run dev
```

### Frontend Development

```bash
cd frontend
npm run dev
```

### Database Migrations

To reset database:
```bash
docker-compose down -v
docker-compose up --build
```

## Troubleshooting

### Docker Issues

**Port already in use:**
```bash
# Stop conflicting services
sudo lsof -i :5000
sudo lsof -i :3000
# Kill process or change ports in docker-compose.yml
```

**Permission denied:**
```bash
sudo chmod -R 755 backend/uploads
sudo chown -R $USER:$USER backend/uploads
```

### Database Connection Issues

Check PostgreSQL is running:
```bash
docker-compose ps
docker-compose logs postgres
```

### Frontend Not Loading

Clear browser cache and rebuild:
```bash
cd frontend
rm -rf node_modules dist
npm install
npm run build
```

## Performance Optimization

- Images compressed automatically (max 1200px, 85% quality)
- Lazy loading for posts
- Database indexes on frequently queried fields
- Connection pooling (max 20 connections)
- Gzip compression enabled
- Static file caching

## License

MIT License

## Support

For issues and questions, please open an issue on GitHub.
