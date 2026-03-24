package com.vegaops.asset.service;

import com.vegaops.asset.dto.request.LocalAssetSyncRequest;
import com.vegaops.asset.entity.Asset;
import com.vegaops.asset.entity.StorageDevice;
import com.vegaops.asset.entity.enums.AssetStatus;
import com.vegaops.asset.entity.enums.AssetType;
import com.vegaops.asset.entity.enums.BitlockerStatus;
import com.vegaops.asset.repository.AssetRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class LocalAssetSyncService {

    private final AssetRepository assetRepository;

    @Transactional
    public Map<String, Object> processLocalAsset(LocalAssetSyncRequest req) {

        // ── Lookup existing asset ─────────────────────────────────────────────
        Optional<Asset> existing = Optional.empty();

        if (req.getSerialNumber() != null && !"UNKNOWN".equals(req.getSerialNumber())) {
            existing = assetRepository.findBySerialNumber(req.getSerialNumber());
        }
        if (existing.isEmpty() && req.getHostname() != null) {
            var byHostname = assetRepository.findByHostname(req.getHostname());
            if (!byHostname.isEmpty()) existing = Optional.of(byHostname.get(0));
        }

        Asset asset   = existing.orElse(new Asset());
        boolean isNew = existing.isEmpty();

        if (isNew) {
            asset.setAssetTag("LOCAL-" + (req.getHostname() != null ? req.getHostname() : "UNKNOWN"));
            asset.setStatus(AssetStatus.ACTIVE);
            asset.setAssetType(AssetType.WORKSTATION);
        }

        // ── Core identity ─────────────────────────────────────────────────────
        setIfNotNull(req.getHostname(),     asset::setHostname);
        setIfNotNull(req.getManufacturer(), asset::setManufacturer);
        setIfNotNull(req.getModel(),        asset::setModel);
        if (req.getSerialNumber() != null && !"UNKNOWN".equals(req.getSerialNumber()))
            asset.setSerialNumber(req.getSerialNumber());

        // ── User assignment ───────────────────────────────────────────────────
        if (req.getUsername() != null && !req.getUsername().isBlank()) {
            asset.setAssignedUserName(req.getUsername());
        }
        if (req.getDomain() != null) {
            asset.setDomainName(req.getDomain());
            asset.setDomainJoined(!req.getDomain().isBlank());
        }

        // ── CPU ───────────────────────────────────────────────────────────────
        if (req.getCpu() != null) {
            var cpu = req.getCpu();
            setIfNotNull(cpu.getManufacturer(), asset::setCpuManufacturer);
            setIfNotNull(cpu.getBrand(),        asset::setCpuName);
            setIfNotNull(cpu.getCores(),        asset::setCpuCores);
            setIfNotNull(cpu.getPhysicalCores(),asset::setCpuThreads);
            if (cpu.getSpeedGHz() != null)      asset.setCpuSpeedGHz(cpu.getSpeedGHz());
        }

        // ── Memory ────────────────────────────────────────────────────────────
        if (req.getMemory() != null && req.getMemory().getTotalBytes() != null) {
            long totalGB = req.getMemory().getTotalBytes() / (1024L * 1024 * 1024);
            asset.setTotalMemoryGB(totalGB);
        }

        // ── OS ───────────────────────────────────────────────────────────────
        if (req.getOs() != null) {
            var os = req.getOs();
            if (os.getDistro()   != null) asset.setOsName(os.getDistro());
            if (os.getRelease()  != null) asset.setOsVersion(os.getRelease());
            if (os.getArch()     != null) asset.setOsArchitecture(os.getArch());
            if (os.getPlatform() != null) asset.setPlatform(os.getPlatform());
            if (os.getBuild()    != null) asset.setOsBuildNumber(os.getBuild());
            if (os.getKernel()   != null) asset.setPlatformVersion(os.getKernel());
            if (os.getLastBootTime() != null) {
                try {
                    asset.setLastBootTime(LocalDateTime.parse(os.getLastBootTime().replace("Z", "")));
                } catch (Exception ignored) { /* parse best-effort */ }
            }
        }

        // ── Disks (physical) ─────────────────────────────────────────────────
        if (req.getDisks() != null && !req.getDisks().isEmpty()) {
            long totalStorageGB = 0;
            asset.getStorageDevices().clear();
            for (LocalAssetSyncRequest.DiskInfo d : req.getDisks()) {
                if (d.getSizeBytes() == null || d.getSizeBytes() == 0) continue;
                StorageDevice sd = new StorageDevice();
                sd.setDeviceName(d.getName());
                long capacityGB = d.getSizeBytes() / (1024L * 1024 * 1024);
                sd.setCapacityGB(capacityGB);
                sd.setDeviceType(d.getType());
                sd.setSerialNumber(d.getSerialNum());
                if (d.getInterfaceType() != null) sd.setInterfaceType(d.getInterfaceType());
                asset.addStorageDevice(sd);
                totalStorageGB += capacityGB;
            }
            asset.setTotalStorageGB(totalStorageGB);
            // Detect primary storage type from first disk
            req.getDisks().stream().findFirst().ifPresent(d -> {
                if (d.getType() != null) asset.setPrimaryStorageType(d.getType());
            });
        }

        // ── GPU ───────────────────────────────────────────────────────────────
        if (req.getGpu() != null && !req.getGpu().isEmpty()) {
            var g = req.getGpu().get(0);
            if (g.getModel()  != null) asset.setGpuName(g.getModel());
            if (g.getVendor() != null) asset.setGpuManufacturer(g.getVendor());
            if (g.getVramMB() != null) {
                asset.setGpuMemoryGB(Math.round(g.getVramMB() / 1024.0));
            }
        }

        // ── Network ───────────────────────────────────────────────────────────
        if (req.getNetwork() != null) {
            req.getNetwork().stream()
               .filter(n -> n.getIp4() != null
                         && !n.getIp4().equals("127.0.0.1")
                         && !n.getIp4().isBlank())
               .findFirst()
               .ifPresent(n -> {
                   asset.setIpAddress(n.getIp4());
                   asset.setMacAddress(n.getMac());
               });
        }

        // ── Battery ───────────────────────────────────────────────────────────
        if (req.getBattery() != null) {
            var b = req.getBattery();
            boolean has = Boolean.TRUE.equals(b.getHasBattery());
            asset.setHasBattery(has);
            if (has) {
                if (b.getCycleCount()       != null) asset.setBatteryCycleCount(b.getCycleCount());
                if (b.getHealthPercent()    != null) asset.setBatteryHealthPercentage(b.getHealthPercent());
                if (b.getDesignedCapacity() != null) asset.setBatteryDesignCapacityMWh(b.getDesignedCapacity());
                if (b.getMaxCapacity()      != null) asset.setBatteryFullChargeCapacityMWh(b.getMaxCapacity());
                // Determine battery status label
                if (b.getHealthPercent() != null) {
                    if (b.getHealthPercent() >= 80)      asset.setBatteryStatus("OK");
                    else if (b.getHealthPercent() >= 50) asset.setBatteryStatus("Degraded");
                    else                                 asset.setBatteryStatus("Replace");
                }
            }
        }

        // ── BitLocker ─────────────────────────────────────────────────────────
        if (req.getBitlocker() != null && !req.getBitlocker().isEmpty()) {
            // Use C: drive (or first entry) as the primary status
            req.getBitlocker().stream()
               .filter(bl -> bl.getMountPoint() != null)
               .filter(bl -> bl.getMountPoint().equalsIgnoreCase("C:") ||
                             bl.getMountPoint().equalsIgnoreCase("/"))
               .findFirst()
               .or(() -> req.getBitlocker().stream().findFirst())
               .ifPresent(bl -> {
                   asset.setBitlockerProtectedVolume(bl.getMountPoint());
                   if (bl.getEncryptionMethod()     != null) asset.setBitlockerEncryptionMethod(bl.getEncryptionMethod());
                   if (bl.getEncryptionPercentage() != null) asset.setBitlockerEncryptionPercentage(bl.getEncryptionPercentage());

                   String protection = bl.getProtectionStatus();
                   String volStatus  = bl.getVolumeStatus();
                   if ("On".equalsIgnoreCase(protection) ||
                       "FullyEncrypted".equalsIgnoreCase(volStatus)) {
                       asset.setBitlockerStatus(BitlockerStatus.ENABLED);
                   } else if ("Off".equalsIgnoreCase(protection) ||
                              "FullyDecrypted".equalsIgnoreCase(volStatus)) {
                       asset.setBitlockerStatus(BitlockerStatus.DISABLED);
                   } else if ("EncryptionInProgress".equalsIgnoreCase(volStatus)) {
                       asset.setBitlockerStatus(BitlockerStatus.ENCRYPTING);
                   } else {
                       asset.setBitlockerStatus(BitlockerStatus.UNKNOWN);
                   }
               });
        }

        // ── Timestamps ───────────────────────────────────────────────────────
        asset.setLastSeenDate(LocalDateTime.now());
        asset.setLastSeenIp("Local Agent");

        assetRepository.save(asset);
        log.info("Local asset synced: {} | user: {} | action: {}",
                 asset.getHostname(), asset.getAssignedUserName(), isNew ? "CREATED" : "UPDATED");

        Map<String, Object> result = new HashMap<>();
        result.put("success",  true);
        result.put("assetId",  asset.getId());
        result.put("hostname", asset.getHostname());
        result.put("action",   isNew ? "CREATED" : "UPDATED");
        return result;
    }

    // ── Helper ────────────────────────────────────────────────────────────────
    private <T> void setIfNotNull(T value, java.util.function.Consumer<T> setter) {
        if (value != null) setter.accept(value);
    }
}
