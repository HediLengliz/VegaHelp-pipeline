package com.vegaops.userservice.service;

import com.vegaops.userservice.domain.entity.User;
import com.vegaops.userservice.dto.response.UserDto;
import com.vegaops.userservice.exception.UserNotFoundException;
import com.vegaops.userservice.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

// Service for linking VegaOps web users to their Active Directory accounts. The AD objectGuid serves as the common uniq...
@Service
@RequiredArgsConstructor
@Slf4j
public class AdLinkingService {

    private final UserRepository userRepository;
    private final IdentityServiceClient identityServiceClient;

    // Manually link a web user to an AD account by AD username. Calls the Identity Service to verify the AD user exists and...
    @Transactional
    public UserDto linkAdAccount(UUID userId, String adUsername) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UserNotFoundException("User not found: " + userId));

        if (Boolean.TRUE.equals(user.getAdLinked())) {
            log.warn("User {} is already linked to AD account: {}", user.getUsername(), user.getAdUsername());
        }

        // Check if another web user is already linked to this AD account
        Optional<User> existingLink = userRepository.findByAdUsername(adUsername);
        if (existingLink.isPresent() && !existingLink.get().getId().equals(userId)) {
            throw new IllegalStateException(
                    "AD account '" + adUsername + "' is already linked to user: " + existingLink.get().getUsername());
        }

        // Fetch AD user info from Identity Service (which queries AD via SuperOps)
        IdentityServiceClient.AdUserInfo adInfo = identityServiceClient.getAdUserStatus(adUsername)
                .orElseThrow(() -> new UserNotFoundException(
                        "AD user not found: " + adUsername + ". Ensure the user exists in Active Directory."));

        // Link the accounts using objectGuid as the common key
        user.setAdUsername(adInfo.getUsername());
        user.setAdObjectGuid(adInfo.getObjectGuid());
        user.setAdDisplayName(adInfo.getDisplayName());
        user.setAdDepartment(adInfo.getDepartment());
        user.setAdJobTitle(adInfo.getTitle());
        user.setAdLinked(true);
        user.setAdLinkedAt(LocalDateTime.now());

        user = userRepository.save(user);
        log.info("Linked web user '{}' to AD account '{}' (objectGuid: {})",
                user.getUsername(), adInfo.getUsername(), adInfo.getObjectGuid());

        return UserDto.fromEntity(user);
    }

    // Auto-link a newly registered user by checking if their email or username matches an existing AD account. Called durin...
    @Transactional
    public void autoLinkByEmail(User user) {
        try {
            log.info("Attempting auto-link for new user: {} ({})", user.getUsername(), user.getEmail());

            // Try email first, then username
            Optional<IdentityServiceClient.AdUserInfo> adInfo = identityServiceClient.getAdUserStatus(user.getEmail());

            if (adInfo.isEmpty()) {
                adInfo = identityServiceClient.getAdUserStatus(user.getUsername());
            }

            if (adInfo.isPresent()) {
                IdentityServiceClient.AdUserInfo info = adInfo.get();

                // Check no other user is already linked to this AD account
                if (info.getObjectGuid() != null) {
                    Optional<User> existingLink = userRepository.findByAdObjectGuid(info.getObjectGuid());
                    if (existingLink.isPresent() && !existingLink.get().getId().equals(user.getId())) {
                        log.warn("AD account {} already linked to another user, skipping auto-link",
                                info.getUsername());
                        return;
                    }
                }

                user.setAdUsername(info.getUsername());
                user.setAdObjectGuid(info.getObjectGuid());
                user.setAdDisplayName(info.getDisplayName());
                user.setAdDepartment(info.getDepartment());
                user.setAdJobTitle(info.getTitle());
                user.setAdLinked(true);
                user.setAdLinkedAt(LocalDateTime.now());

                userRepository.save(user);
                log.info("Auto-linked user '{}' to AD account '{}' (objectGuid: {})",
                        user.getUsername(), info.getUsername(), info.getObjectGuid());
            } else {
                // Do NOT attempt to create a new AD user here — AuthService.register()
                // already handles AD creation. This method is a fallback for linking only.
                // Creating here would risk duplicate AD accounts if the first attempt
                // timed out but the script is still running on the DC.
                log.info("No matching AD account found for user: {} — " +
                        "AD creation was already attempted during registration. " +
                        "The user can be manually linked later via the admin panel.",
                        user.getUsername());
            }

        } catch (Exception e) {
            // Auto-link is best-effort; don't fail registration
            log.warn("Auto-link failed for user {}: {} — continuing as web-only user",
                    user.getUsername(), e.getMessage());
        }
    }

    // Remove the AD link from a web user.
    @Transactional
    public UserDto unlinkAdAccount(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UserNotFoundException("User not found: " + userId));

        String previousAdUsername = user.getAdUsername();

        user.setAdUsername(null);
        user.setAdObjectGuid(null);
        user.setAdDisplayName(null);
        user.setAdDepartment(null);
        user.setAdJobTitle(null);
        user.setAdLinked(false);
        user.setAdLinkedAt(null);

        user = userRepository.save(user);
        log.info("Unlinked web user '{}' from AD account '{}'", user.getUsername(), previousAdUsername);

        return UserDto.fromEntity(user);
    }

    // Refresh AD info for a linked user by re-querying the Identity Service.
    @Transactional
    public UserDto syncAdInfo(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UserNotFoundException("User not found: " + userId));

        if (!Boolean.TRUE.equals(user.getAdLinked()) || user.getAdUsername() == null) {
            throw new IllegalStateException("User is not linked to an AD account");
        }

        // Store adUsername in a final variable for lambda
        final String adUsername = user.getAdUsername();

        IdentityServiceClient.AdUserInfo adInfo = identityServiceClient.getAdUserStatus(adUsername)
                .orElseThrow(() -> new UserNotFoundException(
                        "AD user no longer found: " + adUsername));

        user.setAdDisplayName(adInfo.getDisplayName());
        user.setAdDepartment(adInfo.getDepartment());
        user.setAdJobTitle(adInfo.getTitle());
        // Update objectGuid in case it changed (unlikely but safe)
        if (adInfo.getObjectGuid() != null) {
            user.setAdObjectGuid(adInfo.getObjectGuid());
        }

        user = userRepository.save(user);
        log.info("Synced AD info for user '{}' from AD account '{}'", user.getUsername(), adUsername);

        return UserDto.fromEntity(user);
    }

    // Get live AD status for a linked user. Returns the raw AD status (locked, enabled, password expired, etc.)
    public Object getAdStatus(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UserNotFoundException("User not found: " + userId));

        if (!Boolean.TRUE.equals(user.getAdLinked()) || user.getAdUsername() == null) {
            throw new IllegalStateException("User is not linked to an AD account");
        }

        return identityServiceClient.getAdUserStatus(user.getAdUsername())
                .orElseThrow(() -> new UserNotFoundException(
                        "AD user not found: " + user.getAdUsername()));
    }
}
