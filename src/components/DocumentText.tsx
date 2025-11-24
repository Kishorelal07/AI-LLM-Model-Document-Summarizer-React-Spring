import { FileText } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';

interface DocumentTextProps {
  text: string;
  fileName: string;
}

export const DocumentText = ({ text, fileName }: DocumentTextProps) => {
  return (
    <Card className="p-6 shadow-soft gradient-card animate-fade-in">
      <div className="flex items-center gap-2 mb-4">
        <FileText className="w-5 h-5 text-primary" />
        <h3 className="font-semibold text-lg text-foreground">Document Content</h3>
      </div>
      
      <div className="text-sm text-muted-foreground mb-3">
        <span className="font-medium text-foreground">{fileName}</span>
        {' · '}
        {text.split(/\s+/).length} words
      </div>
      
      <ScrollArea className="h-[300px] w-full rounded-lg border border-border bg-background/50 p-4">
        <div className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
          {text}
        </div>
      </ScrollArea>
    </Card>
  );
};
