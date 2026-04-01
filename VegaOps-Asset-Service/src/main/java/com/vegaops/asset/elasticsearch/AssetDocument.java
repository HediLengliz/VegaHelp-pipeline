package com.vegaops.asset.elasticsearch;

import com.vegaops.asset.entity.Asset;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.elasticsearch.annotations.Document;
import org.springframework.data.elasticsearch.annotations.Field;
import org.springframework.data.elasticsearch.annotations.FieldType;
import org.springframework.data.elasticsearch.annotations.Setting;

import java.time.LocalDateTime;

/**
 * Elasticsearch document for fast full-text search across asset fields.
 * Indexed on create/update, removed on delete.
 */
@Document(indexName = "assets")
@Setting(shards = 1, replicas = 0)
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AssetDocument {

    @Id
    private String id;

    @Field(type = FieldType.Text, analyzer = "standard")
    private String hostname;

    @Field(type = FieldType.Keyword)
    private String assetTag;

    @Field(type = FieldType.Keyword)
    private String serialNumber;

    @Field(type = FieldType.Text, analyzer = "standard")
    private String manufacturer;

    @Field(type = FieldType.Text, analyzer = "standard")
    private String model;

    @Field(type = FieldType.Keyword)
    private String assetType;

    @Field(type = FieldType.Keyword)
    private String status;

    @Field(type = FieldType.Text, analyzer = "standard")
    private String assignedUserName;

    @Field(type = FieldType.Keyword)
    private String assignedUserEmail;

    @Field(type = FieldType.Keyword)
    private String assignedUserId;

    @Field(type = FieldType.Text, analyzer = "standard")
    private String department;

    @Field(type = FieldType.Text, analyzer = "standard")
    private String location;

    @Field(type = FieldType.Text, analyzer = "standard")
    private String osName;

    @Field(type = FieldType.Ip)
    private String ipAddress;

    @Field(type = FieldType.Keyword)
    private String superOpsClientId;

    @Field(type = FieldType.Text, analyzer = "standard")
    private String superOpsClientName;

    @Field(type = FieldType.Text, analyzer = "standard")
    private String cpuName;

    @Field(type = FieldType.Text, analyzer = "standard")
    private String gpuName;

    @Field(type = FieldType.Text, analyzer = "standard")
    private String notes;

    @Field(type = FieldType.Date)
    private LocalDateTime lastIndexedAt;

    public static AssetDocument from(Asset asset) {
        return AssetDocument.builder()
                .id(asset.getId().toString())
                .hostname(asset.getHostname())
                .assetTag(asset.getAssetTag())
                .serialNumber(asset.getSerialNumber())
                .manufacturer(asset.getManufacturer())
                .model(asset.getModel())
                .assetType(asset.getAssetType() != null ? asset.getAssetType().name() : null)
                .status(asset.getStatus() != null ? asset.getStatus().name() : null)
                .assignedUserName(asset.getAssignedUserName())
                .assignedUserEmail(asset.getAssignedUserEmail())
                .assignedUserId(asset.getAssignedUserId())
                .department(asset.getDepartment())
                .location(asset.getLocation())
                .osName(asset.getOsName())
                .ipAddress(asset.getIpAddress())
                .superOpsClientId(asset.getSuperOpsClientId())
                .superOpsClientName(asset.getSuperOpsClientName())
                .cpuName(asset.getCpuName())
                .gpuName(asset.getGpuName())
                .notes(asset.getNotes())
                .lastIndexedAt(LocalDateTime.now())
                .build();
    }
}
