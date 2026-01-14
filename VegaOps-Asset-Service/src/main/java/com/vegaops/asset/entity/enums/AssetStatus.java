package com.vegaops.asset.entity.enums;

public enum AssetStatus {
    ACTIVE("Active", "Asset is in use"),
    INACTIVE("Inactive", "Asset is not in use"),
    IN_STOCK("In Stock", "Asset is in inventory"),
    DEPLOYED("Deployed", "Asset is deployed to user"),
    MAINTENANCE("Maintenance", "Asset is under maintenance"),
    REPAIR("Repair", "Asset is being repaired"),
    RETIRED("Retired", "Asset has been retired"),
    DISPOSED("Disposed", "Asset has been disposed"),
    LOST("Lost", "Asset is lost"),
    STOLEN("Stolen", "Asset is stolen");

    private final String displayName;
    private final String description;

    AssetStatus(String displayName, String description) {
        this.displayName = displayName;
        this.description = description;
    }

    public String getDisplayName() { return displayName; }
    public String getDescription() { return description; }
}
