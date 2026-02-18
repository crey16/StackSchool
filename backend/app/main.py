import logging
import time

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.routes import auth, content, daily, friends, health, progress, recommendations, scenarios, stats

app = FastAPI(title="Poker Duolingo API", version="0.4.0")
logger = logging.getLogger("app.perf")

# CORS — allow browser, Expo dev client, and LAN access
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:8081",
        "http://localhost:19006",
        "http://localhost:19000",
        "*",  # Phase 1: permissive for LAN testing; tighten in production
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(auth.router)
app.include_router(content.router)
app.include_router(progress.router)
app.include_router(scenarios.router)
app.include_router(recommendations.router)
app.include_router(stats.router)
app.include_router(daily.router)
app.include_router(friends.router)


@app.middleware("http")
async def measure_request_time(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    duration_ms = (time.perf_counter() - start) * 1000
    response.headers["X-Process-Time-ms"] = f"{duration_ms:.2f}"
    logger.info(
        "method=%s path=%s status=%s duration_ms=%.2f",
        request.method,
        request.url.path,
        response.status_code,
        duration_ms,
    )
    return response
