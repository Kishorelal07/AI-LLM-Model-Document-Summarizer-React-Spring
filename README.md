# Document Summarizer Backend

Spring Boot backend for the AI LLM PDF Extractor application with async processing, database tracking, and LLM integration.

## Features

- **File Upload**: Upload PDF, DOCX, DOC, and TXT files
- **Async Processing**: Background processing with status tracking
- **Text Extraction**: Uses Apache Tika for robust document text extraction
- **LLM Integration**: OpenAI API integration with automatic chunking for large documents
- **Status Tracking**: Real-time status updates via polling or Server-Sent Events (SSE)
- **Database**: H2 in-memory database for document tracking
- **RESTful API**: Clean REST endpoints following RESTful principles

## Prerequisites

- Java 17 or higher
- Maven 3.6+
- OpenAI API key (optional - falls back to simple summarization if not configured)

## Configuration

### Environment Variables

Set the following environment variable for LLM integration:

```bash
export LLM_API_KEY=your-openai-api-key
```

Or add it to `application.properties`:

```properties
llm.api.key=your-openai-api-key
```

### Application Properties

Key configuration options in `application.properties`:

- `server.port=8081` - Backend server port
- `llm.api.url` - LLM API endpoint (default: OpenAI)
- `llm.model` - LLM model to use (default: gpt-3.5-turbo)
- `llm.max-chunk-size=3000` - Maximum characters per chunk for large documents
- `app.storage.directory=./uploads` - Directory for storing uploaded files

## Running the Application

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Build the project:
   ```bash
   mvn clean install
   ```

3. Run the application:
   ```bash
   mvn spring-boot:run
   ```

The backend will start on `http://localhost:8081`

## API Endpoints

### Upload Document
- **POST** `/api/v1/documents`
- Content-Type: `multipart/form-data`
- Parameter: `file` (PDF, DOCX, DOC, or TXT, max 10MB)
- Response: 
  ```json
  {
    "id": 1,
    "message": "File uploaded successfully"
  }
  ```

### Get Document Status
- **GET** `/api/v1/documents/{id}`
- Response:
  ```json
  {
    "id": 1,
    "fileName": "document.pdf",
    "fileType": "pdf",
    "fileSize": 1024000,
    "status": "DONE",
    "summary": "Document summary text...",
    "tokensUsed": 1500,
    "errorMessage": null,
    "createdAt": "2024-01-01T10:00:00",
    "updatedAt": "2024-01-01T10:05:00"
  }
  ```

### Stream Document Status (SSE)
- **GET** `/api/v1/documents/{id}/stream`
- Content-Type: `text/event-stream`
- Returns Server-Sent Events with status updates every 2 seconds
- Automatically closes when status is `DONE` or `ERROR`

## Document Status Flow

1. **UPLOADED** - File uploaded, processing started
2. **EXTRACTING** - Text extraction in progress
3. **SUMMARIZING** - Summary generation in progress
4. **DONE** - Processing completed successfully
5. **ERROR** - Processing failed (check `errorMessage`)

## Processing Flow

1. User uploads file → Backend stores file locally and creates DB record with status `UPLOADED`
2. Async processing starts → Status changes to `EXTRACTING`
3. Text extraction → Apache Tika extracts text, status changes to `SUMMARIZING`
4. Summary generation:
   - For small documents: Direct LLM call
   - For large documents: Chunk → Create intermediate summaries → Combine
5. Status changes to `DONE` with summary and token count

## Database

The application uses H2 in-memory database. Access the H2 console at:
- URL: `http://localhost:8081/h2-console`
- JDBC URL: `jdbc:h2:mem:documentsdb`
- Username: `sa`
- Password: (empty)

## Dependencies

- Spring Boot 3.2.0
- Spring Data JPA
- H2 Database (in-memory)
- Apache Tika (document extraction)
- Apache PDFBox (PDF processing)
- Apache POI (DOCX/DOC processing)
- WebFlux (for LLM API calls)
- Lombok (reduces boilerplate code)

## Frontend Integration

The frontend should:
1. POST file to `/api/v1/documents` and receive document ID
2. Poll `GET /api/v1/documents/{id}` or connect to SSE endpoint
3. Display status updates to user
4. Show summary when status is `DONE`

Example frontend code:
```typescript
// Upload
const formData = new FormData();
formData.append('file', file);
const response = await fetch('http://localhost:8081/api/v1/documents', {
  method: 'POST',
  body: formData
});
const { id } = await response.json();

// Poll status
const pollStatus = async () => {
  const res = await fetch(`http://localhost:8081/api/v1/documents/${id}`);
  const doc = await res.json();
  // Update UI with doc.status and doc.summary
};

// Or use SSE
const eventSource = new EventSource(`http://localhost:8081/api/v1/documents/${id}/stream`);
eventSource.onmessage = (event) => {
  const doc = JSON.parse(event.data);
  // Update UI
};
```
