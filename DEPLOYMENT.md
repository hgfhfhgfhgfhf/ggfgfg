# Production Deployment Guide

## Production Environment Setup

### Prerequisites
- Ubuntu Server 20.04+ or similar Linux distribution
- Domain name pointed to your server
- SSL certificate (Let's Encrypt recommended)
- Minimum 2GB RAM, 2 CPU cores
- Docker and Docker Compose installed

## Deployment Steps

### 1. Server Preparation

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Verify installation
docker --version
docker-compose --version
```

### 2. Clone and Configure

```bash
# Clone repository
git clone <your-repo-url>
cd project

# Create production environment file
cp .env.example .env
nano .env
```

**Important Production Settings:**

```env
NODE_ENV=production

# Use strong random strings (generate with: openssl rand -base64 32)
JWT_SECRET=<generate-strong-secret>
JWT_REFRESH_SECRET=<generate-strong-secret>

# Secure database password
POSTGRES_PASSWORD=<strong-database-password>

# Admin credentials
ADMIN_EMAIL=admin@yourdomain.com
ADMIN_PASSWORD=<strong-admin-password>

# Frontend URL
FRONTEND_URL=https://yourdomain.com
REACT_APP_API_URL=https://yourdomain.com
```

### 3. SSL Certificate Setup (Let's Encrypt)

```bash
# Install Certbot
sudo apt install certbot

# Generate certificate
sudo certbot certonly --standalone -d yourdomain.com -d www.yourdomain.com

# Certificates will be at:
# /etc/letsencrypt/live/yourdomain.com/fullchain.pem
# /etc/letsencrypt/live/yourdomain.com/privkey.pem
```

### 4. Nginx Configuration

Create `nginx/nginx.conf`:

```nginx
events {
    worker_connections 1024;
}

http {
    upstream backend {
        server backend:5000;
    }

    upstream frontend {
        server frontend:80;
    }

    server {
        listen 80;
        server_name yourdomain.com www.yourdomain.com;
        return 301 https://$server_name$request_uri;
    }

    server {
        listen 443 ssl http2;
        server_name yourdomain.com www.yourdomain.com;

        ssl_certificate /etc/nginx/ssl/fullchain.pem;
        ssl_certificate_key /etc/nginx/ssl/privkey.pem;
        ssl_protocols TLSv1.2 TLSv1.3;
        ssl_ciphers HIGH:!aNULL:!MD5;
        ssl_prefer_server_ciphers on;

        client_max_body_size 10M;

        location / {
            proxy_pass http://frontend;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_cache_bypass $http_upgrade;
        }

        location /api {
            proxy_pass http://backend;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            proxy_cache_bypass $http_upgrade;
        }

        location /uploads {
            alias /app/uploads;
            expires 30d;
            add_header Cache-Control "public, immutable";
        }

        gzip on;
        gzip_vary on;
        gzip_min_length 1024;
        gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/json;
    }
}
```

### 5. Copy SSL Certificates

```bash
mkdir -p nginx/ssl
sudo cp /etc/letsencrypt/live/yourdomain.com/fullchain.pem nginx/ssl/
sudo cp /etc/letsencrypt/live/yourdomain.com/privkey.pem nginx/ssl/
sudo chown -R $USER:$USER nginx/ssl
```

### 6. Deploy Application

```bash
# Build and start in production mode
docker-compose -f docker-compose.prod.yml up -d --build

# Check status
docker-compose -f docker-compose.prod.yml ps

# View logs
docker-compose -f docker-compose.prod.yml logs -f
```

### 7. Verify Deployment

1. Visit https://yourdomain.com
2. Register a test user
3. Login as admin
4. Check admin panel

## Monitoring and Maintenance

### View Logs

```bash
# All services
docker-compose -f docker-compose.prod.yml logs -f

# Specific service
docker-compose -f docker-compose.prod.yml logs -f backend
docker-compose -f docker-compose.prod.yml logs -f postgres
```

### Backup Database

```bash
# Create backup
docker exec twitter_postgres_prod pg_dump -U admin twitter_clone > backup_$(date +%Y%m%d).sql

# Restore backup
docker exec -i twitter_postgres_prod psql -U admin twitter_clone < backup_20240101.sql
```

### Update Application

```bash
# Pull latest changes
git pull

# Rebuild and restart
docker-compose -f docker-compose.prod.yml down
docker-compose -f docker-compose.prod.yml up -d --build
```

### SSL Certificate Renewal

```bash
# Renew certificate
sudo certbot renew

# Copy new certificates
sudo cp /etc/letsencrypt/live/yourdomain.com/fullchain.pem nginx/ssl/
sudo cp /etc/letsencrypt/live/yourdomain.com/privkey.pem nginx/ssl/

# Restart nginx
docker-compose -f docker-compose.prod.yml restart nginx
```

### Automated Certificate Renewal

Add to crontab:
```bash
sudo crontab -e
```

Add line:
```
0 0 1 * * certbot renew && cp /etc/letsencrypt/live/yourdomain.com/*.pem /path/to/project/nginx/ssl/ && docker-compose -f /path/to/project/docker-compose.prod.yml restart nginx
```

## Security Hardening

### 1. Firewall Setup

```bash
# Enable UFW
sudo ufw enable

# Allow SSH, HTTP, HTTPS
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Check status
sudo ufw status
```

### 2. Fail2ban (Protect against brute force)

```bash
# Install
sudo apt install fail2ban

# Configure
sudo cp /etc/fail2ban/jail.conf /etc/fail2ban/jail.local
sudo nano /etc/fail2ban/jail.local

# Start
sudo systemctl start fail2ban
sudo systemctl enable fail2ban
```

### 3. Regular Updates

```bash
# System updates
sudo apt update && sudo apt upgrade -y

# Docker images
docker-compose -f docker-compose.prod.yml pull
docker-compose -f docker-compose.prod.yml up -d --build
```

### 4. Database Security

```bash
# Change PostgreSQL password regularly
docker exec -it twitter_postgres_prod psql -U admin -d twitter_clone
ALTER USER admin WITH PASSWORD 'new_secure_password';
\q

# Update .env file with new password
nano .env
docker-compose -f docker-compose.prod.yml restart backend
```

## Performance Optimization

### 1. Database Optimization

```sql
-- Connect to database
docker exec -it twitter_postgres_prod psql -U admin -d twitter_clone

-- Analyze and vacuum
VACUUM ANALYZE;

-- Check index usage
SELECT schemaname, tablename, indexname, idx_scan
FROM pg_stat_user_indexes
ORDER BY idx_scan;
```

### 2. Monitoring

Install monitoring tools:

```bash
# Docker stats
docker stats

# Install ctop for better monitoring
sudo wget https://github.com/bcicen/ctop/releases/download/v0.7.7/ctop-0.7.7-linux-amd64 -O /usr/local/bin/ctop
sudo chmod +x /usr/local/bin/ctop
ctop
```

### 3. Log Rotation

Create `/etc/logrotate.d/docker-twitter`:

```
/var/lib/docker/containers/*/*.log {
    rotate 7
    daily
    compress
    missingok
    delaycompress
    copytruncate
}
```

## Troubleshooting

### Check Service Status

```bash
docker-compose -f docker-compose.prod.yml ps
docker-compose -f docker-compose.prod.yml logs backend
```

### Database Connection Issues

```bash
# Check PostgreSQL
docker exec twitter_postgres_prod pg_isready -U admin

# Restart PostgreSQL
docker-compose -f docker-compose.prod.yml restart postgres
```

### High Memory Usage

```bash
# Check memory
free -h

# Restart services
docker-compose -f docker-compose.prod.yml restart
```

### Nginx Issues

```bash
# Check nginx config
docker exec twitter_nginx_prod nginx -t

# Restart nginx
docker-compose -f docker-compose.prod.yml restart nginx
```

## Rollback Procedure

```bash
# Stop current version
docker-compose -f docker-compose.prod.yml down

# Restore from backup
docker exec -i twitter_postgres_prod psql -U admin twitter_clone < backup_YYYYMMDD.sql

# Checkout previous version
git checkout <previous-commit>

# Rebuild and start
docker-compose -f docker-compose.prod.yml up -d --build
```

## Support

For production issues:
1. Check logs: `docker-compose -f docker-compose.prod.yml logs -f`
2. Check service status: `docker-compose -f docker-compose.prod.yml ps`
3. Verify environment variables in `.env`
4. Check firewall rules: `sudo ufw status`
5. Verify SSL certificates are valid
