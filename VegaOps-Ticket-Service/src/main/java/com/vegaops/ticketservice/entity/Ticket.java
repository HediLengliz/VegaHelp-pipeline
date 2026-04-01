package com.vegaops.ticketservice.entity;

import com.vegaops.ticketservice.entity.enums.TicketCategory;
import com.vegaops.ticketservice.entity.enums.TicketPriority;
import com.vegaops.ticketservice.entity.enums.TicketSource;
import com.vegaops.ticketservice.entity.enums.TicketStatus;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "tickets", indexes = {
        @Index(name = "idx_ticket_number", columnList = "ticketNumber", unique = true),
        @Index(name = "idx_ticket_status", columnList = "status"),
        @Index(name = "idx_ticket_priority", columnList = "priority"),
        @Index(name = "idx_ticket_category", columnList = "category"),
        @Index(name = "idx_ticket_assignee", columnList = "assigneeId"),
        @Index(name = "idx_ticket_requester", columnList = "requesterId"),
        @Index(name = "idx_ticket_team", columnList = "teamId"),
        @Index(name = "idx_ticket_created", columnList = "createdAt"),
        @Index(name = "idx_ticket_sla_response", columnList = "slaResponseDeadline"),
        @Index(name = "idx_ticket_sla_resolution", columnList = "slaResolutionDeadline")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Ticket {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(unique = true, nullable = false, length = 20)
    private String ticketNumber;

    @Column(nullable = false, length = 500)
    private String subject;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private TicketStatus status;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TicketPriority priority;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private TicketCategory category;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private TicketSource source;

    // REQUESTER INFORMATION
    @Column(nullable = false, length = 100)
    private String requesterId;

    @Column(nullable = false, length = 255)
    private String requesterName;

    @Column(length = 255)
    private String requesterEmail;

    @Column(length = 100)
    private String requesterDepartment;

    @Column(length = 50)
    private String requesterPhone;

    @Column(length = 255)
    private String requesterLocation;

    // ASSIGNMENT

    @Column(length = 100)
    private String assigneeId;

    @Column(length = 255)
    private String assigneeName;

    @Column(length = 255)
    private String assigneeEmail;

    @Column(length = 100)
    private String teamId;

    @Column(length = 255)
    private String teamName;

    // SLA TRACKING
    private LocalDateTime slaResponseDeadline;
    private LocalDateTime slaResolutionDeadline;

    @Column(nullable = false)
    @Builder.Default
    private boolean slaResponseBreached = false;

    @Column(nullable = false)
    @Builder.Default
    private boolean slaResolutionBreached = false;

    private LocalDateTime firstResponseAt;
    private LocalDateTime resolvedAt;
    private LocalDateTime closedAt;

    // RESOLUTION
    @Column(columnDefinition = "TEXT")
    private String resolution;

    @Column(length = 100)
    private String resolutionCode;

    @Column(length = 255)
    private String rootCause;

    // RELATED ITEMS
    @Column(length = 100)
    private String assetId;

    @Column(length = 255)
    private String assetName;

    @Column(length = 100)
    private String relatedTicketId;

    @Column(length = 100)
    private String parentTicketId;

    @Column(length = 100)
    private String superOpsTicketId;

    /** Human-readable SuperOps ticket number, e.g. "TKT-0042" */
    @Column(name = "superops_display_id", length = 50)
    private String superOpsDisplayId;

    @Column(name = "superops_client_id", length = 100)
    private String superOpsClientId;

    /** Human-readable client / company name from SuperOps */
    @Column(name = "superops_client_name", length = 255)
    private String superOpsClientName;

    /** INCIDENT or SERVICE_REQUEST — from SuperOps ticketType field */
    @Column(name = "superops_ticket_type", length = 30)
    private String superOpsTicketType;

    /** Location / site name from SuperOps site field */
    @Column(name = "superops_site_name", length = 255)
    private String superOpsSiteName;

    @Column(name = "superops_requester_id", length = 100)
    private String superOpsRequesterId;

    @Column(name = "superops_technician_id", length = 100)
    private String superOpsTechnicianId;

    /** Technician name from SuperOps */
    @Column(name = "superops_technician_name", length = 255)
    private String superOpsTechnicianName;

    /** SLA name from SuperOps (e.g. "VIP SLA", "Standard SLA") */
    @Column(name = "superops_sla_name", length = 255)
    private String superOpsSlaName;

    /** First response due time from SuperOps (ISO timestamp) */
    @Column(name = "superops_first_response_due")
    private String superOpsFirstResponseDue;

    /** First response time from SuperOps (ISO timestamp) */
    @Column(name = "superops_first_response_time")
    private String superOpsFirstResponseTime;

    /** Whether first response SLA was violated */
    @Column(name = "superops_first_response_violated")
    private Boolean superOpsFirstResponseViolated;

    /** Resolution due time from SuperOps (ISO timestamp) */
    @Column(name = "superops_resolution_due")
    private String superOpsResolutionDue;

    /** Resolution time from SuperOps (ISO timestamp) */
    @Column(name = "superops_resolution_time")
    private String superOpsResolutionTime;

    /** Whether resolution SLA was violated */
    @Column(name = "superops_resolution_violated")
    private Boolean superOpsResolutionViolated;

    /** PENDING_PUSH | SYNCED | PUSH_FAILED — updated by OutboxProcessor */
    @Column(name = "superops_sync_status", length = 20)
    private String superOpsSyncStatus;

    @Column(name = "superops_sync_error", columnDefinition = "TEXT")
    private String superOpsSyncError;

    // ESCALATION
    @Column(nullable = false)
    @Builder.Default
    private int escalationLevel = 0;

    private LocalDateTime lastEscalatedAt;

    @Column(length = 255)
    private String escalatedTo;

    // TAGS & CUSTOM FIELDS

    @ElementCollection
    @CollectionTable(name = "ticket_tags", joinColumns = @JoinColumn(name = "ticket_id"))
    @Column(name = "tag", length = 50)
    @Builder.Default
    private List<String> tags = new ArrayList<>();

    @Column(columnDefinition = "TEXT")
    private String customFields; // JSON

    // RELATIONSHIPS
    @OneToMany(mappedBy = "ticket", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @OrderBy("createdAt ASC")
    @Builder.Default
    private List<TicketComment> comments = new ArrayList<>();

    @OneToMany(mappedBy = "ticket", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @Builder.Default
    private List<TicketAttachment> attachments = new ArrayList<>();

    // AUDIT FIELDS
    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;

    @Column(length = 100)
    private String createdBy;

    @Column(length = 100)
    private String updatedBy;

    // HELPER METHODS
    public void addComment(TicketComment comment) {
        comments.add(comment);
        comment.setTicket(this);
    }

    public void removeComment(TicketComment comment) {
        comments.remove(comment);
        comment.setTicket(null);
    }

    public void addAttachment(TicketAttachment attachment) {
        attachments.add(attachment);
        attachment.setTicket(this);
    }

    public void removeAttachment(TicketAttachment attachment) {
        attachments.remove(attachment);
        attachment.setTicket(null);
    }

    public boolean isOpen() {
        return !status.isTerminal();
    }

    public boolean isClosed() {
        return status.isTerminal();
    }

    // COMPLIANCE
    @Column(name = "compliance_violation")
    @Builder.Default
    private boolean complianceViolation = false;

    @Column(name = "compliance_violation_reason", columnDefinition = "TEXT")
    private String complianceViolationReason;

    @Column(name = "compliance_filed_at")
    private LocalDateTime complianceFiledAt;

    @Column(name = "compliance_filed_by", length = 100)
    private String complianceFiledBy;

    @Column(name = "compliance_filed_by_name", length = 255)
    private String complianceFiledByName;

    // SATISFACTION SURVEY
    @Column(name = "satisfaction_rating")
    private Integer satisfactionRating; // 1-5 stars

    @Column(name = "satisfaction_comment", columnDefinition = "TEXT")
    private String satisfactionComment;

    @Column(name = "satisfaction_survey_sent")
    @Builder.Default
    private boolean satisfactionSurveySent = false;
}
