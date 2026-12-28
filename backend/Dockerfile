# Use official Python slim image for a smaller footprint
FROM python:3.12-slim

# Set working directory
WORKDIR /app

# Copy requirements first to leverage Docker cache
COPY requirements.txt .

# Install Python dependencies
RUN pip install --no-cache-dir -r requirements.txt

# Copy the rest of the backend code
COPY . .

# Default port (Render injects PORT at runtime)
ENV PORT=7333
EXPOSE 7333

# Run with gunicorn (single worker + threads to fit free-tier 512 MB RAM)
CMD ["sh", "-c", "gunicorn --bind 0.0.0.0:${PORT:-7333} --workers 1 --threads 4 --timeout 120 app:app"]
