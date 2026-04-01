package com.vegaops.ticketservice.dto.response;

import com.vegaops.ticketservice.entity.enums.*;
import lombok.*;
import lombok.experimental.SuperBuilder;
import java.time.LocalDateTime;
import java.util.*;


@Data
@SuperBuilder
@NoArgsConstructor
@AllArgsConstructor
public class TicketResponse {

    private UUID id;
    private String ticketNumber;
    private String subject;
    private String description;

    private TicketStatus status;
    private String statusDisplayName;

    private TicketPriority priority;
    private String priorityDisplayName;

    private TicketCategory category;
    private String categoryDisplayName;

    private TicketSource source;
    private String sourceDisplayName;

    // Requester
    private String requesterId;
    private String requesterName;
    private String requesterEmail;
    private String requesterDepartment;
    private String requesterLocation;

    // Assignment
    private String assigneeId;
    private String assigneeName;
    private String assigneeEmail;
    private String teamId;
    private String teamName;
    private boolean isAssigned;

    // SLA
    private LocalDateTime slaResponseDeadline;
    private LocalDateTime slaResolutionDeadline;
    private boolean slaResponseBreached;
    private boolean slaResolutionBreached;
    private String slaStatus; // ON_TRACK, AT_RISK, BREACHED
    private long slaResponseRemainingMinutes;
    private long slaResolutionRemainingMinutes;

    // Timestamps
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime firstResponseAt;
    private LocalDateTime resolvedAt;
    private LocalDateTime closedAt;

    // Resolution
    private String resolution;
    private String resolutionCode;
    private String rootCause;

    // Related
    private String assetId;
    private String assetName;
    private String relatedTicketId;
    private String parentTicketId;

    // Escalation
    private int escalationLevel;
    private LocalDateTime lastEscalatedAt;
    private String escalatedTo;

    // Tags & Custom
    private List<String> tags;
    private Map<String, Object> customFields;

    // Counts
    private int commentCount;
    private int publicCommentCount;
    private int attachmentCount;

    // Compliance
    private boolean complianceViolation;
    private String complianceViolationReason;
    private String complianceViolationType;
    private LocalDateTime complianceFiledAt;
    private String complianceFiledBy;
    private String complianceFiledByName;

    // Satisfaction
    private Integer satisfactionRating;
    private String satisfactionComment;

    // Computed
    private long ageInHours;
    private boolean isOverdue;
    private boolean isOpen;

    // SuperOps integration
    private String superOpsClientId;
    private String superOpsClientName;
    private String superOpsTicketId;
    private String superOpsDisplayId;
    private String superOpsTechnicianId;
    private String superOpsTechnicianName;
    private String superOpsTicketType;
    private String superOpsSiteName;
    private String superOpsSlaName;
    private String superOpsFirstResponseDue;
    private String superOpsFirstResponseTime;
    private Boolean superOpsFirstResponseViolated;
    private String superOpsResolutionDue;
    private String superOpsResolutionTime;
    private Boolean superOpsResolutionViolated;
}
