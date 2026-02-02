# Quick Start Guide

Get the Twitter Clone up and running in 5 minutes!

## Prerequisites

- Docker Desktop (Windows/Mac) or Docker + Docker Compose (Linux)
- Git (optional, for cloning)

## Installation

### 1. Get the Code

```bash
# Clone repository
git clone <repository-url>
cd project

# OR download and extract ZIP file
```

### 2. Configure Environment

```bash
# Create .env file
cp .env.example .env

# Edit with your values (optional for quick start)
nano .env  # or use any text editor
```

**For quick testing, the default .env.example values will work!**

### 3. Start Application

**Linux/Mac:**
```bash
./start.sh
```

**Windows (PowerShell):**
```powershell
docker-compose up --build
```

**Manual:**
```bash
docker-compose up --build
```

### 4. Access Application

Wait 2-3 minutes for first build, then open:

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000

### 5. Create Account

1. Click "Register" on login page
2. Enter:
   - Username: yourname
   - Email: your@email.com
   - Password: password123 (min 6 chars)
3. Click "Register"

### 6. Access Admin Panel

Login with admin credentials:
- Email: admin@example.com
- Password: admin123

Then visit: http://localhost:3000/admin

## What's Next?

### Create Your First Post

1. Click the text area "What's happening?"
2. Type your message
3. (Optional) Click image icon to add photo
4. (Optional) Click mic icon to add audio
5. Click "Post"

### Explore Features

- **Like** posts by clicking heart icon
- **Comment** on posts
- **Search** users and posts (search icon)
- **Send Messages** (messages icon)
- **Edit Profile** (profile icon → Edit Profile)
- **Admin Panel** (admin users only)

### Mobile View

Open http://localhost:3000 on your phone's browser (use your computer's IP address)

## Stopping Application

**Linux/Mac:**
```bash
./stop.sh
```

**Windows/Manual:**
```bash
docker-compose down
```

**Remove all data:**
```bash
docker-compose down -v
```

## Troubleshooting

### Port Already in Use

Change ports in `docker-compose.yml`:
```yaml
ports:
  - "3001:3000"  # Frontend
  - "5001:5000"  # Backend
```

### Docker Not Running

**Windows:**
1. Start Docker Desktop
2. Wait for green "Docker is running" message

**Linux:**
```bash
sudo systemctl start docker
```

### Can't Connect to Database

Restart containers:
```bash
docker-compose down
docker-compose up --build
```

### Build Errors

Clear everything and rebuild:
```bash
docker-compose down -v
docker system prune -af
docker-compose up --build
```

## Common Commands

```bash
# View logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f backend
docker-compose logs -f frontend

# Restart services
docker-compose restart

# Stop services
docker-compose down

# Remove volumes (delete all data)
docker-compose down -v

# Check status
docker-compose ps

# Connect to database
docker exec -it twitter_postgres psql -U admin -d twitter_clone
```

## Next Steps

- Read [README.md](README.md) for full documentation
- Check [WINDOWS_SETUP.md](WINDOWS_SETUP.md) for Windows-specific help
- See [DEPLOYMENT.md](DEPLOYMENT.md) for production deployment
- Read [CONTRIBUTING.md](CONTRIBUTING.md) to contribute

## Features Available

- Post creation with images and audio
- Like and comment on posts
- Direct messaging
- User profiles with customization
- Search functionality
- View tracking
- Admin panel with analytics
- Dark theme with glassmorphism
- Fully responsive design

## Need Help?

1. Check logs: `docker-compose logs -f`
2. Check Docker is running: `docker ps`
3. Restart: `docker-compose restart`
4. Read full docs: [README.md](README.md)

## Production Deployment

For production deployment:
1. Edit `.env` with secure values
2. Use `docker-compose -f docker-compose.prod.yml up -d`
3. Setup SSL certificate
4. Configure domain name
5. See [DEPLOYMENT.md](DEPLOYMENT.md) for details

Enjoy your Twitter Clone!
