package com.vegaops.vegaopsidentityservice.service;

import com.vegaops.vegaopsidentityservice.domain.entity.User;
import com.vegaops.vegaopsidentityservice.domain.enums.UserStatus;
import com.vegaops.vegaopsidentityservice.integration.userservice.UserServiceClient;
import com.vegaops.vegaopsidentityservice.integration.userservice.dto.PageResponse;
import com.vegaops.vegaopsidentityservice.integration.userservice.dto.UserServiceUserDto;
import com.vegaops.vegaopsidentityservice.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class UserSyncService {
    private final UserRepository userRepository;
    private final UserServiceClient userServiceClient;

    @org.springframework.beans.factory.annotation.Value("${integration.user-sync.enabled:false}")
    private boolean syncEnabled;

    public Map<String, Object> syncFromUserService() {
        int page = 0;
        int size = 200;
        int created = 0;
        int updated = 0;
        int replaced = 0;
        int total = 0;

        while (true) {
            PageResponse<UserServiceUserDto> response = userServiceClient.fetchUsers(page, size);
            if (response == null || response.getContent() == null) {
                break;
            }

            var content = response.getContent();
            for (int i = 0; i < content.size(); i++) {
                UserServiceUserDto dto = content.get(i);
                SyncOutcome outcome = upsertUser(dto);
                total++;
                if (outcome == SyncOutcome.CREATED) {
                    created++;
                } else if (outcome == SyncOutcome.REPLACED) {
                    replaced++;
                } else if (outcome == SyncOutcome.UPDATED) {
                    updated++;
                }
            }

            if (response.getTotalPages() <= 0 || page >= response.getTotalPages() - 1) {
                break;
            }
            page++;
        }

        Map<String, Object> result = new HashMap<>();
        result.put("total", total);
        result.put("created", created);
        result.put("updated", updated);
        result.put("replaced", replaced);
        return result;
    }

    private SyncOutcome upsertUser(UserServiceUserDto dto) {
        Optional<User> existing = findExisting(dto);
        UserStatus status = resolveStatus(dto);
        String displayName = buildDisplayName(dto);
        String upn = dto.getAdUsername() != null && !dto.getAdUsername().isBlank()
                ? dto.getAdUsername()
                : dto.getEmail();

        if (existing.isEmpty()) {
            User user = buildUser(dto, status, displayName, upn);
            userRepository.save(user);
            return SyncOutcome.CREATED;
        }

        User user = existing.get();
        if (dto.getId() != null && !dto.getId().equals(user.getId())) {
            userRepository.delete(user);
            User replacement = buildUser(dto, status, displayName, upn);
            userRepository.save(replacement);
            return SyncOutcome.REPLACED;
        }

        user.setUsername(dto.getUsername());
        user.setEmail(dto.getEmail());
        user.setDisplayName(displayName);
        user.setUserPrincipalName(upn);
        user.setKeycloakId(dto.getKeycloakId());
        user.setAdObjectId(dto.getAdObjectGuid());
        user.setDepartment(dto.getAdDepartment());
        user.setJobTitle(dto.getAdJobTitle());
        user.setMfaEnabled(dto.getMfaEnabled());
        user.setLastLogin(dto.getLastLogin());
        user.setStatus(status);
        userRepository.save(user);
        return SyncOutcome.UPDATED;
    }

    private Optional<User> findExisting(UserServiceUserDto dto) {
        if (dto.getKeycloakId() != null && !dto.getKeycloakId().isBlank()) {
            Optional<User> byKeycloak = userRepository.findForUpdateByKeycloakId(dto.getKeycloakId());
            if (byKeycloak.isPresent()) {
                return byKeycloak;
            }
        }
        if (dto.getEmail() != null && !dto.getEmail().isBlank()) {
            Optional<User> byEmail = userRepository.findForUpdateByEmail(dto.getEmail());
            if (byEmail.isPresent()) {
                return byEmail;
            }
        }
        if (dto.getUsername() != null && !dto.getUsername().isBlank()) {
            return userRepository.findForUpdateByUsername(dto.getUsername());
        }
        return Optional.empty();
    }

    private User buildUser(UserServiceUserDto dto, UserStatus status, String displayName, String upn) {
        // Do NOT set id when dto.getId() is null — let @GeneratedValue handle it.
        // Setting a manual UUID forces Spring Data to call merge() instead of persist(),
        // which throws StaleObjectStateException when no matching row exists yet.
        User.UserBuilder builder = User.builder()
                .username(dto.getUsername())
                .email(dto.getEmail())
                .displayName(displayName)
                .userPrincipalName(upn)
                .keycloakId(dto.getKeycloakId())
                .adObjectId(dto.getAdObjectGuid())
                .department(dto.getAdDepartment())
                .jobTitle(dto.getAdJobTitle())
                .mfaEnabled(dto.getMfaEnabled())
                .lastLogin(dto.getLastLogin())
                .status(status);
        if (dto.getId() != null) {
            builder.id(dto.getId());
        }
        return builder.build();
    }

    private UserStatus resolveStatus(UserServiceUserDto dto) {
        if (Boolean.FALSE.equals(dto.getEnabled())) {
            return UserStatus.DISABLED;
        }
        return UserStatus.ACTIVE;
    }

    private String buildDisplayName(UserServiceUserDto dto) {
        String first = dto.getFirstName();
        String last = dto.getLastName();
        if (first != null && !first.isBlank() && last != null && !last.isBlank()) {
            return first + " " + last;
        }
        return dto.getUsername();
    }

    @Transactional
    public void upsertSingleUser(UserServiceUserDto dto) {
        upsertUser(dto);
    }

    private enum SyncOutcome {
        CREATED,
        UPDATED,
        REPLACED
    }

    @Scheduled(cron = "${integration.user-sync.cron:0 */30 * * * *}")
    public void scheduledSync() {
        if (!syncEnabled) {
            return;
        }
        try {
            Map<String, Object> result = syncFromUserService();
            log.info("User sync completed: {}", result);
        } catch (Exception e) {
            log.error("User sync failed: {}", e.getMessage());
        }
    }
}
