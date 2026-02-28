package com.vegaops.asset.integration.msgraph;

import java.util.List;

public interface MsGraphBitlockerClient {

    /**
     * Find BitLocker recovery key metadata for a device registered in Azure AD.
     * Does NOT return the actual key value — call {@link #getRecoveryKey} for that.
     *
     * @param azureAdDeviceId the Azure AD object ID of the device
     */
    List<MsGraphBitlockerKey> findRecoveryKeysByDeviceId(String azureAdDeviceId);

    /**
     * Retrieve the actual recovery key value from Azure AD.
     * Requires {@code BitLockerKey.Read.All} application permission.
     *
     * @param keyId the recovery key GUID from Azure AD
     * @return the 48-digit recovery password, or null if unavailable
     */
    String getRecoveryKey(String keyId);

    boolean isEnabled();
}
