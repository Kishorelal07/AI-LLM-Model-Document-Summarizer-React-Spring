package com.document.summarizer.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SummaryResult {
    private String summary;
    private int originalLength;
    private int summaryLength;
    private int compressionRatio;
}

