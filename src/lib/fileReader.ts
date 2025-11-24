/**
 * Helper utility to read different document types in the browser
 * Supports: PDF (text extraction simulation), DOCX (text extraction simulation), TXT
 */

export interface FileReadResult {
  text: string;
  fileName: string;
  fileType: string;
}

/**
 * Reads a file and extracts text content
 * For demo purposes, simulates text extraction for PDF and DOCX
 */
export const readDocumentFile = async (file: File): Promise<FileReadResult> => {
  const fileType = file.name.split('.').pop()?.toLowerCase() || '';
  
  // Validate file type
  const validTypes = ['pdf', 'docx', 'txt', 'doc'];
  if (!validTypes.includes(fileType)) {
    throw new Error('Unsupported file type. Please upload PDF, DOCX, or TXT files.');
  }

  // For TXT files, read directly
  if (fileType === 'txt') {
    const text = await readTextFile(file);
    return {
      text,
      fileName: file.name,
      fileType: 'txt',
    };
  }

  // For PDF and DOCX, simulate text extraction
  // In a real app, you'd use libraries like pdf.js or mammoth.js
  const simulatedText = await simulateDocumentExtraction(file, fileType);
  
  return {
    text: simulatedText,
    fileName: file.name,
    fileType,
  };
};

/**
 * Reads plain text file content
 */
const readTextFile = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      const text = e.target?.result as string;
      resolve(text);
    };
    
    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };
    
    reader.readAsText(file);
  });
};

/**
 * Simulates document text extraction for PDF and DOCX files
 * Returns realistic sample text based on file type
 */
const simulateDocumentExtraction = async (file: File, fileType: string): Promise<string> => {
  // Simulate processing delay
  await new Promise(resolve => setTimeout(resolve, 1000));

  const sampleTexts: Record<string, string> = {
    pdf: `Sample Document Content - ${file.name}

Introduction
This is a simulated extraction from a PDF document. In a production environment, this would use a library like PDF.js to extract actual text content from the PDF file.

Main Content
Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.

Key Points
• First important point about the document content
• Second critical observation requiring attention
• Third essential element for consideration
• Fourth significant detail worth noting

Analysis Section
Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.

Technical Details
The document contains various technical specifications and requirements that need to be carefully reviewed. Each section builds upon the previous one to create a comprehensive understanding of the subject matter.

Conclusion
In summary, this document provides a thorough overview of the topic at hand. Further investigation and detailed analysis would be beneficial for complete comprehension. Recommendations include additional research and stakeholder consultation.

References and Citations
Multiple authoritative sources have been referenced throughout this document to ensure accuracy and credibility of the presented information.`,

    docx: `${file.name} - Document Summary

Executive Overview
This is a simulated text extraction from a DOCX file. In a real-world application, the Mammoth.js library would be used to extract and convert the actual document content.

Business Context
The following sections outline the key business drivers, strategic initiatives, and operational requirements necessary for successful project implementation and long-term sustainability.

Strategic Objectives
1. Enhance operational efficiency through process optimization
2. Improve customer satisfaction and engagement metrics
3. Reduce operational costs while maintaining quality standards
4. Foster innovation and continuous improvement culture

Implementation Roadmap
Phase 1: Planning and Requirements Gathering
- Conduct stakeholder interviews and workshops
- Document current state processes and pain points
- Define success criteria and key performance indicators

Phase 2: Design and Development
- Create detailed technical specifications
- Develop prototypes and proof of concepts
- Perform iterative testing and validation

Phase 3: Deployment and Training
- Execute phased rollout strategy
- Provide comprehensive training programs
- Establish support mechanisms

Risk Assessment
Various risks have been identified and mitigation strategies developed to ensure project success. Regular monitoring and adaptive management approaches will be employed.

Financial Projections
Cost-benefit analysis indicates positive ROI within 18-24 months. Detailed financial models support the business case for this initiative.

Recommendations
Based on comprehensive analysis, the recommendation is to proceed with implementation while maintaining flexibility to adapt to changing conditions and emerging requirements.`,

    doc: `Document: ${file.name}

Summary
This represents simulated content extraction from a DOC file format. Production systems would implement proper parsing libraries to extract actual document content.

Background Information
The document provides important information across multiple domains. Each section contributes to the overall understanding and provides valuable context for decision-making processes.

Detailed Analysis
Comprehensive examination reveals several key factors that influence outcomes. Careful consideration of all variables is essential for developing effective strategies and achieving desired results.

Supporting Evidence
Data analysis supports the conclusions drawn in this document. Multiple data points converge to paint a clear picture of the current situation and future opportunities.

Action Items
Several actionable recommendations emerge from this analysis. Implementation of these recommendations would likely yield positive results and advance organizational objectives.

Next Steps
Continued monitoring and periodic review will ensure alignment with goals. Regular communication with stakeholders will facilitate smooth execution and timely course corrections as needed.`
  };

  return sampleTexts[fileType] || sampleTexts.pdf;
};

/**
 * Validates file size (max 10MB for demo purposes)
 */
export const validateFileSize = (file: File): boolean => {
  const maxSize = 10 * 1024 * 1024; // 10MB
  return file.size <= maxSize;
};
