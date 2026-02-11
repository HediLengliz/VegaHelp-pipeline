package com.vegaops.aiservice.service;

import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.element.Paragraph;
import com.itextpdf.layout.properties.TextAlignment;
import com.opencsv.CSVWriter;
import com.vegaops.aiservice.entity.ChatMessage;
import com.vegaops.aiservice.entity.ChatSession;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.poi.xwpf.usermodel.*;
import org.springframework.stereotype.Service;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
@Slf4j
@RequiredArgsConstructor
public class ExportService {

    private final ChatHistoryService chatHistoryService;
    
    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    public enum ExportFormat {
        CSV, DOC, PDF, TXT
    }

    // Export chat session to specified format
    public byte[] exportChat(String sessionId, String userId, ExportFormat format) {
        log.info("Exporting chat session {} as {}", sessionId, format);
        
        ChatSession session = chatHistoryService.getSessionWithMessages(sessionId, userId)
                .orElseThrow(() -> new RuntimeException("Chat session not found"));
        
        switch (format) {
            case CSV:
                return exportAsCsv(session);
            case DOC:
                return exportAsDoc(session);
            case PDF:
                return exportAsPdf(session);
            case TXT:
                return exportAsTxt(session);
            default:
                throw new IllegalArgumentException("Unsupported export format: " + format);
        }
    }

