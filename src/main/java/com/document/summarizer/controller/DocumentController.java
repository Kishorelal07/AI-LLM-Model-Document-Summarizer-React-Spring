package com.document.summarizer.controller;

import com.document.summarizer.dto.DocumentResponse;
import com.document.summarizer.dto.UploadResponse;
import com.document.summarizer.entity.Document;
import com.document.summarizer.service.DocumentProcessingService;
import com.document.summarizer.service.SSENotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;

@RestController
@RequestMapping("/api/v1/documents")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = {"http://localhost:8080", "http://127.0.0.1:8080"})
public class DocumentController {
    
    private final DocumentProcessingService documentProcessingService;
    private final SSENotificationService sseNotificationService;
    
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<UploadResponse> uploadDocument(@RequestParam("file") MultipartFile file) {
        try {
            log.info("Received file upload request: {}", file.getOriginalFilename());
            
            // Validate file
            if (file.isEmpty()) {
                log.warn("Empty file received");
                return ResponseEntity.badRequest()
                        .body(new UploadResponse(null, "File is empty"));
            }
            
            // Validate file size (10MB)
            if (file.getSize() > 10 * 1024 * 1024) {
                log.warn("File size exceeds limit: {} bytes", file.getSize());
                return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE)
                        .body(new UploadResponse(null, "File size exceeds 10MB limit"));
            }
            
            // Validate file type
            String fileName = file.getOriginalFilename();
            if (fileName == null || !isValidFileType(fileName)) {
                log.warn("Invalid file type: {}", fileName);
                return ResponseEntity.badRequest()
                        .body(new UploadResponse(null, "Invalid file type. Only PDF, DOCX, DOC, and TXT are supported"));
            }
            
            log.info("Creating document for file: {}", fileName);
            Document document = documentProcessingService.createDocument(file);
            log.info("Document created with ID: {}", document.getId());
            
            return ResponseEntity.ok(new UploadResponse(document.getId(), "File uploaded successfully"));
            
        } catch (Exception e) {
            log.error("Error uploading document: {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new UploadResponse(null, "Error: " + (e.getMessage() != null ? e.getMessage() : "Unknown error")));
        }
    }
    
    @GetMapping("/{id}")
    public ResponseEntity<DocumentResponse> getDocument(@PathVariable Long id) {
        Document document = documentProcessingService.getDocumentById(id);
        if (document == null) {
            return ResponseEntity.notFound().build();
        }
        
        DocumentResponse response = mapToResponse(document);
        return ResponseEntity.ok(response);
    }
    
    @GetMapping(value = "/{id}/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamDocumentStatus(@PathVariable Long id) {
        return sseNotificationService.subscribe(id);
    }
    
    @GetMapping("/health")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("Backend is running");
    }
    
    private boolean isValidFileType(String fileName) {
        String extension = fileName.substring(fileName.lastIndexOf(".") + 1).toLowerCase();
        return extension.equals("pdf") || extension.equals("docx") || 
               extension.equals("doc") || extension.equals("txt");
    }
    
    private DocumentResponse mapToResponse(Document document) {
        return new DocumentResponse(
                document.getId(),
                document.getFileName(),
                document.getFileType(),
                document.getFileSize(),
                document.getStatus(),
                document.getExtractedText(),
                document.getSummary(),
                document.getTokensUsed(),
                document.getErrorMessage(),
                document.getCreatedAt(),
                document.getUpdatedAt()
        );
    }
}
