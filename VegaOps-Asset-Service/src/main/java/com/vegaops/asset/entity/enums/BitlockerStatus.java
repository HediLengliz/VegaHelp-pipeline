package com.vegaops.asset.entity.enums;

public enum BitlockerStatus {
    ENABLED("Enabled", "BitLocker is enabled and protecting the drive"),
    DISABLED("Disabled", "BitLocker is not enabled"),
    SUSPENDED("Suspended", "BitLocker protection is temporarily suspended"),
    ENCRYPTING("Encrypting", "Drive is being encrypted"),
    DECRYPTING("Decrypting", "Drive is being decrypted"),
    UNKNOWN("Unknown", "BitLocker status is unknown");

    private final String displayName;
    private final String description;

    BitlockerStatus(String displayName, String description) {
        this.displayName = displayName;
        this.description = description;
    }

    public String getDisplayName() { return displayName; }
    public String getDescription() { return description; }
}
