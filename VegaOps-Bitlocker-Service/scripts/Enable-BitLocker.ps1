# Enable-BitLocker.ps1
# Enables BitLocker on the specified drive with TPM + Recovery Password protector.
# Run on the TARGET asset.

param(
    [string]$DriveLetter = "C:"
)

try {
    $vol = Get-BitLockerVolume -MountPoint $DriveLetter -ErrorAction Stop

    # Already fully encrypted
    if ($vol.ProtectionStatus -eq 'On' -and $vol.VolumeStatus -eq 'FullyEncrypted') {
        @{
            success = $true
            computerName = $env:COMPUTERNAME
            drive = $DriveLetter
            status = "ALREADY_ENCRYPTED"
            message = "Drive $DriveLetter is already fully encrypted"
        } | ConvertTo-Json -Compress
        exit 0
    }

    # Add TPM protector if missing
    $hasTpm = $vol.KeyProtector | Where-Object { $_.KeyProtectorType -eq 'Tpm' }
    if (-not $hasTpm) {
        Add-BitLockerKeyProtector -MountPoint $DriveLetter -TpmProtector -ErrorAction Stop
    }

    # Add recovery password protector if missing
    $hasRecovery = $vol.KeyProtector | Where-Object { $_.KeyProtectorType -eq 'RecoveryPassword' }
    if (-not $hasRecovery) {
        $rp = Add-BitLockerKeyProtector -MountPoint $DriveLetter -RecoveryPasswordProtector -ErrorAction Stop
        $recoveryPassword = ($rp.KeyProtector | Where-Object { $_.KeyProtectorType -eq 'RecoveryPassword' } | Select-Object -Last 1).RecoveryPassword
    }

    # Enable encryption if not already encrypting
    if ($vol.VolumeStatus -eq 'FullyDecrypted') {
        Enable-BitLocker -MountPoint $DriveLetter -EncryptionMethod XtsAes256 -UsedSpaceOnly -ErrorAction Stop
    }

    # Backup recovery key to AD
    $vol = Get-BitLockerVolume -MountPoint $DriveLetter -ErrorAction Stop
    $rpProtector = $vol.KeyProtector | Where-Object { $_.KeyProtectorType -eq 'RecoveryPassword' } | Select-Object -Last 1
    if ($rpProtector) {
        Backup-BitLockerKeyProtector -MountPoint $DriveLetter -KeyProtectorId $rpProtector.KeyProtectorId -ErrorAction SilentlyContinue
    }

    @{
        success = $true
        computerName = $env:COMPUTERNAME
        drive = $DriveLetter
        status = "ENCRYPTING"
        recoveryPassword = if ($recoveryPassword) { $recoveryPassword } else { $rpProtector.RecoveryPassword }
        message = "BitLocker encryption started on $DriveLetter"
    } | ConvertTo-Json -Compress
    exit 0
} catch {
    @{
        success = $false
        computerName = $env:COMPUTERNAME
        drive = $DriveLetter
        error = $_.Exception.Message
    } | ConvertTo-Json -Compress
    exit 1
}
