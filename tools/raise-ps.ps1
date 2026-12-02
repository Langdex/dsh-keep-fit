param(
  [Parameter(Mandatory = $true)][string]$Target,
  [string]$Focus = ''
)
$ErrorActionPreference = 'Stop'

Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class KfWin {
  [DllImport("user32.dll")] public static extern bool ShowWindowAsync(IntPtr hWnd, int nCmdShow);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr hWnd);
}
'@

if (-not (Test-Path -LiteralPath $Target)) {
  Write-Error ('target not found: ' + $Target)
  exit 2
}
$openArgs = if ($Focus -ne '' -and (Test-Path -LiteralPath $Focus)) { '/select,"' + $Focus + '"' } else { '"' + $Target + '"' }
Start-Process -FilePath 'explorer.exe' -ArgumentList $openArgs | Out-Null
Write-Output ('opened:' + $openArgs)

Start-Sleep -Milliseconds 700
try {
  $shell = New-Object -ComObject Shell.Application
  $frame = $null
  foreach ($w in $shell.Windows()) {
    if ($null -eq $w) { continue }
    $p = $null
    try { $p = $w.Document.Folder.Self.Path } catch { $p = $null }
    if ($p -eq $Target) { $frame = [System.IntPtr][long]$w.HWND }
  }
  if ($frame -ne $null -and [KfWin]::IsWindow($frame)) {
    [KfWin]::ShowWindowAsync($frame, 9) | Out-Null
    Start-Sleep -Milliseconds 120
    [KfWin]::SetForegroundWindow($frame) | Out-Null
    Write-Output ('focused:' + $frame)
  } else {
    Write-Output 'focused:none'
  }
} catch {
  Write-Output 'focused:error'
}
exit 0
