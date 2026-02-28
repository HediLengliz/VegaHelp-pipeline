package com.vegaops.ticketservice.service;
import com.vegaops.ticketservice.entity.Ticket;
import com.vegaops.ticketservice.entity.TicketComment;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationService {
    private final JavaMailSender mailSender;

    @Value("${notification.email.enabled:false}")
    private boolean emailEnabled;

    @Value("${notification.email.from:noreply@vegaops.local}")
    private String fromEmail;

    @Value("${app.base-url:http://localhost:3000}")
    private String appBaseUrl;

    // Notify requester when ticket is created
    @Async
    public void notifyTicketCreated(Ticket ticket) {
        if (!emailEnabled || ticket.getRequesterEmail() == null) {
            log.debug("Email notification disabled or no requester email");
            return;
        }

        try {
            String subject = String.format("[%s] Ticket Created: %s",
                    ticket.getTicketNumber(), ticket.getSubject());

            String body = String.format("""
                    Hello %s,
                    
                    Your support ticket has been created successfully.
                    
                    Ticket Number: %s
                    Subject: %s
                    Priority: %s
                    Category: %s
                    
                    You can track your ticket at: %s/tickets/%s
                    
                    Our team will review your request and respond as soon as possible.
                    
                    Thank you,
                    VegaOps IT Support Team
                    """,
                    ticket.getRequesterName(),
                    ticket.getTicketNumber(),
                    ticket.getSubject(),
                    ticket.getPriority().getDisplayName(),
                    ticket.getCategory().getDisplayName(),
                    appBaseUrl,
                    ticket.getTicketNumber()
            );

            sendEmail(ticket.getRequesterEmail(), subject, body);
            log.info("Ticket creation notification sent to: {}", ticket.getRequesterEmail());

        } catch (Exception e) {
            log.error("Failed to send ticket creation notification: {}", e.getMessage());
        }
    }

    //Notify requester when comment is added
    @Async
    public void notifyRequesterOfComment(Ticket ticket, TicketComment comment) {
        if (!emailEnabled || ticket.getRequesterEmail() == null) {
            return;
        }

        try {
            String subject = String.format("[%s] New Response: %s",
                    ticket.getTicketNumber(), ticket.getSubject());

            String body = String.format("""
                    Hello %s,
                    
                    There is a new response on your support ticket.
                    
                    Ticket Number: %s
                    Subject: %s
                    
                    Response from %s:
                    ---
                    %s
                    ---
                    
                    View full ticket at: %s/tickets/%s
                    
                    Thank you,
                    VegaOps IT Support Team
                    """,
                    ticket.getRequesterName(),
                    ticket.getTicketNumber(),
                    ticket.getSubject(),
                    comment.getAuthorName(),
                    comment.getContent(),
                    appBaseUrl,
                    ticket.getTicketNumber()
            );

            sendEmail(ticket.getRequesterEmail(), subject, body);
            log.info("Comment notification sent to: {}", ticket.getRequesterEmail());

        } catch (Exception e) {
            log.error("Failed to send comment notification: {}", e.getMessage());
        }
    }

    //Notify assignee when ticket is assigned
    @Async
    public void notifyAssignee(Ticket ticket) {
        if (!emailEnabled || ticket.getAssigneeEmail() == null) {
            return;
        }

        try {
            String subject = String.format("[%s] Ticket Assigned: %s",
                    ticket.getTicketNumber(), ticket.getSubject());

            String body = String.format("""
                    Hello %s,
                    
                    A ticket has been assigned to you.
                    
                    Ticket Number: %s
                    Subject: %s
                    Priority: %s
                    Category: %s
                    Requester: %s
                    
                    Description:
                    %s
                    
                    View ticket at: %s/tickets/%s
                    
                    Thank you,
                    VegaOps IT Support Team
                    """,
                    ticket.getAssigneeName(),
                    ticket.getTicketNumber(),
                    ticket.getSubject(),
                    ticket.getPriority().getDisplayName(),
                    ticket.getCategory().getDisplayName(),
                    ticket.getRequesterName(),
                    ticket.getDescription() != null ? ticket.getDescription() : "No description provided",
                    appBaseUrl,
                    ticket.getTicketNumber()
            );

            sendEmail(ticket.getAssigneeEmail(), subject, body);
            log.info("Assignment notification sent to: {}", ticket.getAssigneeEmail());

        } catch (Exception e) {
            log.error("Failed to send assignment notification: {}", e.getMessage());
        }
    }

    // Notify requester when ticket is resolved
    @Async
    public void notifyTicketResolved(Ticket ticket) {
        if (!emailEnabled || ticket.getRequesterEmail() == null) {
            return;
        }

        try {
            String subject = String.format("[%s] Ticket Resolved: %s",
                    ticket.getTicketNumber(), ticket.getSubject());

            String body = String.format("""
                    Hello %s,
                    
                    Your support ticket has been resolved.
                    
                    Ticket Number: %s
                    Subject: %s
                    
                    Resolution:
                    %s
                    
                    If you have any further questions or the issue persists, 
                    please reply to this email or create a new ticket.
                    
                    View ticket at: %s/tickets/%s
                    
                    Thank you,
                    VegaOps IT Support Team
                    """,
                    ticket.getRequesterName(),
                    ticket.getTicketNumber(),
                    ticket.getSubject(),
                    ticket.getResolution() != null ? ticket.getResolution() : "Issue has been resolved.",
                    appBaseUrl,
                    ticket.getTicketNumber()
            );

            sendEmail(ticket.getRequesterEmail(), subject, body);
            log.info("Resolution notification sent to: {}", ticket.getRequesterEmail());

        } catch (Exception e) {
            log.error("Failed to send resolution notification: {}", e.getMessage());
        }
    }

    //Notify about SLA breach
    @Async
    public void notifySlaBreached(Ticket ticket, String breachType) {
        // TODO: Implement SLA breach notification (email to manager/team lead)
        log.warn("SLA {} breached for ticket: {}", breachType, ticket.getTicketNumber());
    }
    // HELPER METHODS
   // Send email
    private void sendEmail(String to, String subject, String body) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromEmail);
        message.setTo(to);
        message.setSubject(subject);
        message.setText(body);
        mailSender.send(message);
    }
}
