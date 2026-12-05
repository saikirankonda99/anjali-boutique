# Runs the FastAPI backend on Google Cloud Run (or any container host).
FROM python:3.12-slim

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Only the application code is copied. The .env file is never put in the image;
# DATABASE_URL and JWT_SECRET are supplied by the host as environment variables.
COPY app ./app

# Cloud Run tells the container which port to listen on through $PORT.
CMD exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8080}
