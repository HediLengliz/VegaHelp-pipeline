package com.vegaops.asset.entity.enums;

public enum AssetType {
    LAPTOP("Laptop", "Portable computer"),
    DESKTOP("Desktop", "Stationary computer"),
    SERVER("Server", "Server machine"),
    VIRTUAL_MACHINE("Virtual Machine", "VM instance"),
    WORKSTATION("Workstation", "High-performance desktop"),
    TABLET("Tablet", "Tablet device"),
    MOBILE("Mobile", "Mobile phone"),
    PRINTER("Printer", "Printing device"),
    NETWORK_DEVICE("Network Device", "Router, switch, etc."),
    MONITOR("Monitor", "Display device"),
    PERIPHERAL("Peripheral", "Keyboard, mouse, etc."),
    OTHER("Other", "Other asset type");

    private final String displayName;
    private final String description;

    AssetType(String displayName, String description) {
        this.displayName = displayName;
        this.description = description;
    }

    public String getDisplayName() { return displayName; }
    public String getDescription() { return description; }
}
