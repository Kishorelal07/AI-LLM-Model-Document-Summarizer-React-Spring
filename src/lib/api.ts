/**
 * API service for communicating with the Spring Boot backend
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8081/api/v1';

export interface DocumentResponse {
  id: number;
  fileName: string;
  fileType: string;
  fileSize: number;
  status: 'UPLOADED' | 'EXTRACTING' | 'SUMMARIZING' | 'DONE' | 'ERROR';
  extractedText: string | null;
  summary: string | null;
  tokensUsed: number | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UploadResponse {
  id: number;
  message: string;
}

/**
 * Upload a file to the backend
 */
export const uploadDocument = async (file: File): Promise<UploadResponse> => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_BASE_URL}/documents`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    if (response.status === 413) {
      throw new Error('File size exceeds 10MB limit');
    }
    throw new Error('Failed to upload document');
  }

  return response.json();
};

/**
 * Get document status by ID
 */
export const getDocumentStatus = async (id: number): Promise<DocumentResponse> => {
  const response = await fetch(`${API_BASE_URL}/documents/${id}`);

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('Document not found');
    }
    throw new Error('Failed to fetch document status');
  }

  return response.json();
};

/**
 * Subscribe to Server-Sent Events for real-time status updates
 */
export const subscribeToDocumentStatus = (
  id: number,
  onStatusUpdate: (document: DocumentResponse) => void,
  onError?: (error: Event) => void
): EventSource => {
  const eventSource = new EventSource(`${API_BASE_URL}/documents/${id}/stream`);

  eventSource.onmessage = (event) => {
    try {
      const document: DocumentResponse = JSON.parse(event.data);
      onStatusUpdate(document);
      
      // Close connection if document is done or error
      if (document.status === 'DONE' || document.status === 'ERROR') {
        eventSource.close();
      }
    } catch (error) {
      console.error('Error parsing SSE message:', error);
    }
  };

  eventSource.onerror = (error) => {
    console.error('SSE error:', error);
    if (onError) {
      onError(error);
    }
    eventSource.close();
  };

  return eventSource;
};

/**
 * Poll document status (alternative to SSE)
 */
export const pollDocumentStatus = async (
  id: number,
  onUpdate: (document: DocumentResponse) => void,
  onComplete: (document: DocumentResponse) => void,
  onError: (error: Error) => void,
  interval: number = 2000
): Promise<NodeJS.Timeout> => {
  const poll = async () => {
    try {
      const document = await getDocumentStatus(id);
      onUpdate(document);

      if (document.status === 'DONE' || document.status === 'ERROR') {
        onComplete(document);
        return null;
      }
    } catch (error) {
      onError(error instanceof Error ? error : new Error('Polling failed'));
      return null;
    }
    return undefined;
  };

  // Initial poll
  const result = await poll();
  if (result === null) {
    return null as any;
  }

  // Set up interval polling
  const intervalId = setInterval(async () => {
    const result = await poll();
    if (result === null) {
      clearInterval(intervalId);
    }
  }, interval);

  return intervalId;
};

