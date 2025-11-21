# AI Studio Gemini App Proxy Server

This nodejs proxy server lets you run your AI Studio Gemini application unmodified, without exposing your API key in the frontend code.

## Development with Docker (Hot Reload)

Run the application in Docker with automatic hot reload for both frontend and backend changes.

**Prerequisites**:
- Docker and Docker Compose installed
- (Optional) Gemini API Key

1. Create a `.env` file in the root directory (optional, for API key):
   ```
   GEMINI_API_KEY=your_api_key_here
   ```

2. Start the development environment:
   ```bash
   docker compose up
   ```

3. Access the application:
   - Frontend (Vite dev server): http://localhost:3000
   - Backend API server: http://localhost:3001

4. Make changes to your code - both frontend and backend will automatically reload!

5. To stop the containers:
   ```bash
   docker compose down
   ```

**Note**: The first time you run `docker compose up`, it will build the Docker image. Subsequent runs will be faster.

## Production Deployment

**Prerequisites**:
- [Google Cloud SDK / gcloud CLI](https://cloud.google.com/sdk/docs/install)
- (Optional) Gemini API Key

1. Download or copy the files of your AI Studio app into this directory at the root level.
2. If your app calls the Gemini API, create a Secret for your API key:
     ```
     echo -n "${GEMINI_API_KEY}" | gcloud secrets create gemini_api_key --data-file=-
     ```

3.  Deploy to Cloud Run (optionally including API key):
    ```
    gcloud run deploy neon-runner-3d --source .
    ```
