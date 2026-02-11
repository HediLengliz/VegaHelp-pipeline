
param(
    [string]$ComputerName
)

if ([string]::IsNullOrEmpty($ComputerName)) {
    Write-Output '{"success":false,"error":"ComputerName parameter is required"}'
    exit 1
}

Import-Module ActiveDirectory -ErrorAction Stop

try {
    $computer = Get-ADComputer -Identity $ComputerName -ErrorAction Stop

    $bitlockerObjects = Get-ADObject -Filter {objectclass -eq 'msFVE-RecoveryInformation'} `
        -SearchBase $computer.DistinguishedName `
        -Properties 'msFVE-RecoveryPassword','whenCreated' `
        -ErrorAction Stop

    if ($bitlockerObjects) {
        $keys = $bitlockerObjects | ForEach-Object {
            @{
                recoveryPassword = $_.'msFVE-RecoveryPassword'
                createdDate = $_.whenCreated.ToString("o")
                keyId = ($_.Name -split '{')[1] -replace '}',''
            }
        }

        @{
            success = $true
            computerName = $ComputerName
            keysFound = $bitlockerObjects.Count
            recoveryKeys = $keys
        } | ConvertTo-Json -Compress -Depth 3
        Write-Output "SUCCESS"
        exit 0
    } else {
        @{ success = $true; computerName = $ComputerName; keysFound = 0; message = "No BitLocker keys found" } | ConvertTo-Json -Compress
        Write-Output "SUCCESS"
        exit 0
    }
} catch {
    @{ success = $false; computerName = $ComputerName; error = $_.Exception.Message } | ConvertTo-Json -Compress
    exit 1
}
