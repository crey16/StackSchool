# StackSchool

A Duolingo-style poker training app built with FastAPI + Expo React Native.

---

## Database Setup (Docker)

PostgreSQL runs in Docker. A `docker-compose.yml` is provided in the project root.

### Start the database

```bash
docker compose up -d
```

### Stop the database

```bash
docker compose down
```

### Reset the database (wipe all data)

```bash
docker compose down -v
```

---

## Backend Setup

```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Run migrations
alembic upgrade head

# Seed content (optional)
python seed.py

# Start API server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Environment variables

Copy `.env.example` to `.env` and update as needed:

```
DATABASE_URL=postgresql://poker:poker@localhost:5432/poker_duolingo
JWT_SECRET=dev-secret-change-in-production-abc123xyz
JWT_ALG=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
REFRESH_TOKEN_EXPIRE_DAYS=7
CONTENT_VERSION=1
```

> **Note:** The `docker-compose.yml` uses `POSTGRES_USER=poker` and `POSTGRES_PASSWORD=poker`.
> Ensure your `DATABASE_URL` matches these credentials.

---

## Mobile Setup

```bash
cd mobile
npm install

# Set your machine's LAN IP in mobile/.env
echo "EXPO_PUBLIC_API_BASE_URL=http://<YOUR_LAN_IP>:8000" > .env

# Start Expo dev server
npx expo start
```

---

## API Docs

Once the backend is running, visit:

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc
