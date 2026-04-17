# Get-BitLockerStatus.ps1
# Retrieves BitLocker encryption status for all volumes on the local machine.
# Run on the TARGET asset (not the DC).

try {
    $volumes = Get-BitLockerVolume -ErrorAction Stop

    $drives = $volumes | ForEach-Object {
        @{
            drive           = $_.MountPoint
            protStatus      = $_.ProtectionStatus.ToString()
            volumeStatus    = $_.VolumeStatus.ToString()
            lockStatus      = $_.LockStatus.ToString()
            encMethod       = $_.EncryptionMethod.ToString()
            encPercentage   = $_.EncryptionPercentage
            recoveryKeys    = @($_.KeyProtector | Where-Object { $_.KeyProtectorType -eq 'RecoveryPassword' } | ForEach-Object { $_.RecoveryPassword })
        }
    }

    @{
        success = $true
        computerName = $env:COMPUTERNAME
        drives = $drives
    } | ConvertTo-Json -Compress -Depth 4
    exit 0
} catch {
    @{
        success = $false
        computerName = $env:COMPUTERNAME
        error = $_.Exception.Message
    } | ConvertTo-Json -Compress
    exit 1
}
