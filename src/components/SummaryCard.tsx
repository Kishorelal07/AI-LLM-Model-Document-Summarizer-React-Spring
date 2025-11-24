import { Copy, Download, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import { SummaryResult } from '@/lib/mockSummarizer';

interface SummaryCardProps {
  summaryResult: SummaryResult;
}

export const SummaryCard = ({ summaryResult }: SummaryCardProps) => {
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summaryResult.summary);
      toast.success('Summary copied to clipboard!');
    } catch (error) {
      toast.error('Failed to copy summary');
    }
  };

  const handleDownload = () => {
    try {
      const blob = new Blob([summaryResult.summary], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `summary-${Date.now()}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success('Summary downloaded!');
    } catch (error) {
      toast.error('Failed to download summary');
    }
  };

  return (
    <Card className="p-6 shadow-soft gradient-card animate-fade-in border-primary/20">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-primary/10">
            <Sparkles className="w-5 h-5 text-primary" />
          </div>
          <h3 className="font-semibold text-lg text-foreground">AI Summary</h3>
        </div>
        
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopy}
            className="transition-smooth hover:shadow-hover"
          >
            <Copy className="w-4 h-4 mr-2" />
            Copy
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleDownload}
            className="transition-smooth hover:shadow-hover"
          >
            <Download className="w-4 h-4 mr-2" />
            Download
          </Button>
        </div>
      </div>
      
      <div className="grid grid-cols-3 gap-3 mb-4 p-3 bg-secondary/50 rounded-lg">
        <div className="text-center">
          <p className="text-xs text-muted-foreground mb-1">Original</p>
          <p className="text-sm font-semibold text-foreground">
            {summaryResult.originalLength.toLocaleString()} chars
          </p>
        </div>
        <div className="text-center">
          <p className="text-xs text-muted-foreground mb-1">Summary</p>
          <p className="text-sm font-semibold text-foreground">
            {summaryResult.summaryLength.toLocaleString()} chars
          </p>
        </div>
        <div className="text-center">
          <p className="text-xs text-muted-foreground mb-1">Reduction</p>
          <p className="text-sm font-semibold text-primary">
            {summaryResult.compressionRatio}%
          </p>
        </div>
      </div>
      
      <ScrollArea className="h-[280px] w-full rounded-lg border border-border bg-background/50 p-4">
        <div className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
          {summaryResult.summary}
        </div>
      </ScrollArea>
    </Card>
  );
};
