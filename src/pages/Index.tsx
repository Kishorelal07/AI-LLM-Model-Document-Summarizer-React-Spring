import { useState } from 'react';
import { Sparkles, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FileUpload } from '@/components/FileUpload';
import { DocumentText } from '@/components/DocumentText';
import { SummaryCard } from '@/components/SummaryCard';
import { toast } from 'sonner';
import { readDocumentFile, validateFileSize } from '@/lib/fileReader';
import { generateMockSummary, SummaryResult } from '@/lib/mockSummarizer';

const Index = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [documentText, setDocumentText] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [summaryResult, setSummaryResult] = useState<SummaryResult | null>(null);

  const handleFileSelect = async (file: File) => {
    // Validate file size
    if (!validateFileSize(file)) {
      toast.error('File size exceeds 10MB limit');
      return;
    }

    setSelectedFile(file);
    setDocumentText('');
    setSummaryResult(null);
    setIsExtracting(true);

    try {
      const result = await readDocumentFile(file);
      setDocumentText(result.text);
      setFileName(result.fileName);
      toast.success('Document loaded successfully!');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to read document');
      setSelectedFile(null);
    } finally {
      setIsExtracting(false);
    }
  };

  const handleClearFile = () => {
    setSelectedFile(null);
    setDocumentText('');
    setFileName('');
    setSummaryResult(null);
  };

  const handleSummarize = async () => {
    if (!documentText || documentText.trim().length === 0) {
      toast.error('No document text to summarize');
      return;
    }

    setIsSummarizing(true);
    setSummaryResult(null);

    try {
      const result = await generateMockSummary(documentText);
      setSummaryResult(result);
      toast.success('Summary generated successfully!');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to generate summary');
    } finally {
      setIsSummarizing(false);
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
              isProcessing={isExtracting || isSummarizing}
            />
          </section>

          {/* Loading State */}
          {isExtracting && (
            <div className="flex items-center justify-center py-12 animate-fade-in">
              <div className="text-center">
                <Loader2 className="w-12 h-12 text-primary animate-spin mx-auto mb-4" />
                <p className="text-lg font-medium text-foreground">Extracting document text...</p>
                <p className="text-sm text-muted-foreground">This may take a moment</p>
              </div>
            </div>
          )}

          {/* Document Text Display */}
          {documentText && !isExtracting && (
            <>
              <section>
                <DocumentText text={documentText} fileName={fileName} />
              </section>

              {/* Summarize Button */}
              <section className="flex justify-center">
                <Button
                  onClick={handleSummarize}
                  disabled={isSummarizing}
                  size="lg"
                  className="gradient-hero text-white font-semibold px-8 py-6 text-lg shadow-soft hover:shadow-hover transition-smooth"
                >
                  {isSummarizing ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Generating Summary...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5 mr-2" />
                      Summarize Document
                    </>
                  )}
                </Button>
              </section>
            </>
          )}

          {/* Summary Result */}
          {summaryResult && (
            <section>
              <SummaryCard summaryResult={summaryResult} />
            </section>
          )}

          {/* Empty State */}
          {!selectedFile && !isExtracting && (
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
            AI Document Summarizer · Powered by React & Tailwind CSS
          </p>
          <p className="mt-2">
            Frontend-only demo with simulated document processing
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
