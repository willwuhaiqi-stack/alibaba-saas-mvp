from celery import Celery
from app.core.config import settings

celery_app = Celery(
    "worker",
    broker=f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/0",
    backend=f"redis://{settings.REDIS_HOST}:{settings.REDIS_PORT}/0"
)

celery_app.conf.task_routes = {"app.worker.test_celery": "main-queue"}

@celery_app.task(acks_late=True)
def test_celery(word: str) -> str:
    return f"test task return {word}"