    // Export as CSV format
    private byte[] exportAsCsv(ChatSession session) {
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream();
             OutputStreamWriter osw = new OutputStreamWriter(baos, StandardCharsets.UTF_8);
             CSVWriter csvWriter = new CSVWriter(osw)) {
            
            // Write header
            String[] header = {"Timestamp", "Role", "Message", "Has Attachments"};
            csvWriter.writeNext(header);
            
            // Write session info
            String[] sessionInfo = {"", "SESSION INFO", "Title: " + session.getTitle(), ""};
            csvWriter.writeNext(sessionInfo);
            String[] sessionId = {"", "", "Session ID: " + session.getSessionId(), ""};
            csvWriter.writeNext(sessionId);
            String[] createdAt = {"", "", "Created: " + session.getCreatedAt().format(DATE_FORMATTER), ""};
            csvWriter.writeNext(createdAt);
            csvWriter.writeNext(new String[]{"", "", "", ""}); // Empty row
            
            // Write messages
            for (ChatMessage message : session.getMessages()) {
                String[] row = {
                    message.getTimestamp().format(DATE_FORMATTER),
                    message.getRole(),
                    message.getContent(),
                    message.getHasAttachments() != null && message.getHasAttachments() ? "Yes" : "No"
                };
                csvWriter.writeNext(row);
            }
            
            csvWriter.flush();
            return baos.toByteArray();
            
        } catch (IOException e) {
            log.error("Failed to export as CSV: {}", e.getMessage());
            throw new RuntimeException("Failed to export as CSV", e);
        }
    }

    // Export as DOCX format
    private byte[] exportAsDoc(ChatSession session) {
        try (XWPFDocument document = new XWPFDocument();
             ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            
            // Title
            XWPFParagraph title = document.createParagraph();
            title.setAlignment(ParagraphAlignment.CENTER);
            XWPFRun titleRun = title.createRun();
            titleRun.setBold(true);
            titleRun.setFontSize(18);
            titleRun.setText("Chat Export: " + session.getTitle());
            
            // Session info
            XWPFParagraph info = document.createParagraph();
            info.setAlignment(ParagraphAlignment.LEFT);
            XWPFRun infoRun = info.createRun();
            infoRun.setFontSize(10);
            infoRun.setText("Session ID: " + session.getSessionId());
            infoRun.addBreak();
            infoRun.setText("Created: " + session.getCreatedAt().format(DATE_FORMATTER));
            infoRun.addBreak();
            infoRun.setText("Exported: " + java.time.LocalDateTime.now().format(DATE_FORMATTER));
            
            // Add separator line
            document.createParagraph().createRun().addBreak();
            
            // Messages
            for (ChatMessage message : session.getMessages()) {
                XWPFParagraph msgPara = document.createParagraph();
                msgPara.setSpacingAfter(200);
                
                // Role and timestamp
                XWPFRun headerRun = msgPara.createRun();
                headerRun.setBold(true);
                headerRun.setFontSize(11);
                String role = message.getRole().equalsIgnoreCase("user") ? "You" : "AI Assistant";
                headerRun.setText(role + " - " + message.getTimestamp().format(DATE_FORMATTER));
                
                // Content
                XWPFParagraph contentPara = document.createParagraph();
                contentPara.setSpacingAfter(100);
                XWPFRun contentRun = contentPara.createRun();
                contentRun.setFontSize(11);
                contentRun.setText(message.getContent());
                
                // Attachments indicator
                if (message.getHasAttachments() != null && message.getHasAttachments()) {
                    XWPFParagraph attachPara = document.createParagraph();
                    XWPFRun attachRun = attachPara.createRun();
                    attachRun.setItalic(true);
                    attachRun.setFontSize(9);
                    attachRun.setText("[Has attachments]");
                }
                
                // Separator
                document.createParagraph().createRun().addBreak();
            }
            
            document.write(baos);
            return baos.toByteArray();
            
        } catch (IOException e) {
            log.error("Failed to export as DOC: {}", e.getMessage());
            throw new RuntimeException("Failed to export as DOC", e);
        }
    }

    // Export as PDF format
    private byte[] exportAsPdf(ChatSession session) {
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            
            PdfWriter writer = new PdfWriter(baos);
            PdfDocument pdfDoc = new PdfDocument(writer);
            Document document = new Document(pdfDoc);
            
            // Title
            Paragraph title = new Paragraph("Chat Export: " + session.getTitle())
                    .setTextAlignment(TextAlignment.CENTER)
                    .setFontSize(18)
                    .setBold();
            document.add(title);
            
            // Session info
            Paragraph info = new Paragraph()
                    .add("Session ID: " + session.getSessionId() + "\n")
                    .add("Created: " + session.getCreatedAt().format(DATE_FORMATTER) + "\n")
                    .add("Exported: " + java.time.LocalDateTime.now().format(DATE_FORMATTER))
                    .setFontSize(10);
            document.add(info);
            
            document.add(new Paragraph("\n"));
            
            // Messages
            for (ChatMessage message : session.getMessages()) {
                String role = message.getRole().equalsIgnoreCase("user") ? "You" : "AI Assistant";
                
                // Header with role and timestamp
                Paragraph header = new Paragraph(role + " - " + message.getTimestamp().format(DATE_FORMATTER))
                        .setBold()
                        .setFontSize(11);
                document.add(header);
                
                // Content
                Paragraph content = new Paragraph(message.getContent())
                        .setFontSize(11);
                document.add(content);
                
                // Attachments indicator
                if (message.getHasAttachments() != null && message.getHasAttachments()) {
                    Paragraph attach = new Paragraph("[Has attachments]")
                            .setItalic()
                            .setFontSize(9);
                    document.add(attach);
                }
                
                document.add(new Paragraph("\n"));
            }
            
            document.close();
            return baos.toByteArray();
            
        } catch (IOException e) {
            log.error("Failed to export as PDF: {}", e.getMessage());
            throw new RuntimeException("Failed to export as PDF", e);
        }
    }

    // Export as TXT format
    private byte[] exportAsTxt(ChatSession session) {
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream();
             OutputStreamWriter osw = new OutputStreamWriter(baos, StandardCharsets.UTF_8);
             BufferedWriter writer = new BufferedWriter(osw)) {
            
            // Header
            writer.write("=================================================================\n");
            writer.write("  CHAT EXPORT: " + session.getTitle() + "\n");
            writer.write("=================================================================\n\n");
            
            // Session info
            writer.write("Session ID: " + session.getSessionId() + "\n");
            writer.write("Created: " + session.getCreatedAt().format(DATE_FORMATTER) + "\n");
            writer.write("Exported: " + java.time.LocalDateTime.now().format(DATE_FORMATTER) + "\n");
            writer.write("Total Messages: " + session.getMessages().size() + "\n\n");
            writer.write("-----------------------------------------------------------------\n\n");
            
            // Messages
            for (ChatMessage message : session.getMessages()) {
                String role = message.getRole().equalsIgnoreCase("user") ? "YOU" : "AI ASSISTANT";
                
                writer.write("[" + message.getTimestamp().format(DATE_FORMATTER) + "] ");
                writer.write(role + ":\n");
                writer.write(message.getContent());
                writer.write("\n");
                
                if (message.getHasAttachments() != null && message.getHasAttachments()) {
                    writer.write("\n[Has attachments]\n");
                }
                
                writer.write("\n---\n\n");
            }
            
            writer.write("=================================================================\n");
            writer.write("  END OF CHAT EXPORT\n");
            writer.write("=================================================================\n");
            
            writer.flush();
            return baos.toByteArray();
            
        } catch (IOException e) {
            log.error("Failed to export as TXT: {}", e.getMessage());
            throw new RuntimeException("Failed to export as TXT", e);
        }
    }

    // Get content type for export format
    public String getContentType(ExportFormat format) {
        switch (format) {
            case CSV:
                return "text/csv";
            case DOC:
                return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
            case PDF:
                return "application/pdf";
            case TXT:
                return "text/plain";
            default:
                return "application/octet-stream";
        }
    }

    // Get file extension for export format
    public String getFileExtension(ExportFormat format) {
        switch (format) {
            case CSV:
                return "csv";
            case DOC:
                return "docx";
            case PDF:
                return "pdf";
            case TXT:
                return "txt";
            default:
                return "bin";
        }
    }
}
