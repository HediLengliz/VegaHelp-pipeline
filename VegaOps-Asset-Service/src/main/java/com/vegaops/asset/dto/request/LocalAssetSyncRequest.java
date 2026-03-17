package com.vegaops.asset.dto.request;

import lombok.Data;
import java.util.List;

@Data
public class LocalAssetSyncRequest {
    private String hostname;
    private String serialNumber;
    private String manufacturer;
    private String model;
    private String uuid;
    
    // User linkage
    private String username;
    private String domain;

    private CpuInfo cpu;
    private MemoryInfo memory;
    private OsInfo os;
    private List<DiskInfo> disks;
    private List<GpuInfo> gpu;
    private List<NetworkInfo> network;

    @Data
    public static class CpuInfo {
        private String manufacturer;
        private String brand;
        private Integer cores;
        private Double speed;
    }

    @Data
    public static class MemoryInfo {
        private Long total;
        private Long free;
        private Long used;
    }

    @Data
    public static class OsInfo {
        private String platform;
        private String distro;
        private String release;
        private String arch;
    }

    @Data
    public static class DiskInfo {
        private String device;
        private String type;
        private String name;
        private Long size;
    }

    @Data
    public static class GpuInfo {
        private String model;
        private Double vram;
    }

    @Data
    public static class NetworkInfo {
        private String iface;
        private String ip4;
        private String mac;
    }
}
