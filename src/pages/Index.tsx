import { useState, useEffect, useRef } from 'react';
import { Sparkles, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FileUpload } from '@/components/FileUpload';
import { DocumentText } from '@/components/DocumentText';
import { SummaryCard } from '@/components/SummaryCard';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from 'sonner';
import { validateFileSize } from '@/lib/fileReader';
import { uploadDocument, getDocumentStatus, subscribeToDocumentStatus, DocumentResponse } from '@/lib/api';

const Index = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [document, setDocument] = useState<DocumentResponse | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, []);

  const handleFileSelect = async (file: File) => {
    // Validate file size
    if (!validateFileSize(file)) {
      toast.error('File size exceeds 10MB limit');
      return;
    }

    setSelectedFile(file);
    setDocument(null);
    setIsUploading(true);

    try {
      // Upload file to backend
      const uploadResponse = await uploadDocument(file);
      toast.success('File uploaded successfully! Processing started...');

      // Start polling or SSE for status updates
      startStatusTracking(uploadResponse.id);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to upload document');
      setSelectedFile(null);
    } finally {
      setIsUploading(false);
    }
  };

  const startStatusTracking = (documentId: number) => {
    // Try SSE first, fallback to polling
    try {
      const eventSource = subscribeToDocumentStatus(
        documentId,
        (updatedDocument) => {
          setDocument(updatedDocument);
          setIsProcessing(updatedDocument.status !== 'DONE' && updatedDocument.status !== 'ERROR');

          if (updatedDocument.status === 'DONE') {
            toast.success('Summary generated successfully!');
            setIsProcessing(false);
          } else if (updatedDocument.status === 'ERROR') {
            toast.error(updatedDocument.errorMessage || 'Processing failed');
            setIsProcessing(false);
          }
        },
        (error) => {
          console.error('SSE error:', error);
          // Fallback to polling if SSE fails
          startPolling(documentId);
        }
      );
      eventSourceRef.current = eventSource;
    } catch (error) {
      // Fallback to polling if SSE is not supported
      startPolling(documentId);
    }
  };

  const startPolling = (documentId: number) => {
    // Clear any existing polling
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
    }

    // Initial fetch
    fetchStatus(documentId);

    // Set up polling interval
    pollingIntervalRef.current = setInterval(() => {
      fetchStatus(documentId);
    }, 2000);
  };

  const fetchStatus = async (documentId: number) => {
    try {
      const updatedDocument = await getDocumentStatus(documentId);
      setDocument(updatedDocument);
      setIsProcessing(updatedDocument.status !== 'DONE' && updatedDocument.status !== 'ERROR');

      if (updatedDocument.status === 'DONE') {
        toast.success('Summary generated successfully!');
        setIsProcessing(false);
        if (pollingIntervalRef.current) {
          clearInterval(pollingIntervalRef.current);
          pollingIntervalRef.current = null;
        }
      } else if (updatedDocument.status === 'ERROR') {
        toast.error(updatedDocument.errorMessage || 'Processing failed');
        setIsProcessing(false);
        if (pollingIntervalRef.current) {
          clearInterval(pollingIntervalRef.current);
          pollingIntervalRef.current = null;
        }
      }
    } catch (error) {
      console.error('Error fetching status:', error);
    }
  };

  const handleClearFile = () => {
    // Cleanup
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }

    setSelectedFile(null);
    setDocument(null);
    setIsProcessing(false);
  };

  const getStatusMessage = () => {
    if (!document) return null;

    switch (document.status) {
      case 'UPLOADED':
        return 'File uploaded, starting processing...';
      case 'EXTRACTING':
        return 'Extracting text from document...';
      case 'SUMMARIZING':
        return 'Generating AI summary...';
      case 'DONE':
        return 'Processing completed!';
      case 'ERROR':
        return 'Processing failed';
      default:
        return 'Processing...';
    }
  };

  const getStatusIcon = () => {
    if (!document) return null;

    switch (document.status) {
      case 'DONE':
        return <CheckCircle2 className="w-5 h-5 text-green-500" />;
      case 'ERROR':
        return <AlertCircle className="w-5 h-5 text-red-500" />;
      default:
        return <Loader2 className="w-5 h-5 animate-spin text-primary" />;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <header className="gradient-hero text-white py-12 px-4">
        <div className="container max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 mb-4 px-4 py-2 bg-white/10 backdrop-blur-sm rounded-full">
            <Sparkles className="w-4 h-4" />
            <span className="text-sm font-medium">AI-Powered Summarization</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Document Summarizer
          </h1>
          <p className="text-lg md:text-xl text-white/90 max-w-2xl mx-auto">
            Upload your documents and get intelligent summaries in seconds. 
            Supports PDF, DOCX, and TXT files.
          </p>
        </div>
      </header>

      {/* Main Content */}
      <main className="container max-w-5xl mx-auto px-4 py-12">
        <div className="space-y-8">
          {/* Upload Section */}
          <section>
            <FileUpload
              onFileSelect={handleFileSelect}
              selectedFile={selectedFile}
              onClear={handleClearFile}
              isProcessing={isUploading || isProcessing}
            />
          </section>

          {/* Status Alert */}
          {document && document.status !== 'DONE' && (
            <Alert className="animate-fade-in">
              <div className="flex items-center gap-2">
                {getStatusIcon()}
                <AlertDescription className="flex-1">
                  {getStatusMessage()}
                </AlertDescription>
              </div>
            </Alert>
          )}

          {/* Error Alert */}
          {document && document.status === 'ERROR' && document.errorMessage && (
            <Alert variant="destructive" className="animate-fade-in">
              <AlertCircle className="w-4 h-4" />
              <AlertDescription>
                {document.errorMessage}
              </AlertDescription>
            </Alert>
          )}

          {/* Loading State */}
          {(isUploading || (isProcessing && !document)) && (
            <div className="flex items-center justify-center py-12 animate-fade-in">
              <div className="text-center">
                <Loader2 className="w-12 h-12 text-primary animate-spin mx-auto mb-4" />
                <p className="text-lg font-medium text-foreground">
                  {isUploading ? 'Uploading document...' : 'Processing document...'}
                </p>
                <p className="text-sm text-muted-foreground">This may take a moment</p>
              </div>
            </div>
          )}

          {/* Document Text Display */}
          {document && document.status === 'DONE' && document.extractedText && (
            <section>
              <DocumentText text={document.extractedText} fileName={document.fileName} />
            </section>
          )}

          {/* Summary Result */}
          {document && document.status === 'DONE' && document.summary && (
            <section>
              <SummaryCard document={document} />
            </section>
          )}

          {/* Empty State */}
          {!selectedFile && !isUploading && !isProcessing && (
            <div className="text-center py-12 animate-fade-in">
              <div className="inline-flex p-4 rounded-full bg-muted mb-4">
                <Sparkles className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-2">
                Ready to summarize your documents
              </h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                Upload a PDF, DOCX, or TXT file to get started. Our AI will analyze 
                and create a concise summary of your document.
              </p>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border mt-20 py-8">
        <div className="container max-w-5xl mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>
            AI Document Summarizer · Powered by React & Spring Boot
          </p>
          <p className="mt-2">
            Backend API integration with real-time status tracking
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
