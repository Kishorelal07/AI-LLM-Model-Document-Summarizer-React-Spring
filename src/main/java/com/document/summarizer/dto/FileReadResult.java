package com.document.summarizer.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class FileReadResult {
    private String text;
    private String fileName;
    private String fileType;
}

