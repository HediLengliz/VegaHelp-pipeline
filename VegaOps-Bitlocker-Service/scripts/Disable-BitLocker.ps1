# Disable-BitLocker.ps1
# Disables BitLocker on the specified drive.
# Run on the TARGET asset.

param(
    [string]$DriveLetter = "C:"
)

try {
    $vol = Get-BitLockerVolume -MountPoint $DriveLetter -ErrorAction Stop

    if ($vol.VolumeStatus -eq 'FullyDecrypted') {
        @{
            success = $true
            computerName = $env:COMPUTERNAME
            drive = $DriveLetter
            status = "ALREADY_DECRYPTED"
            message = "Drive $DriveLetter is already decrypted"
        } | ConvertTo-Json -Compress
        exit 0
    }

    Disable-BitLocker -MountPoint $DriveLetter -ErrorAction Stop

    @{
        success = $true
        computerName = $env:COMPUTERNAME
        drive = $DriveLetter
        status = "DECRYPTING"
        message = "BitLocker decryption started on $DriveLetter"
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
