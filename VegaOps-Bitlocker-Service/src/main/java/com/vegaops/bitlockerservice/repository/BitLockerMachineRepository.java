package com.vegaops.bitlockerservice.repository;

import com.vegaops.bitlockerservice.entity.BitLockerMachine;
import com.vegaops.bitlockerservice.entity.enums.BitlockerStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface BitLockerMachineRepository extends JpaRepository<BitLockerMachine, UUID> {

    Optional<BitLockerMachine> findByComputerName(String computerName);

    List<BitLockerMachine> findByUserId(String userId);

    List<BitLockerMachine> findByStatus(BitlockerStatus status);

    boolean existsByComputerName(String computerName);

    long countByStatus(BitlockerStatus status);

    List<BitLockerMachine> findByCompanyId(String companyId);

    Optional<BitLockerMachine> findBySuperOpsAssetId(String superOpsAssetId);
}
