package com.vegaops.asset.dto.request;

import lombok.Data;
import java.util.List;

/**
 * Payload sent by the VegaOps Device Agent (client-side Node.js agent).
 * Maps directly to the JSON produced by agent.js collectFullSnapshot().
 */
@Data
public class LocalAssetSyncRequest {

    // ── Identity ──────────────────────────────────────────────────────────────
    private String hostname;
    private String serialNumber;
    private String manufacturer;
    private String model;
    private String uuid;
    private String username;
    private String domain;
    private String agentVersion;
    private String collectedAt;

    // ── Hardware sub-objects ──────────────────────────────────────────────────
    private CpuInfo    cpu;
    private MemoryInfo memory;
    private OsInfo     os;
    private BatteryInfo battery;
    private List<DiskInfo>      disks;
    private List<PartitionInfo> partitions;
    private List<GpuInfo>       gpu;
    private List<NetworkInfo>   network;
    private List<BitLockerInfo> bitlocker;
    private List<InstalledApp>  installedApps;

    // ═════════════════════════════════════════════════════════════════════════
    // Inner DTOs
    // ═════════════════════════════════════════════════════════════════════════

    @Data
    public static class CpuInfo {
        private String  manufacturer;
        private String  brand;
        private String  family;
        private String  model;
        private String  socket;
        private Integer cores;
        private Integer physicalCores;
        private Integer processors;
        private Double  speedGHz;
        private Double  speedMin;
        private Double  speedMax;
        private Double  temperatureC;
        // Live
        private Double  loadPercent;
        private Double  loadUser;
        private Double  loadSystem;
        private Double  loadIdle;
        private List<Double> coreLoads;
        // Cache sizes (bytes)
        private CacheInfo cache;

        @Data
        public static class CacheInfo {
            private Long l1d;
            private Long l1i;
            private Long l2;
            private Long l3;
        }
    }

    @Data
    public static class MemoryInfo {
        private Long   totalBytes;
        private Long   usedBytes;
        private Long   freeBytes;
        private Long   activeBytes;
        private Long   buffersBytes;
        private Long   cachedBytes;
        private Long   swapTotalBytes;
        private Long   swapUsedBytes;
        private Double usedPercent;
    }

    @Data
    public static class OsInfo {
        private String  platform;
        private String  distro;
        private String  release;
        private String  codename;
        private String  kernel;
        private String  arch;
        private String  hostname;
        private String  fqdn;
        private String  build;
        private String  servicepack;
        private Boolean uefi;
        private Long    uptimeSeconds;
        private String  lastBootTime;
    }

    @Data
    public static class BatteryInfo {
        private Boolean hasBattery;
        private Double  percent;
        private Boolean isCharging;
        private Boolean isOnAC;
        private Integer timeRemainingMins;
        private Integer cycleCount;
        private Integer designedCapacity;
        private Integer maxCapacity;
        private Integer currentCapacity;
        private Double  voltage;
        private String  manufacturer;
        private String  model;
        private String  type;
        private Integer healthPercent;
    }

    @Data
    public static class DiskInfo {
        private String  device;
        private String  type;          // SSD, HDD, NVMe
        private String  name;
        private String  vendor;
        private Long    sizeBytes;
        private String  interfaceType;
        private String  serialNum;
        private String  smartStatus;
        private Double  temperature;
        private String  firmwareRevision;
    }

    @Data
    public static class PartitionInfo {
        private String  fs;
        private String  type;
        private Long    sizeBytes;
        private Long    usedBytes;
        private Long    available;
        private Double  usedPercent;
        private String  mount;
        private Boolean rw;
    }

    @Data
    public static class GpuInfo {
        private String  vendor;
        private String  model;
        private String  bus;
        private Double  vramMB;
        private Boolean vramDynamic;
        private String  driverVersion;
        private String  driverDate;
        private Integer currentResX;
        private Integer currentResY;
        private Double  currentRefreshRate;
        private Double  temperatureC;
        private Double  utilizationGpu;
    }

    @Data
    public static class NetworkInfo {
        private String  iface;
        private String  ip4;
        private String  ip4subnet;
        private String  ip6;
        private String  mac;
        private String  type;        // wired, wireless
        private String  duplex;
        private Integer mtu;
        private Integer speedMbps;
        private Boolean dhcp;
        private String  dnsSuffix;
        private String  operstate;
        private Boolean virtual;
    }

    @Data
    public static class BitLockerInfo {
        private String  mountPoint;
        private String  volumeStatus;
        private String  protectionStatus;
        private String  encryptionMethod;
        private Integer encryptionPercentage;
        private String  lockStatus;
    }

    @Data
    public static class InstalledApp {
        private String name;
        private String version;
        private String publisher;
        private String installDate;
    }
}
