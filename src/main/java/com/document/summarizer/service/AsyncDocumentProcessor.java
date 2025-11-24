package com.document.summarizer.service;

import com.document.summarizer.dto.FileReadResult;
import com.document.summarizer.entity.Document;
import com.document.summarizer.entity.DocumentStatus;
import com.document.summarizer.repository.DocumentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Slf4j
public class AsyncDocumentProcessor {

    private final DocumentRepository documentRepository;
    private final DocumentService documentService;
    private final LLMService llmService;

    @Async
    @Transactional
    public void processDocument(Long documentId) {

        Document document = documentRepository.findById(documentId)
                .orElseThrow(() -> new RuntimeException("Document not found: " + documentId));

        try {
            // Step 1: Extracting Text
            document.setStatus(DocumentStatus.EXTRACTING);
            documentRepository.save(document);

            log.info("Extracting text for document ID: {}", documentId);

            FileReadResult result = documentService.extractTextFromFilePath(document.getFilePath(), document.getFileName());
            String extractedText = result.getText();
            document.setExtractedText(extractedText);
            documentRepository.save(document);

            // Step 2: Generating Summary
            document.setStatus(DocumentStatus.SUMMARIZING);
            documentRepository.save(document);

            log.info("Generating summary for document ID: {}", documentId);

            String summary = llmService.generateSummary(extractedText);
//            int tokensUsed = llmService.estimateTokens(extractedText);

            document.setSummary(summary);
//            document.setTokensUsed(tokensUsed);
            document.setStatus(DocumentStatus.DONE);
            documentRepository.save(document);

            log.info("Processing completed for document ID: {}", documentId);

        } catch (Exception e) {
            log.error("Error processing document {}: {}", documentId, e.getMessage(), e);

            document.setStatus(DocumentStatus.ERROR);
            document.setErrorMessage(
                    e.getMessage() != null ? e.getMessage() : e.getClass().getSimpleName()
            );
            documentRepository.save(document);
        }
    }
}
