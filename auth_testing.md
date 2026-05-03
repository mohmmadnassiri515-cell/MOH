# Auth Testing Playbook - Rawnaq Beauty

## Test Credentials
- **Admin:** admin@rawnaq.com / admin123 (role: admin)
- **Test User:** Register any new account via /api/auth/register

## Endpoints
- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/logout
- GET /api/auth/me
- POST /api/auth/refresh

## Testing Steps

### Step 1: MongoDB Verification
```
mongosh
use rawnaq_beauty
db.users.find({role: "admin"}).pretty()
```
Verify bcrypt hash starts with `$2b$`.

### Step 2: API Testing
```
# Admin login
curl -c cookies.txt -X POST http://localhost:8001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@rawnaq.com","password":"admin123"}'

# Get current user
curl -b cookies.txt http://localhost:8001/api/auth/me
```

### Step 3: Frontend Flow
- Register new account with email/password
- Login with admin@rawnaq.com
- Verify token stored in AsyncStorage
- Verify `/api/auth/me` returns user object on app reload
