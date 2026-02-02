FROM node:18-alpine

WORKDIR /app

RUN apk add --no-cache python3 make g++

COPY package*.json ./

RUN npm ci --only=production && npm cache clean --force

COPY tsconfig.json ./
COPY src ./src

RUN npm install -g typescript && npm run build

RUN mkdir -p /app/uploads/avatars /app/uploads/posts /app/uploads/audio /app/logs

EXPOSE 5000

CMD ["npm", "start"]
