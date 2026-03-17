package com.vegaops.asset.service;

import com.vegaops.asset.dto.request.LocalAssetSyncRequest;
import com.vegaops.asset.entity.Asset;
import com.vegaops.asset.entity.StorageDevice;
import com.vegaops.asset.entity.enums.AssetStatus;
import com.vegaops.asset.entity.enums.AssetType;
import com.vegaops.asset.repository.AssetRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class LocalAssetSyncService {

    private final AssetRepository assetRepository;

    @Transactional
    public Map<String, Object> processLocalAsset(LocalAssetSyncRequest req) {
        // Try to find by Serial Number (most reliable)
        Optional<Asset> existing = Optional.empty();
        if (req.getSerialNumber() != null && !"UNKNOWN".equals(req.getSerialNumber())) {
            existing = assetRepository.findBySerialNumber(req.getSerialNumber());
        }

        // Fallback to Hostname
        if (existing.isEmpty() && req.getHostname() != null) {
            var byHostname = assetRepository.findByHostname(req.getHostname());
            if (!byHostname.isEmpty()) {
                existing = Optional.of(byHostname.get(0));
            }
        }

        Asset asset = existing.orElse(new Asset());
        boolean isNew = existing.isEmpty();

        if (isNew) {
            asset.setAssetTag("LOCAL-" + (req.getHostname() != null ? req.getHostname() : "UNKNOWN"));
            asset.setStatus(AssetStatus.ACTIVE);
            asset.setAssetType(AssetType.WORKSTATION); // Default
        }

        // Update core fields
        if (req.getHostname() != null) asset.setHostname(req.getHostname());
        if (req.getSerialNumber() != null && !"UNKNOWN".equals(req.getSerialNumber())) asset.setSerialNumber(req.getSerialNumber());
        if (req.getManufacturer() != null) asset.setManufacturer(req.getManufacturer());
        if (req.getModel() != null) asset.setModel(req.getModel());
        if (req.getDomain() != null) asset.setDomainName(req.getDomain());
        
        // Update User Linkage (if provided)
        if (req.getUsername() != null && !req.getUsername().isEmpty()) {
            // Check if we should update assignment. 
            // If currently unassigned, assign it.
            // If currently assigned to someone else, log a warning or update based on policy.
            // For now, we update the "Last Logged In" or "Assigned Name" field for visibility.
            asset.setAssignedUserName(req.getUsername());
            
            // If currently unassigned, we could "suggest" this assignment or auto-assign
            // asset.setAssignedUserId(req.getUsername()); // Only if we map username to ID
        }

        // Hardware - CPU
        if (req.getCpu() != null) {
            asset.setCpuManufacturer(req.getCpu().getManufacturer());
            asset.setCpuName(req.getCpu().getBrand());
            asset.setCpuCores(req.getCpu().getCores());
            if (req.getCpu().getSpeed() != null) {
                asset.setCpuSpeedGHz(req.getCpu().getSpeed());
            }
        }

        // Hardware - Memory
        if (req.getMemory() != null) {
            // Bytes to GB
            long totalBytes = req.getMemory().getTotal();
            asset.setTotalMemoryGB(totalBytes / (1024 * 1024 * 1024));
        }

        // Hardware - OS
        if (req.getOs() != null) {
            asset.setOsName(req.getOs().getPlatform() + " " + req.getOs().getDistro());
            asset.setOsVersion(req.getOs().getRelease());
            asset.setOsArchitecture(req.getOs().getArch());
            asset.setPlatform(req.getOs().getPlatform());
        }

        // Hardware - Disks
        if (req.getDisks() != null && !req.getDisks().isEmpty()) {
            long totalStorage = 0;
            asset.getStorageDevices().clear();
            for (LocalAssetSyncRequest.DiskInfo disk : req.getDisks()) {
                StorageDevice sd = new StorageDevice();
                sd.setName(disk.getName());
                sd.setModel(disk.getName()); // systeminformation might put model in name
                sd.setManufacturer(disk.getDevice()); // close enough
                sd.setCapacityGB(disk.getSize() / (1024 * 1024 * 1024));
                sd.setType(disk.getType());
                asset.addStorageDevice(sd);
                
                totalStorage += sd.getCapacityGB();
            }
            asset.setTotalStorageGB(totalStorage);
        }

        // Hardware - GPU
        if (req.getGpu() != null && !req.getGpu().isEmpty()) {
            var g = req.getGpu().get(0);
            asset.setGpuName(g.getModel());
            if (g.getVram() != null) {
                asset.setGpuMemoryGB((long) (g.getVram() / 1024)); // usually in MB?
            }
        }

        // Network
        if (req.getNetwork() != null) {
            for (LocalAssetSyncRequest.NetworkInfo net : req.getNetwork()) {
                if (net.getIp4() != null && !net.getIp4().equals("127.0.0.1") && !net.getIp4().equals("::1")) {
                    asset.setIpAddress(net.getIp4());
                    asset.setMacAddress(net.getMac());
                    break; // Just take the first valid non-localhost
                }
            }
        }

        asset.setLastSeenDate(LocalDateTime.now());
        asset.setLastSeenIp("Local Agent"); // Could get from request context

        assetRepository.save(asset);
        
        log.info("Local asset synced: {} (ID: {})", asset.getHostname(), asset.getId());

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("assetId", asset.getId());
        response.put("action", isNew ? "CREATED" : "UPDATED");
        return response;
    }
}
