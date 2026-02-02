# Contributing Guide

## Development Setup

### Prerequisites
- Node.js 18+
- Docker Desktop (for full stack development)
- Git
- Code editor (VS Code recommended)

### Getting Started

1. **Clone the repository**
```bash
git clone <repository-url>
cd project
```

2. **Install dependencies**

Backend:
```bash
cd backend
npm install
```

Frontend:
```bash
cd frontend
npm install
```

3. **Setup environment**
```bash
cp .env.example .env
```

4. **Start development**

Option A: Docker Compose (Recommended)
```bash
docker-compose up
```

Option B: Manual
```bash
# Terminal 1 - Database
docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=password postgres:15

# Terminal 2 - Backend
cd backend
npm run dev

# Terminal 3 - Frontend
cd frontend
npm run dev
```

## Code Style

### TypeScript
- Use strict mode
- No `any` types (use `unknown` if needed)
- Prefer interfaces over types for objects
- Use async/await over promises
- Handle all errors explicitly

### React
- Functional components only
- Use hooks for state management
- Memoize expensive computations
- Keep components small and focused
- Use custom hooks for reusable logic

### Naming Conventions
- Components: PascalCase (`UserProfile.tsx`)
- Files: camelCase (`userService.ts`)
- Variables: camelCase (`userName`)
- Constants: UPPER_SNAKE_CASE (`MAX_FILE_SIZE`)
- Interfaces: PascalCase with `I` prefix optional (`User` or `IUser`)

### File Structure
```
src/
├── components/       # Reusable UI components
├── pages/           # Page components
├── hooks/           # Custom React hooks
├── store/           # State management
├── utils/           # Utility functions
├── types/           # TypeScript types
└── styles/          # Global styles
```

## Git Workflow

### Branch Naming
- Feature: `feature/user-authentication`
- Bug fix: `fix/login-error`
- Hotfix: `hotfix/critical-security-issue`

### Commit Messages
Follow conventional commits:
```
type(scope): description

[optional body]
[optional footer]
```

Types:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation
- `style`: Code style (formatting, no logic change)
- `refactor`: Code refactoring
- `test`: Adding tests
- `chore`: Maintenance tasks

Examples:
```
feat(auth): add JWT refresh token support
fix(posts): resolve duplicate view counting
docs(readme): update installation instructions
```

### Pull Request Process

1. Create a feature branch
2. Make your changes
3. Write/update tests
4. Update documentation
5. Submit PR with description
6. Request review
7. Address feedback
8. Merge when approved

## Testing

### Backend Tests
```bash
cd backend
npm test
npm run test:coverage
```

### Frontend Tests
```bash
cd frontend
npm test
npm run test:coverage
```

### E2E Tests
```bash
npm run test:e2e
```

## API Development

### Creating New Endpoints

1. **Define route** (`backend/src/routes/`)
```typescript
router.post('/endpoint', authenticateToken, validate(schema), controller);
```

2. **Create controller** (`backend/src/controllers/`)
```typescript
export async function controllerName(req: AuthRequest, res: Response): Promise<void> {
  try {
    // Logic here
    res.json({ data });
  } catch (error) {
    logger.error('Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
```

3. **Add validation** (`backend/src/middleware/validation.ts`)
```typescript
export const schema = [
  body('field').isString().notEmpty(),
];
```

4. **Document** - Add to README API section

### Database Queries

Use prepared statements always:
```typescript
// Good
await pool.query('SELECT * FROM users WHERE id = $1', [userId]);

// Bad
await pool.query(`SELECT * FROM users WHERE id = '${userId}'`);
```

## Frontend Development

### Creating New Components

```typescript
import { useState } from 'react';

interface Props {
  title: string;
  onSubmit: (data: string) => void;
}

export default function MyComponent({ title, onSubmit }: Props) {
  const [value, setValue] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(value);
  };

  return (
    <form onSubmit={handleSubmit}>
      <h2>{title}</h2>
      <input 
        value={value} 
        onChange={(e) => setValue(e.target.value)} 
      />
      <button type="submit">Submit</button>
    </form>
  );
}
```

### State Management

Use Zustand for global state:

```typescript
import { create } from 'zustand';

interface State {
  data: string[];
  addData: (item: string) => void;
}

export const useStore = create<State>((set) => ({
  data: [],
  addData: (item) => set((state) => ({ 
    data: [...state.data, item] 
  })),
}));
```

### API Calls

```typescript
import api from '../utils/api';

const fetchData = async () => {
  try {
    const response = await api.get('/endpoint');
    return response.data;
  } catch (error) {
    console.error('Error fetching data:', error);
    throw error;
  }
};
```

## Security Guidelines

### Authentication
- Always use JWT tokens
- Never store passwords in plain text
- Validate tokens on every request
- Implement refresh token rotation

### Input Validation
- Validate all user inputs
- Sanitize data before storage
- Use parameterized queries
- Implement rate limiting

### File Uploads
- Validate file types
- Limit file sizes
- Compress images
- Store securely

### API Security
- Use HTTPS in production
- Implement CORS properly
- Add rate limiting
- Log security events

## Performance Guidelines

### Backend
- Use connection pooling
- Add database indexes
- Cache frequent queries
- Implement pagination
- Use async/await properly

### Frontend
- Lazy load components
- Memoize expensive computations
- Optimize images
- Use React.memo for pure components
- Implement virtual scrolling for long lists

### Database
- Create proper indexes
- Use EXPLAIN ANALYZE
- Avoid N+1 queries
- Regular VACUUM ANALYZE

## Documentation

### Code Comments
- Explain WHY, not WHAT
- Document complex algorithms
- Add JSDoc for functions
- Keep comments up to date

### API Documentation
- Document all endpoints
- Include request/response examples
- Document error codes
- Keep API docs in README

## Debugging

### Backend
```bash
# View logs
docker-compose logs -f backend

# Connect to database
docker exec -it twitter_postgres psql -U admin -d twitter_clone

# Check server health
curl http://localhost:5000/health
```

### Frontend
- Use React DevTools
- Use browser debugger
- Check Network tab
- Monitor console errors

### Common Issues

**Database connection failed**
- Check PostgreSQL is running
- Verify credentials in .env
- Check network connectivity

**CORS errors**
- Verify FRONTEND_URL in .env
- Check CORS configuration
- Ensure backend is running

**Build errors**
- Clear node_modules and reinstall
- Check TypeScript errors
- Verify dependencies versions

## Release Process

1. Update version in package.json
2. Update CHANGELOG.md
3. Create release branch
4. Run all tests
5. Build for production
6. Create git tag
7. Deploy to staging
8. Test on staging
9. Deploy to production
10. Monitor for issues

## Getting Help

- Check existing issues on GitHub
- Read documentation
- Ask in discussions
- Contact maintainers

## Code of Conduct

- Be respectful and inclusive
- Provide constructive feedback
- Help others learn
- Follow project guidelines
- Report security issues privately

Thank you for contributing!
