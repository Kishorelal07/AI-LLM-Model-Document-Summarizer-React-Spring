package com.document.summarizer.service;

import com.document.summarizer.dto.SummaryResult;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

@Service
public class SummarizationService {
    
    public SummaryResult generateSummary(String text) {
        if (text == null || text.trim().isEmpty()) {
            throw new IllegalArgumentException("Cannot summarize empty text");
        }
        
        String summary;
        int originalLength = text.length();
        
        if (originalLength < 200) {
            summary = createExtractiveSummary(text, 0.5);
        } else if (originalLength < 1000) {
            summary = createSentenceBasedSummary(text, 3);
        } else {
            summary = createParagraphBasedSummary(text);
        }
        
        int summaryLength = summary.length();
        int compressionRatio = Math.round((1 - (float) summaryLength / originalLength) * 100);
        
        return new SummaryResult(summary, originalLength, summaryLength, compressionRatio);
    }
    
    private String createExtractiveSummary(String text, double ratio) {
        String[] sentences = text.split("[.!?]+");
        int targetCount = Math.max(1, (int) Math.ceil(sentences.length * ratio));
        
        StringBuilder summary = new StringBuilder();
        for (int i = 0; i < Math.min(targetCount, sentences.length); i++) {
            if (i > 0) summary.append(" ");
            summary.append(sentences[i].trim());
        }
        
        return summary.toString().trim();
    }
    
    private String createSentenceBasedSummary(String text, int targetSentences) {
        Pattern sentencePattern = Pattern.compile("[^.!?]+[.!?]+");
        java.util.regex.Matcher matcher = sentencePattern.matcher(text);
        List<String> sentences = new ArrayList<>();
        
        while (matcher.find()) {
            sentences.add(matcher.group().trim());
        }
        
        if (sentences.isEmpty()) {
            sentences.add(text);
        }
        
        if (sentences.size() <= targetSentences) {
            return String.join(" ", sentences);
        }
        
        // Score sentences
        List<SentenceScore> scoredSentences = new ArrayList<>();
        String[] keyPhrases = {
            "important", "critical", "significant", "essential", "key",
            "conclusion", "summary", "recommend", "result", "finding",
            "therefore", "however", "moreover", "furthermore"
        };
        
        for (int i = 0; i < sentences.size(); i++) {
            String sentence = sentences.get(i);
            int score = 0;
            
            // First and last sentences are often important
            if (i == 0) score += 5;
            if (i == sentences.size() - 1) score += 3;
            
            // Sentences with key phrases
            String lowerSentence = sentence.toLowerCase();
            for (String phrase : keyPhrases) {
                if (lowerSentence.contains(phrase)) {
                    score += 2;
                }
            }
            
            // Prefer medium-length sentences
            int wordCount = sentence.split("\\s+").length;
            if (wordCount >= 10 && wordCount <= 30) {
                score += 1;
            }
            
            scoredSentences.add(new SentenceScore(sentence, score, i));
        }
        
        // Select top-scoring sentences and maintain order
        return scoredSentences.stream()
                .sorted((a, b) -> Integer.compare(b.score, a.score))
                .limit(targetSentences)
                .sorted((a, b) -> Integer.compare(a.index, b.index))
                .map(s -> s.sentence)
                .reduce((a, b) -> a + " " + b)
                .orElse(text);
    }
    
    private String createParagraphBasedSummary(String text) {
        String[] paragraphs = text.split("\\n\\n+");
        List<String> nonEmptyParagraphs = new ArrayList<>();
        
        for (String para : paragraphs) {
            if (para.trim().length() > 0) {
                nonEmptyParagraphs.add(para.trim());
            }
        }
        
        if (nonEmptyParagraphs.isEmpty()) {
            return createSentenceBasedSummary(text, 5);
        }
        
        List<String> summaryParts = new ArrayList<>();
        
        // Always include first paragraph
        if (!nonEmptyParagraphs.isEmpty()) {
            String firstSummary = createSentenceBasedSummary(nonEmptyParagraphs.get(0), 2);
            summaryParts.add(firstSummary);
        }
        
        // Include middle section if document is long enough
        if (nonEmptyParagraphs.size() > 3) {
            int middleIndex = nonEmptyParagraphs.size() / 2;
            String middleSummary = createSentenceBasedSummary(nonEmptyParagraphs.get(middleIndex), 2);
            summaryParts.add(middleSummary);
        }
        
        // Always include last paragraph
        if (nonEmptyParagraphs.size() > 1) {
            String lastSummary = createSentenceBasedSummary(
                nonEmptyParagraphs.get(nonEmptyParagraphs.size() - 1), 2
            );
            summaryParts.add(lastSummary);
        }
        
        String summary = String.join("\n\n", summaryParts);
        return "📄 Document Summary:\n\n" + summary + 
               "\n\n💡 This summary highlights the key points from the original document, " +
               "condensing the main ideas while preserving essential information.";
    }
    
    private static class SentenceScore {
        String sentence;
        int score;
        int index;
        
        SentenceScore(String sentence, int score, int index) {
            this.sentence = sentence;
            this.score = score;
            this.index = index;
        }
    }
}

