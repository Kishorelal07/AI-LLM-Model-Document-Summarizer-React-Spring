package com.document.summarizer.service;

import com.document.summarizer.dto.DocumentResponse;
import com.document.summarizer.entity.Document;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Function;

@Service
@RequiredArgsConstructor
public class SSENotificationService {
    
    private final Map<Long, SseEmitter> sseEmitters = new ConcurrentHashMap<>();
    private final DocumentProcessingService documentProcessingService;
    
    public SseEmitter subscribe(Long documentId) {
        SseEmitter emitter = new SseEmitter(300000L); // 5 minutes timeout
        
        sseEmitters.put(documentId, emitter);
        
        emitter.onCompletion(() -> sseEmitters.remove(documentId));
        emitter.onTimeout(() -> sseEmitters.remove(documentId));
        emitter.onError((ex) -> sseEmitters.remove(documentId));
        
        // Send initial status
        sendStatusUpdate(documentId, emitter);
        
        return emitter;
    }
    
    @Scheduled(fixedRate = 2000) // Every 2 seconds
    public void pushStatusUpdates() {
        sseEmitters.forEach((id, emitter) -> {
            try {
                sendStatusUpdate(id, emitter);
                
                Document document = documentProcessingService.getDocumentById(id);
                if (document != null && 
                    (document.getStatus().name().equals("DONE") || 
                     document.getStatus().name().equals("ERROR"))) {
                    emitter.complete();
                    sseEmitters.remove(id);
                }
            } catch (Exception e) {
                emitter.completeWithError(e);
                sseEmitters.remove(id);
            }
        });
    }
    
    private void sendStatusUpdate(Long documentId, SseEmitter emitter) {
        try {
            Document document = documentProcessingService.getDocumentById(documentId);
            if (document != null) {
                DocumentResponse response = mapToResponse(document);
                emitter.send(SseEmitter.event()
                        .name("status")
                        .data(response));
            }
        } catch (IOException e) {
            emitter.completeWithError(e);
        }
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

