package com.vegaops.asset.integration.superops.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

// Hardware summary from SuperOps getAssetSummary query. Contains CPU, Memory, Disk volumes, Network interfaces, and las...
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SuperOpsAssetSummary {

    private CpuInfo cpu;
    private MemoryInfo memory;
    private List<DiskInfo> disks;
    private List<NetworkInterface> networkInterfaces;
    private UserLogInfo lastUserLog;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CpuInfo {
        private String name;
        private String manufacturer;
        private Integer cores;
        private Integer logicalProcessors;
        private String speed;
        private String architecture;
        private String socketDesignation;
        private String status;
        private String l2CacheSize;
        private String l3CacheSize;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MemoryInfo {
        private String totalMemory;
        private String usedMemory;
        private String freeMemory;
        private String memoryUsagePercent;
        private List<MemorySlot> slots;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MemorySlot {
        private String slotName;
        private String capacity;
        private String speed;
        private String type;
        private String manufacturer;
        private String serialNumber;
        private String formFactor;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class DiskInfo {
        private String name;
        private String size;
        private String freeSize;
        private String usedPercent;
        private String fileSystem;
        private String mountPoint;
        private String driveType;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class NetworkInterface {
        private String name;
        private String macAddress;
        private String ipAddress;
        private String subnetMask;
        private String defaultGateway;
        private String dnsServers;
        private String speed;
        private String status;
        private String adapterType;
        private Boolean dhcpEnabled;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UserLogInfo {
        private String id;
        private String name;
        private String lastLoginTime;
    }
}
