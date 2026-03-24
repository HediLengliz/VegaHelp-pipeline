package com.vegaops.vegaopsidentityservice.repository;

import com.vegaops.vegaopsidentityservice.domain.entity.User;
import com.vegaops.vegaopsidentityservice.domain.enums.UserStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
@Repository
public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByUsername(String username);

    Optional<User> findByEmail(String email);

    Optional<User> findByKeycloakId(String keycloakId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<User> findForUpdateByEmail(String email);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<User> findForUpdateByUsername(String username);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<User> findForUpdateByKeycloakId(String keycloakId);

    Optional<User> findByAdObjectId(String adObjectId);

    Optional<User> findByUserPrincipalName(String upn);

    List<User> findByStatus(UserStatus status);

    List<User> findByDepartment(String department);

    boolean existsByUsername(String username);

    boolean existsByEmail(String email);

    List<User> findByCompanyId(UUID companyId);

    long countByCompanyId(UUID companyId);

    List<User> findByCompanyIdIsNull();
    Optional<User> findBySuperOpsUserId(String superOpsUserId);
}
