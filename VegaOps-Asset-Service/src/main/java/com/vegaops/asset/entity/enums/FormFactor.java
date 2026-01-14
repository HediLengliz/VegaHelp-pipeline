package com.vegaops.asset.entity.enums;

public enum FormFactor {
    TOWER("Tower", "Tower desktop case"),
    SMALL_FORM_FACTOR("Small Form Factor", "Compact desktop"),
    MINI_PC("Mini PC", "Ultra-compact desktop"),
    ALL_IN_ONE("All-in-One", "Integrated display and computer"),
    LAPTOP_STANDARD("Standard Laptop", "Regular laptop"),
    LAPTOP_ULTRABOOK("Ultrabook", "Thin and light laptop"),
    LAPTOP_2_IN_1("2-in-1", "Convertible laptop/tablet"),
    LAPTOP_GAMING("Gaming Laptop", "High-performance gaming laptop"),
    LAPTOP_WORKSTATION("Mobile Workstation", "Workstation-class laptop"),
    RACK_MOUNT("Rack Mount", "Server rack form factor"),
    BLADE("Blade", "Blade server"),
    UNKNOWN("Unknown", "Unknown form factor");

    private final String displayName;
    private final String description;

    FormFactor(String displayName, String description) {
        this.displayName = displayName;
        this.description = description;
    }

    public String getDisplayName() { return displayName; }
    public String getDescription() { return description; }
}
