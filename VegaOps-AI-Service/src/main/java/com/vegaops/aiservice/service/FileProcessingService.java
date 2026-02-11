package com.vegaops.aiservice.service;

import com.vegaops.aiservice.entity.ChatAttachment;
import com.vegaops.aiservice.repository.ChatAttachmentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import net.sourceforge.tess4j.Tesseract;
import net.sourceforge.tess4j.TesseractException;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.poi.hwpf.HWPFDocument;
import org.apache.poi.hwpf.extractor.WordExtractor;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.usermodel.XWPFParagraph;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.*;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Slf4j
@RequiredArgsConstructor
public class FileProcessingService {

    private final ChatAttachmentRepository attachmentRepository;
    
    private static final String UPLOAD_DIR = "/tmp/ai-uploads";
    private static final long MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
    
    static {
        // Create upload directory if it doesn't exist
        try {
            Files.createDirectories(Paths.get(UPLOAD_DIR));
        } catch (IOException e) {
            log.error("Failed to create upload directory: {}", e.getMessage());
        }
    }

    // Process uploaded file and extract content based on file type
    public ChatAttachment processFile(MultipartFile file, String sessionId, Long messageId) {
        log.info("Processing file: {} for session: {}", file.getOriginalFilename(), sessionId);
        
        // Validate file
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("File is empty or null");
        }
        
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException("File size exceeds maximum limit of 10MB");
        }
        
        String originalFilename = file.getOriginalFilename();
        String fileExtension = getFileExtension(originalFilename);
        String fileType = determineFileType(fileExtension);
        
        // Ensure upload directory exists
        try {
            Files.createDirectories(Paths.get(UPLOAD_DIR));
        } catch (IOException e) {
            log.error("Failed to create upload directory: {}", e.getMessage());
            throw new RuntimeException("Failed to create upload directory: " + e.getMessage(), e);
        }
        
        // Generate unique filename
        String uniqueFilename = UUID.randomUUID().toString() + "_" + originalFilename;
        Path filePath = Paths.get(UPLOAD_DIR, uniqueFilename);
        
        try {
            // Save file to disk
            Files.copy(file.getInputStream(), filePath);
            log.info("File saved successfully to: {}", filePath);
            
            // Create attachment record
            ChatAttachment attachment = ChatAttachment.builder()
                    .sessionId(sessionId)
                    .messageId(messageId)
                    .fileName(originalFilename)
                    .fileType(fileType)
                    .fileSize(file.getSize())
                    .filePath(filePath.toString())
                    .extractionStatus("processing")
                    .build();
            
            attachment = attachmentRepository.save(attachment);
            
            // Extract content based on file type
            String extractedContent = extractContent(filePath.toFile(), fileType);
            attachment.setExtractedContent(extractedContent);
            attachment.setExtractionStatus("completed");
            
            return attachmentRepository.save(attachment);
            
        } catch (IOException e) {
            log.error("Failed to save file: {}", e.getMessage());
            throw new RuntimeException("Failed to process file: " + e.getMessage(), e);
        }
    }

    // Extract content from file based on its type
    private String extractContent(File file, String fileType) {
        try {
            switch (fileType.toLowerCase()) {
                case "pdf":
                    return extractPdfContent(file);
                case "image":
                    return extractImageContent(file);
                case "document":
                    return extractDocumentContent(file);
                case "csv":
                    return extractCsvContent(file);
                case "text":
                    return extractTextContent(file);
                default:
                    log.warn("Unsupported file type: {}", fileType);
                    return "[Unsupported file type: " + fileType + "]";
            }
        } catch (Exception e) {
            log.error("Failed to extract content from file: {}", e.getMessage());
            return "[Error extracting content: " + e.getMessage() + "]";
        }
    }

    // Extract text from PDF files
    private String extractPdfContent(File file) {
        log.info("Extracting PDF content from: {}", file.getName());
        StringBuilder content = new StringBuilder();
        
        try (PDDocument document = Loader.loadPDF(file)) {
            PDFTextStripper stripper = new PDFTextStripper();
            stripper.setSortByPosition(true);
            stripper.setStartPage(1);
            stripper.setEndPage(document.getNumberOfPages());
            
            String text = stripper.getText(document);
            content.append("[PDF Document Content - ").append(file.getName()).append("]\n\n");
            content.append(text);
            content.append("\n\n[End of PDF Content]");
        } catch (IOException e) {
            log.error("Failed to extract PDF content: {}", e.getMessage());
            return "[PDF: " + file.getName() + " - Could not extract text: " + e.getMessage() + "]";
        }
        
        return content.toString();
    }

    // Extract text from images using OCR (Tesseract)
    private String extractImageContent(File file) throws TesseractException, IOException {
        log.info("Extracting image content (OCR) from: {}", file.getName());
        
        try {
            Tesseract tesseract = new Tesseract();
            
            // Try common tessdata paths
            String[] possibleDatapaths = {
                "/usr/share/tesseract-ocr/5/tessdata",
                "/usr/share/tesseract-ocr/4/tessdata",
                "/usr/share/tessdata",
                "/usr/local/share/tessdata"
            };
            
            String datapath = null;
            for (String path : possibleDatapaths) {
                if (Files.exists(Paths.get(path))) {
                    datapath = path;
                    break;
                }
            }
            
            if (datapath == null) {
                log.warn("Tesseract tessdata not found. Skipping OCR for image: {}", file.getName());
                return "[Image: " + file.getName() + " (OCR not available - Tesseract data files not found)]";
            }
            
            tesseract.setDatapath(datapath);
            tesseract.setLanguage("eng");
            
            BufferedImage image = ImageIO.read(file);
            if (image == null) {
                return "[Could not read image file: " + file.getName() + "]";
            }
            
            String text = tesseract.doOCR(image);
            
            StringBuilder content = new StringBuilder();
            content.append("[Image Content - OCR Extracted Text - ").append(file.getName()).append("]\n\n");
            content.append(text);
            content.append("\n\n[End of Image Content]");
            
            return content.toString();
        } catch (Exception e) {
            log.error("OCR failed for image {}: {}", file.getName(), e.getMessage());
            return "[Image: " + file.getName() + " (OCR failed: " + e.getMessage() + ")]";
        }
    }

    // Extract text from DOC/DOCX files
    private String extractDocumentContent(File file) {
        log.info("Extracting document content from: {}", file.getName());
        StringBuilder content = new StringBuilder();
        
        String fileName = file.getName().toLowerCase();
        
        try {
            if (fileName.endsWith(".docx")) {
                // Handle DOCX (Office Open XML)
                try (FileInputStream fis = new FileInputStream(file);
                     XWPFDocument document = new XWPFDocument(fis)) {
                    
                    content.append("[Document Content - ").append(file.getName()).append("]\n\n");
                    
                    List<XWPFParagraph> paragraphs = document.getParagraphs();
                    for (XWPFParagraph paragraph : paragraphs) {
                        String text = paragraph.getText();
                        if (text != null && !text.trim().isEmpty()) {
                            content.append(text).append("\n");
                        }
                    }
                    
                    content.append("\n[End of Document Content]");
                }
            } else if (fileName.endsWith(".doc")) {
                // Handle DOC (older Word format)
                try (FileInputStream fis = new FileInputStream(file);
                     HWPFDocument document = new HWPFDocument(fis);
                     WordExtractor extractor = new WordExtractor(document)) {
                    
                    content.append("[Document Content - ").append(file.getName()).append("]\n\n");
                    content.append(extractor.getText());
                    content.append("\n\n[End of Document Content]");
                }
            }
            
            return content.toString();
        } catch (Exception e) {
            log.error("Failed to extract document content: {}", e.getMessage());
            return "[Document: " + file.getName() + " - Could not extract text: " + e.getMessage() + "]";
        }
    }

    // Extract content from CSV files
    private String extractCsvContent(File file) {
        log.info("Extracting CSV content from: {}", file.getName());
        StringBuilder content = new StringBuilder();
        
        try (BufferedReader reader = new BufferedReader(new FileReader(file))) {
            content.append("[CSV Content - ").append(file.getName()).append("]\n\n");
            
            String line;
            int rowCount = 0;
            while ((line = reader.readLine()) != null && rowCount < 1000) { // Limit to 1000 rows
                content.append(line).append("\n");
                rowCount++;
            }
            
            if (rowCount >= 1000) {
                content.append("\n[... CSV truncated after 1000 rows ...]\n");
            }
            
            content.append("\n[End of CSV Content - Total rows: ").append(rowCount).append("]");
        } catch (IOException e) {
            log.error("Failed to extract CSV content: {}", e.getMessage());
            return "[CSV: " + file.getName() + " - Could not read file: " + e.getMessage() + "]";
        }
        
        return content.toString();
    }

    // Extract content from plain text files
    private String extractTextContent(File file) {
        log.info("Extracting text content from: {}", file.getName());
        StringBuilder content = new StringBuilder();
        
        try (BufferedReader reader = new BufferedReader(new FileReader(file))) {
            content.append("[Text File Content - ").append(file.getName()).append("]\n\n");
            
            String line;
            while ((line = reader.readLine()) != null) {
                content.append(line).append("\n");
            }
            
            content.append("\n[End of Text File Content]");
        } catch (IOException e) {
            log.error("Failed to extract text content: {}", e.getMessage());
            return "[Text File: " + file.getName() + " - Could not read file: " + e.getMessage() + "]";
        }
        
        return content.toString();
    }

    // Get file extension from filename
    private String getFileExtension(String filename) {
        if (filename == null || !filename.contains(".")) {
            return "";
        }
        return filename.substring(filename.lastIndexOf(".") + 1).toLowerCase();
    }

    // Determine file type based on extension
    private String determineFileType(String extension) {
        switch (extension) {
            case "pdf":
                return "pdf";
            case "jpg":
            case "jpeg":
            case "png":
            case "gif":
            case "bmp":
            case "tiff":
            case "tif":
                return "image";
            case "doc":
            case "docx":
                return "document";
            case "csv":
                return "csv";
            case "txt":
            case "log":
            case "md":
            case "json":
            case "xml":
            case "html":
            case "htm":
            case "properties":
            case "yaml":
            case "yml":
                return "text";
            default:
                return "unknown";
        }
    }

    // Get attachments for a session
    public List<ChatAttachment> getSessionAttachments(String sessionId) {
        return attachmentRepository.findBySessionId(sessionId);
    }

    // Delete attachment by ID
    public void deleteAttachment(Long attachmentId) {
        ChatAttachment attachment = attachmentRepository.findById(attachmentId)
                .orElseThrow(() -> new RuntimeException("Attachment not found"));
        
        // Delete file from disk
        try {
            Files.deleteIfExists(Paths.get(attachment.getFilePath()));
        } catch (IOException e) {
            log.error("Failed to delete file: {}", e.getMessage());
        }
        
        // Delete from database
        attachmentRepository.delete(attachment);
    }

    // Get attachment content for AI processing
    public String getAttachmentContentForAI(Long attachmentId) {
        ChatAttachment attachment = attachmentRepository.findById(attachmentId)
                .orElseThrow(() -> new RuntimeException("Attachment not found"));
        
        StringBuilder aiContent = new StringBuilder();
        aiContent.append("=== File: ").append(attachment.getFileName()).append(" ===\n");
        aiContent.append("Type: ").append(attachment.getFileType()).append("\n");
        aiContent.append("Size: ").append(formatFileSize(attachment.getFileSize())).append("\n");
        aiContent.append("Status: ").append(attachment.getExtractionStatus()).append("\n\n");
        
        if (attachment.getExtractedContent() != null && !attachment.getExtractedContent().isEmpty()) {
            aiContent.append("Content:\n");
            aiContent.append(attachment.getExtractedContent());
        } else {
            aiContent.append("[No content extracted]");
        }
        
        aiContent.append("\n\n=== End of File ===\n");
        
        return aiContent.toString();
    }

    // Format file size to human readable format
    private String formatFileSize(long bytes) {
        if (bytes < 1024) return bytes + " B";
        if (bytes < 1024 * 1024) return String.format("%.2f KB", bytes / 1024.0);
        return String.format("%.2f MB", bytes / (1024.0 * 1024.0));
    }
}
