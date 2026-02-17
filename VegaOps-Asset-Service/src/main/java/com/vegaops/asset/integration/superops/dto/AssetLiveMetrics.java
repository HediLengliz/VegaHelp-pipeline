package com.vegaops.asset.integration.superops.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AssetLiveMetrics {

    private double cpuUsagePercent;
    private List<Double> cpuPerCore;

    private double ramTotalGB;
    private double ramUsedGB;
    private double ramFreeGB;
    private double ramUsagePercent;

    private List<DiskMetric> disks;
    private List<NetworkMetric> network;

    private List<ProcessInfo> topProcessesByCpu;
    private List<ProcessInfo> topProcessesByMemory;

    private long uptimeSeconds;
    private String lastBootTime;
    private boolean pendingRestart;
    private String osVersion;
    private String hostname;
    private String timestamp;
    private String status;
    private String error;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class DiskMetric {
        private String drive;
        private double totalGB;
        private double freeGB;
        private double usedGB;
        private double usagePercent;
        private String fileSystem;
        private long readBytesPerSec;
        private long writeBytesPerSec;
        private double activeTimePercent;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class NetworkMetric {
        private String name;
        private String macAddress;
        private String ipAddress;
        private String gateway;
        private String dns;
        private boolean dhcpEnabled;
        private long bytesSentPerSec;
        private long bytesRecvPerSec;
        private long bandwidthBps;
        private String status;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ProcessInfo {
        private String name;
        private int pid;
        private double cpuSeconds;
        private double memoryMB;
    }
}
