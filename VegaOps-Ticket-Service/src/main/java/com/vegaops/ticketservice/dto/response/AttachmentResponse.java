package com.vegaops.ticketservice.dto.response;

import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
public class AttachmentResponse {

    private UUID id;
    private String fileName;
    private String originalFileName;
    private String contentType;
    private long fileSize;
    private String fileSizeFormatted;
    private String downloadUrl;
    private String uploadedById;
    private String uploadedByName;
    private LocalDateTime uploadedAt;
}