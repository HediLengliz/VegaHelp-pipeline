package com.vegaops.ticketservice.elasticsearch;

import com.vegaops.ticketservice.entity.Ticket;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.elasticsearch.annotations.Document;
import org.springframework.data.elasticsearch.annotations.Field;
import org.springframework.data.elasticsearch.annotations.FieldType;
import org.springframework.data.elasticsearch.annotations.Setting;

import java.time.LocalDateTime;

@Document(indexName = "tickets")
@Setting(shards = 1, replicas = 0)
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TicketDocument {

    @Id
    private String id;

    @Field(type = FieldType.Keyword)
    private String ticketNumber;

    @Field(type = FieldType.Text, analyzer = "standard")
    private String subject;

    @Field(type = FieldType.Text, analyzer = "standard")
    private String description;

    @Field(type = FieldType.Keyword)
    private String status;

    @Field(type = FieldType.Keyword)
    private String priority;

    @Field(type = FieldType.Keyword)
    private String category;

    @Field(type = FieldType.Keyword)
    private String source;

    @Field(type = FieldType.Text, analyzer = "standard")
    private String requesterName;

    @Field(type = FieldType.Keyword)
    private String requesterEmail;

    @Field(type = FieldType.Text, analyzer = "standard")
    private String requesterDepartment;

    @Field(type = FieldType.Text, analyzer = "standard")
    private String assigneeName;

    @Field(type = FieldType.Keyword)
    private String assigneeEmail;

    @Field(type = FieldType.Text, analyzer = "standard")
    private String teamName;

    @Field(type = FieldType.Text, analyzer = "standard")
    private String resolution;

    @Field(type = FieldType.Text, analyzer = "standard")
    private String assetName;

    @Field(type = FieldType.Keyword)
    private String superOpsDisplayId;

    @Field(type = FieldType.Keyword)
    private String superOpsClientId;

    @Field(type = FieldType.Date)
    private LocalDateTime createdAt;

    @Field(type = FieldType.Date)
    private LocalDateTime lastIndexedAt;

    public static TicketDocument from(Ticket ticket) {
        return TicketDocument.builder()
                .id(ticket.getId().toString())
                .ticketNumber(ticket.getTicketNumber())
                .subject(ticket.getSubject())
                .description(ticket.getDescription())
                .status(ticket.getStatus() != null ? ticket.getStatus().name() : null)
                .priority(ticket.getPriority() != null ? ticket.getPriority().name() : null)
                .category(ticket.getCategory() != null ? ticket.getCategory().name() : null)
                .source(ticket.getSource() != null ? ticket.getSource().name() : null)
                .requesterName(ticket.getRequesterName())
                .requesterEmail(ticket.getRequesterEmail())
                .requesterDepartment(ticket.getRequesterDepartment())
                .assigneeName(ticket.getAssigneeName())
                .assigneeEmail(ticket.getAssigneeEmail())
                .teamName(ticket.getTeamName())
                .resolution(ticket.getResolution())
                .assetName(ticket.getAssetName())
                .superOpsDisplayId(ticket.getSuperOpsDisplayId())
                .superOpsClientId(ticket.getSuperOpsClientId())
                .createdAt(ticket.getCreatedAt())
                .lastIndexedAt(LocalDateTime.now())
                .build();
    }
}
