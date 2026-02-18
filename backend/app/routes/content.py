from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import Lesson, Module, Scenario
from app.schemas import ContentVersion, LessonOut, ModuleOut, ScenarioOut

router = APIRouter(prefix="/content", tags=["content"])


@router.get("/version", response_model=ContentVersion)
def content_version():
    return ContentVersion(content_version=settings.CONTENT_VERSION)


@router.get("/modules", response_model=list[ModuleOut])
def list_modules(db: Session = Depends(get_db)):
    return (
        db.query(Module)
        .filter(Module.is_active.is_(True))
        .order_by(Module.order_index)
        .all()
    )


@router.get("/lessons", response_model=list[LessonOut])
def list_lessons(module_id: int = Query(...), db: Session = Depends(get_db)):
    return (
        db.query(Lesson)
        .filter(Lesson.module_id == module_id, Lesson.is_active.is_(True))
        .order_by(Lesson.order_index)
        .all()
    )


@router.get("/scenarios", response_model=list[ScenarioOut])
def list_scenarios(module_id: int = Query(...), db: Session = Depends(get_db)):
    return (
        db.query(Scenario)
        .filter(Scenario.module_id == module_id, Scenario.is_active.is_(True))
        .order_by(Scenario.difficulty, Scenario.id)
        .all()
    )
