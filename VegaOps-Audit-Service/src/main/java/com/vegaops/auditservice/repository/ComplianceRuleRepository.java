package com.vegaops.auditservice.repository;
import com.vegaops.auditservice.entity.ComplianceRule;
import com.vegaops.auditservice.entity.enums.AuditAction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
@Repository
public interface ComplianceRuleRepository extends JpaRepository<ComplianceRule, UUID>{
    Optional<ComplianceRule> findByRuleCode(String ruleCode);

    List<ComplianceRule> findByEnabledTrue();

    List<ComplianceRule> findByStandard(String standard);

    List<ComplianceRule> findByCategory(String category);

    @Query("SELECT r FROM ComplianceRule r WHERE r.enabled = true AND :action MEMBER OF r.monitoredActions")
    List<ComplianceRule> findRulesForAction(@Param("action") AuditAction action);
}
