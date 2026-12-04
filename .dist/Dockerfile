# Backend container for AI Voice Agent Safety & Invariant Verification
FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app/backend

# Install backend dependencies first for better build caching.
COPY backend/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend application source.
COPY backend/ ./

EXPOSE 8000

# Assumes backend/main.py exposes the FastAPI instance as `app`.
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
