# Windows Setup Guide

## Prerequisites

1. **Docker Desktop for Windows**
   - Download from: https://www.docker.com/products/docker-desktop
   - Install and restart your computer
   - Make sure WSL 2 is enabled

2. **Git for Windows** (optional, for cloning)
   - Download from: https://git-scm.com/download/win

## Installation Steps

### Step 1: Download Project

Option A: Using Git
```cmd
git clone <repository-url>
cd project
```

Option B: Download ZIP
- Download and extract the project ZIP file
- Open Command Prompt or PowerShell in the project folder

### Step 2: Create Environment File

Copy `.env.example` to `.env`:
```cmd
copy .env.example .env
```

Edit `.env` file with Notepad:
```cmd
notepad .env
```

**Important: Change these values for security:**
```env
JWT_SECRET=your_random_secure_string_here
JWT_REFRESH_SECRET=another_random_secure_string_here
ADMIN_PASSWORD=your_secure_admin_password
POSTGRES_PASSWORD=your_secure_database_password
```

### Step 3: Start Docker Desktop

1. Open Docker Desktop from Start Menu
2. Wait until Docker is running (green icon in system tray)
3. Make sure "Use WSL 2 based engine" is enabled in Docker Desktop settings

### Step 4: Build and Start Application

Open PowerShell or Command Prompt in project directory:

```cmd
docker-compose up --build
```

**First time setup will take 5-10 minutes** to download images and build.

### Step 5: Access Application

Once you see "Server running on port 5000":

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000
- **Health Check**: http://localhost:5000/health

### Step 6: Create First User

1. Open http://localhost:3000
2. Click "Register"
3. Create your account

### Step 7: Access Admin Panel

Login with admin credentials from `.env`:
- Email: admin@example.com (or your custom email)
- Password: your_secure_admin_password

Go to http://localhost:3000/admin

## Troubleshooting

### Docker Desktop Not Starting

**Solution 1: Enable Hyper-V**
1. Open Control Panel > Programs > Turn Windows features on or off
2. Enable "Hyper-V" and "Windows Subsystem for Linux"
3. Restart computer

**Solution 2: Install WSL 2**
Open PowerShell as Administrator:
```powershell
wsl --install
wsl --set-default-version 2
```
Restart computer.

### Port Already in Use

If ports 3000 or 5000 are already used:

**Find process using port:**
```cmd
netstat -ano | findstr :3000
netstat -ano | findstr :5000
```

**Kill process:**
```cmd
taskkill /PID <process_id> /F
```

Or change ports in `docker-compose.yml`:
```yaml
ports:
  - "3001:3000"  # Change 3000 to 3001
  - "5001:5000"  # Change 5000 to 5001
```

### Docker Compose Command Not Found

Make sure Docker Desktop is running. If issue persists:

1. Restart Docker Desktop
2. Try: `docker compose up` (without hyphen)
3. Reinstall Docker Desktop

### Cannot Connect to Database

**Solution 1: Restart containers**
```cmd
docker-compose down
docker-compose up --build
```

**Solution 2: Remove volumes and restart**
```cmd
docker-compose down -v
docker-compose up --build
```

### Slow Performance

**Improve Docker performance:**
1. Open Docker Desktop Settings
2. Go to Resources
3. Increase CPU and Memory allocation
4. Recommended: 4 CPU, 4GB RAM

### "Access Denied" Errors

Run Command Prompt or PowerShell as Administrator:
1. Right-click on app
2. Select "Run as administrator"

### File Permission Issues

If you get permission errors with uploads:
```cmd
mkdir backend\uploads
mkdir backend\uploads\avatars
mkdir backend\uploads\posts
mkdir backend\uploads\audio
```

## Stopping the Application

### Stop containers (data preserved):
```cmd
docker-compose down
```

### Stop and remove all data:
```cmd
docker-compose down -v
```

### Stop specific container:
```cmd
docker-compose stop backend
docker-compose stop frontend
docker-compose stop postgres
```

## Viewing Logs

### All logs:
```cmd
docker-compose logs -f
```

### Specific service:
```cmd
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f postgres
```

## Updating Application

### Pull latest changes:
```cmd
git pull
docker-compose down
docker-compose up --build
```

### Rebuild from scratch:
```cmd
docker-compose down -v
docker-compose build --no-cache
docker-compose up
```

## Development Mode (Without Docker)

If you prefer to run without Docker:

### 1. Install Node.js
Download from: https://nodejs.org/ (LTS version)

### 2. Install PostgreSQL
Download from: https://www.postgresql.org/download/windows/

Create database:
```sql
CREATE DATABASE twitter_clone;
```

### 3. Backend Setup
```cmd
cd backend
npm install
npm run dev
```

### 4. Frontend Setup (new terminal)
```cmd
cd frontend
npm install
npm run dev
```

## Performance Tips

1. **Use SSD** - Store project on SSD for better performance
2. **Close unused applications** - Free up RAM
3. **Increase Docker resources** - Settings > Resources
4. **Use Docker Desktop WSL 2** - Better performance than Hyper-V

## Common Issues

### "ENOSPC: System limit for number of file watchers reached"

Increase file watchers:
```cmd
wsl -d docker-desktop
sysctl fs.inotify.max_user_watches=524288
```

### "Cannot find module" errors

Delete node_modules and reinstall:
```cmd
docker-compose down
docker-compose up --build
```

### Database connection timeout

Check PostgreSQL is running:
```cmd
docker-compose ps
```

If postgres shows "unhealthy", restart:
```cmd
docker-compose restart postgres
```

## Additional Resources

- Docker Desktop Documentation: https://docs.docker.com/desktop/windows/
- WSL 2 Documentation: https://docs.microsoft.com/en-us/windows/wsl/
- Node.js Documentation: https://nodejs.org/docs/

## Need Help?

1. Check Docker Desktop is running (green icon)
2. Check all containers are running: `docker-compose ps`
3. Check logs: `docker-compose logs -f`
4. Restart Docker Desktop
5. Restart computer if issues persist

For more help, create an issue on GitHub.
