package com.vegaops.vegaopsidentityservice.controller;

import com.vegaops.vegaopsidentityservice.domain.entity.User;
import com.vegaops.vegaopsidentityservice.integration.userservice.UserServiceClient;
import com.vegaops.vegaopsidentityservice.integration.userservice.dto.UserServiceUserDto;
import com.vegaops.vegaopsidentityservice.repository.UserRepository;
import com.vegaops.vegaopsidentityservice.service.UserSyncService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/identity")
@RequiredArgsConstructor
@Slf4j
public class UserSyncController {
    private final UserSyncService userSyncService;
    private final UserServiceClient userServiceClient;
    private final UserRepository userRepository;

    @Value("${security.default-staff-password:${DEFAULT_STAFF_PASSWORD:}}")
    private String defaultStaffPassword;

    @PostMapping("/users/sync-from-users-service")
    public ResponseEntity<Map<String, Object>> syncFromUserService() {
        return ResponseEntity.ok(userSyncService.syncFromUserService());
    }

    @PostMapping("/users/upsert")
    public ResponseEntity<Map<String, String>> upsertUser(@RequestBody UserServiceUserDto dto) {
        userSyncService.upsertSingleUser(dto);
        return ResponseEntity.ok(Map.of("status", "ok"));
    }

    /**
     * Register an existing Azure AD user as a VegaOps staff member.
     * - Upserts into Identity Service DB (links Azure AD fields)
     * - Registers in User Service DB with default staff password from config
     * - Optionally assigns to a company if companyId query param is provided
     */
    @PostMapping("/users/add-to-staff")
    @Transactional
    public ResponseEntity<Map<String, Object>> addToStaff(
            @RequestBody UserServiceUserDto dto,
            @RequestParam(required = false) UUID companyId) {

        // 1. Upsert into Identity Service DB
        userSyncService.upsertSingleUser(dto);

        // 2. If companyId provided, assign the user to that company in Identity Service DB
        String identityUserId = null;
        if (companyId != null) {
            try {
                User identityUser = userRepository.findByEmail(dto.getEmail())
                        .or(() -> userRepository.findByUsername(dto.getUsername()))
                        .orElse(null);
                if (identityUser != null) {
                    identityUser.setCompanyId(companyId);
                    userRepository.save(identityUser);
                    identityUserId = identityUser.getId().toString();
                    log.info("Assigned user {} to company {}", dto.getEmail(), companyId);
                }
            } catch (Exception e) {
                log.warn("Could not assign {} to company {}: {}", dto.getEmail(), companyId, e.getMessage());
            }
        }

        // 3. Register in User Service DB
        boolean createdInUserService = false;
        String userServiceUserId = null;
        try {
            var created = userServiceClient.createUser(
                    dto.getUsername(),
                    dto.getEmail(),
                    dto.getFirstName(),
                    dto.getLastName(),
                    "USER",
                    defaultStaffPassword,
                    dto.getAdUsername(),
                    dto.getAdObjectGuid(),
                    dto.getAdDisplayName(),
                    dto.getAdDepartment(),
                    dto.getAdJobTitle()
            );
            if (created != null) {
                createdInUserService = true;
                userServiceUserId = created.getId() != null ? created.getId().toString() : null;
                log.info("Created VegaOps app user: {} (id={})", dto.getEmail(), userServiceUserId);
            }
        } catch (Exception e) {
            log.warn("Could not register {} in User Service (may already exist): {}", dto.getEmail(), e.getMessage());
        }

        Map<String, Object> result = new HashMap<>();
        result.put("status", "ok");
        result.put("identityUpserted", true);
        result.put("userServiceCreated", createdInUserService);
        if (identityUserId != null) result.put("identityUserId", identityUserId);
        if (userServiceUserId != null) result.put("userServiceUserId", userServiceUserId);
        if (companyId != null) result.put("assignedToCompany", companyId.toString());
        return ResponseEntity.ok(result);
    }
}
