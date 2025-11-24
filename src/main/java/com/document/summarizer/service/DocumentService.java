package com.document.summarizer.service;

import com.document.summarizer.dto.FileReadResult;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.poi.hwpf.HWPFDocument;
import org.apache.poi.hwpf.extractor.WordExtractor;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.extractor.XWPFWordExtractor;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

@Service
public class DocumentService {
    
    private static final long MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

    public FileReadResult extractText(InputStream inputStream, String fileName) throws IOException {
        String fileType = getFileExtension(fileName).toLowerCase();
        String text;

        switch (fileType) {
            case "pdf":
                try (PDDocument document = PDDocument.load(inputStream)) {
                    PDFTextStripper stripper = new PDFTextStripper();
                    text = stripper.getText(document);
                }
                break;
            case "docx":
                try (XWPFDocument document = new XWPFDocument(inputStream);
                     XWPFWordExtractor extractor = new XWPFWordExtractor(document)) {
                    text = extractor.getText();
                }
                break;
            case "doc":
                try (HWPFDocument document = new HWPFDocument(inputStream);
                     WordExtractor extractor = new WordExtractor(document)) {
                    text = extractor.getText();
                }
                break;
            case "txt":
                text = new String(inputStream.readAllBytes(), StandardCharsets.UTF_8);
                break;
            default:
                throw new IllegalArgumentException("Unsupported file type: " + fileType);
        }
        return new FileReadResult(text, fileName, fileType);
    }

    public FileReadResult extractTextFromFilePath(String filePath, String fileName) throws IOException {
        try (InputStream inputStream = new FileInputStream(filePath)) {
            return extractText(inputStream, fileName);
        }
    }
    
    private String extractTextFromPdf(MultipartFile file) throws IOException {
        byte[] fileBytes = file.getBytes();
        // PDDocument document = Loader.loadPDF(fileBytes);
        PDDocument document = PDDocument.load(fileBytes);

        try {
            PDFTextStripper stripper = new PDFTextStripper();
            return stripper.getText(document);
        } finally {
            document.close();
        }
    }
    
    private String extractTextFromDocx(MultipartFile file) throws IOException {
        try (InputStream inputStream = file.getInputStream();
             XWPFDocument document = new XWPFDocument(inputStream);
             XWPFWordExtractor extractor = new XWPFWordExtractor(document)) {
            
            return extractor.getText();
        }
    }
    
    private String extractTextFromDoc(MultipartFile file) throws IOException {
        try (InputStream inputStream = file.getInputStream();
             HWPFDocument document = new HWPFDocument(inputStream);
             WordExtractor extractor = new WordExtractor(document)) {
            
            return extractor.getText();
        }
    }
    
    private String extractTextFromTxt(MultipartFile file) throws IOException {
        return new String(file.getBytes(), StandardCharsets.UTF_8);
    }
    
    private String getFileExtension(String fileName) {
        int lastDotIndex = fileName.lastIndexOf('.');
        if (lastDotIndex == -1 || lastDotIndex == fileName.length() - 1) {
            return "";
        }
        return fileName.substring(lastDotIndex + 1);
    }
}

