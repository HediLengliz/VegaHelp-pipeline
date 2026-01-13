-- ═══════════════════════════════════════════════════════════════════
-- DEFAULT SLA POLICIES
-- ═══════════════════════════════════════════════════════════════════

INSERT INTO sla_policies (id, name, description, priority, response_time_minutes, resolution_time_minutes, escalation_time_minutes, business_hours_only, enabled)
VALUES
    (gen_random_uuid(), 'Critical Priority SLA', 'SLA for critical priority tickets', 'CRITICAL', 60, 240, 30, FALSE, TRUE),
    (gen_random_uuid(), 'High Priority SLA', 'SLA for high priority tickets', 'HIGH', 480, 960, 240, TRUE, TRUE),
    (gen_random_uuid(), 'Medium Priority SLA', 'SLA for medium priority tickets', 'MEDIUM', 1440, 1440, 720, TRUE, TRUE),
    (gen_random_uuid(), 'Low Priority SLA', 'SLA for low priority tickets', 'LOW', 4320, 2880, 1440, TRUE, TRUE);