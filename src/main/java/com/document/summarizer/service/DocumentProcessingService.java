package com.document.summarizer.service;

import com.document.summarizer.entity.Document;
import com.document.summarizer.entity.DocumentStatus;
import com.document.summarizer.repository.DocumentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

@Service
@RequiredArgsConstructor
@Slf4j
public class DocumentProcessingService {
    
    private final DocumentRepository documentRepository;
    private final FileStorageService fileStorageService;
    private final AsyncDocumentProcessor asyncDocumentProcessor;
    
 
    public Document createDocument(MultipartFile file) throws IOException {
        // Store file
        String filePath = fileStorageService.storeFile(file);
        
        // Create document record
        Document document = new Document();
        document.setFileName(file.getOriginalFilename());
        document.setFilePath(filePath);
        document.setFileType(getFileExtension(file.getOriginalFilename()));
        document.setFileSize(file.getSize());
        document.setStatus(DocumentStatus.UPLOADED);
        
        document = documentRepository.save(document);
        
        // Start async processing
        asyncDocumentProcessor.processDocument(document.getId());
        
        return document;
    }
    
    public Document getDocumentById(Long id) {
        return documentRepository.findById(id).orElse(null);
    }
    
    private String getFileExtension(String fileName) {
        if (fileName == null || !fileName.contains(".")) {
            return "";
        }
        return fileName.substring(fileName.lastIndexOf(".") + 1).toLowerCase();
    }
}

