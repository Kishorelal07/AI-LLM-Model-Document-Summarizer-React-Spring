/**
 * Mock AI Summarization Service
 * Simulates AI document summarization without backend
 */

export interface SummaryResult {
  summary: string;
  originalLength: number;
  summaryLength: number;
  compressionRatio: number;
}

/**
 * Generates a mock summary of the provided text
 * Uses multiple strategies to create realistic summaries
 */
export const generateMockSummary = async (text: string): Promise<SummaryResult> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 2000 + Math.random() * 1000));

  if (!text || text.trim().length === 0) {
    throw new Error('Cannot summarize empty text');
  }

  // Choose summarization strategy based on text length
  let summary: string;
  const originalLength = text.length;

  if (originalLength < 200) {
    // For very short text, use extractive summary
    summary = createExtractiveSummary(text, 0.5);
  } else if (originalLength < 1000) {
    // For medium text, use sentence selection
    summary = createSentenceBasedSummary(text, 3);
  } else {
    // For longer text, use paragraph-based summary
    summary = createParagraphBasedSummary(text);
  }

  const summaryLength = summary.length;
  const compressionRatio = Math.round((1 - summaryLength / originalLength) * 100);

  return {
    summary,
    originalLength,
    summaryLength,
    compressionRatio,
  };
};

/**
 * Creates an extractive summary by taking a percentage of the original text
 */
const createExtractiveSummary = (text: string, ratio: number): string => {
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
  const targetCount = Math.max(1, Math.ceil(sentences.length * ratio));
  
  return sentences.slice(0, targetCount).join(' ').trim();
};

/**
 * Creates a summary by selecting the most important sentences
 * Uses simple heuristics: sentence position, length, and keyword presence
 */
const createSentenceBasedSummary = (text: string, targetSentences: number): string => {
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
  
  if (sentences.length <= targetSentences) {
    return text;
  }

  // Score sentences based on position and content
  const scoredSentences = sentences.map((sentence, index) => {
    let score = 0;
    
    // First and last sentences are often important
    if (index === 0) score += 5;
    if (index === sentences.length - 1) score += 3;
    
    // Sentences with key phrases
    const keyPhrases = [
      'important', 'critical', 'significant', 'essential', 'key',
      'conclusion', 'summary', 'recommend', 'result', 'finding',
      'therefore', 'however', 'moreover', 'furthermore'
    ];
    
    keyPhrases.forEach(phrase => {
      if (sentence.toLowerCase().includes(phrase)) score += 2;
    });
    
    // Prefer medium-length sentences
    const wordCount = sentence.split(/\s+/).length;
    if (wordCount >= 10 && wordCount <= 30) score += 1;
    
    return { sentence, score, index };
  });

  // Select top-scoring sentences and maintain original order
  const selectedSentences = scoredSentences
    .sort((a, b) => b.score - a.score)
    .slice(0, targetSentences)
    .sort((a, b) => a.index - b.index)
    .map(item => item.sentence);

  return selectedSentences.join(' ').trim();
};

/**
 * Creates a summary by extracting key paragraphs and condensing them
 */
const createParagraphBasedSummary = (text: string): string => {
  const paragraphs = text.split(/\n\n+/).filter(p => p.trim().length > 0);
  
  if (paragraphs.length === 0) {
    return createSentenceBasedSummary(text, 5);
  }

  // Build summary with key sections
  const summaryParts: string[] = [];

  // Always include first paragraph (usually introduction)
  if (paragraphs.length > 0) {
    const firstParagraphSummary = createSentenceBasedSummary(paragraphs[0], 2);
    summaryParts.push(firstParagraphSummary);
  }

  // Include middle sections (if document is long enough)
  if (paragraphs.length > 3) {
    const middleIndex = Math.floor(paragraphs.length / 2);
    const middleSummary = createSentenceBasedSummary(paragraphs[middleIndex], 2);
    summaryParts.push(middleSummary);
  }

  // Always include last paragraph (usually conclusion)
  if (paragraphs.length > 1) {
    const lastParagraphSummary = createSentenceBasedSummary(
      paragraphs[paragraphs.length - 1], 
      2
    );
    summaryParts.push(lastParagraphSummary);
  }

  // Add AI-style summary prefix
  const summary = summaryParts.join('\n\n');
  
  return `📄 Document Summary:\n\n${summary}\n\n💡 This summary highlights the key points from the original document, condensing the main ideas while preserving essential information.`;
};

/**
 * Generates a different style summary (bullet points)
 */
export const generateBulletPointSummary = async (text: string): Promise<string> => {
  await new Promise(resolve => setTimeout(resolve, 1500));

  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
  const keyPoints = sentences
    .slice(0, Math.min(5, sentences.length))
    .map(s => s.trim())
    .filter(s => s.length > 20);

  const bulletPoints = keyPoints.map(point => `• ${point}`).join('\n');
  
  return `🔑 Key Points:\n\n${bulletPoints}`;
};
