& {
    param([string[]]$Options)

    $ErrorActionPreference = 'Stop'
    [Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
    $OutputEncoding = [Console]::OutputEncoding
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $Timer = [Diagnostics.Stopwatch]::StartNew()

    $ScriptFile = $MyInvocation.MyCommand.ScriptBlock.File
    $TargetDir = $env:GEMINI_ORCHESTRATOR_TARGET_DIR
    if ($ScriptFile) {
        for ($Index = 0; $Index -lt $Options.Count; $Index++) {
            switch -Regex ($Options[$Index]) {
                '^(-TargetDir|--target-dir)$' {
                    $Index++
                    if ($Index -ge $Options.Count -or !$Options[$Index] -or $Options[$Index].StartsWith('-')) {
                        throw 'Specify a directory after -TargetDir or --target-dir.'
                    }
                    $TargetDir = $Options[$Index]
                    break
                }
                '^--target-dir=(.+)$' { $TargetDir = $Matches[1]; break }
                '^(-Help|--help|-h)$' {
                    Write-Output 'Usage: install.ps1 [-TargetDir <directory> | --target-dir <directory>]'
                    return
                }
                default { throw "Unknown option: $($Options[$Index])" }
            }
        }
    }

    $ProfileDir = if ($env:USERPROFILE) { $env:USERPROFILE } else { $HOME }
    $DefaultTarget = Join-Path $ProfileDir '.gemini\config\plugins\gemini-orchestrator'
    if (!$TargetDir) { $TargetDir = $DefaultTarget }
    $PluginDir = [IO.Path]::GetFullPath($ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($TargetDir)).TrimEnd('\', '/')
    $Parent = [IO.Path]::GetDirectoryName($PluginDir)
    $Leaf = [IO.Path]::GetFileName($PluginDir)
    $Protected = [IO.Path]::GetFullPath((Join-Path $ProfileDir '.gemini\config\config.json'))
    if (!$Parent -or $Leaf -match '^(config\.json|\.gemini|\.gemini-orchestrator|\.gemini-orchestrator-install-lock|\.gemini-orchestrator-(staging|previous)-.*)$' -or
        ($Leaf -eq 'config' -and [IO.Path]::GetFileName($Parent) -eq '.gemini') -or
        $Protected.StartsWith($PluginDir + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
        throw "Invalid plugin directory: $PluginDir"
    }

    function Test-Bundle([string]$Directory) {
        $Manifest = Get-Item -LiteralPath (Join-Path $Directory 'plugin.json') -Force -ErrorAction SilentlyContinue
        return ($Manifest -and !$Manifest.PSIsContainer -and !($Manifest.Attributes -band [IO.FileAttributes]::ReparsePoint))
    }

    function Copy-BundleItem([IO.FileSystemInfo]$Item, [string]$Destination) {
        if ($Item.Name -in @('.git', 'node_modules', 'website', 'tests') -or
            ($Item.Attributes -band [IO.FileAttributes]::ReparsePoint)) { return }
        if ($Item.FullName -eq $Stage) { throw 'Choose a plugin directory outside the source bundle.' }
        if ($Item.PSIsContainer) {
            [void][IO.Directory]::CreateDirectory($Destination)
            foreach ($Child in Get-ChildItem -LiteralPath $Item.FullName -Force) {
                Copy-BundleItem $Child (Join-Path $Destination $Child.Name)
            }
        } else {
            [IO.File]::Copy($Item.FullName, $Destination)
        }
    }

    function Find-Agy {
        $Command = Get-Command agy -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($Command) { return $Command.Source }
        $LocalAppData = if ($env:LOCALAPPDATA) { $env:LOCALAPPDATA } else { Join-Path $ProfileDir 'AppData\Local' }
        $Fallback = Join-Path $LocalAppData 'agy\bin\agy.exe'
        if (Test-Path -LiteralPath $Fallback -PathType Leaf) { return $Fallback }
    }

    $DownloadDir = $null
    $Stage = $null
    try {
        $Source = $env:GEMINI_ORCHESTRATOR_LOCAL_SOURCE
        if ($Source) {
            $Source = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Source)
            if (!(Test-Bundle $Source)) { throw "No plugin.json found in $Source." }
        } else {
            $Candidates = @($PWD.ProviderPath, [IO.Path]::GetDirectoryName($PWD.ProviderPath))
            if ($ScriptFile) {
                $Candidates = @([IO.Path]::GetDirectoryName((Split-Path -Parent $ScriptFile))) + $Candidates
            }
            foreach ($Candidate in $Candidates) {
                if ($Candidate -and (Test-Bundle $Candidate)) {
                    $Source = $Candidate
                    break
                }
            }
        }

        if (!$Source) {
            $Repo = if ($env:GEMINI_ORCHESTRATOR_REPO) { $env:GEMINI_ORCHESTRATOR_REPO } else { 'gemini-orchestrator/gemini-orchestrator' }
            $Ref = if ($env:GEMINI_ORCHESTRATOR_REF) { $env:GEMINI_ORCHESTRATOR_REF } else { 'main' }
            $DownloadDir = Join-Path ([IO.Path]::GetTempPath()) ('gemini-orchestrator-' + [Guid]::NewGuid().ToString('N'))
            [void][IO.Directory]::CreateDirectory($DownloadDir)
            $Archive = Join-Path $DownloadDir 'plugin.zip'
            $Extracted = Join-Path $DownloadDir 'source'
            Invoke-WebRequest -UseBasicParsing -Uri "https://github.com/$Repo/archive/refs/heads/$Ref.zip" -OutFile $Archive
            Expand-Archive -LiteralPath $Archive -DestinationPath $Extracted
            foreach ($Candidate in Get-ChildItem -LiteralPath $Extracted -Directory) {
                if (Test-Bundle $Candidate.FullName) {
                    $Source = $Candidate.FullName
                    break
                }
            }
            if (!$Source) { throw 'The downloaded archive does not contain plugin.json.' }
        }

        [void][IO.Directory]::CreateDirectory($Parent)
        $StagePath = Join-Path ([IO.Path]::GetTempPath()) ('gemini-orchestrator-stage-' + [Guid]::NewGuid().ToString('N'))
        $Previous = Join-Path ([IO.Path]::GetTempPath()) ('gemini-orchestrator-prev-' + [Guid]::NewGuid().ToString('N'))
        $Lock = Join-Path ([IO.Path]::GetTempPath()) 'gemini-orchestrator-install.lock'
        New-Item -ItemType Directory -Path $StagePath | Out-Null
        $Stage = $StagePath
        foreach ($Name in @('plugin.json', 'README.md', 'LICENSE', 'assets', 'scripts', 'agents', 'skills')) {
            $Item = Get-Item -LiteralPath (Join-Path $Source $Name) -Force -ErrorAction SilentlyContinue
            if ($Item) { Copy-BundleItem $Item (Join-Path $Stage $Name) }
        }
        if (!(Test-Bundle $Stage)) { throw 'Staged bundle is missing plugin.json.' }

        for ($Attempt = 0; ; $Attempt++) {
            try {
                New-Item -ItemType Directory -Path $Lock | Out-Null
                break
            } catch {
                if (!(Test-Path -LiteralPath $Lock) -or $Attempt -ge 49) { throw }
                Start-Sleep -Milliseconds 100
            }
        }
        try {
            $Existing = Get-Item -LiteralPath $PluginDir -Force -ErrorAction SilentlyContinue
            if ($Existing) {
                if (!$Existing.PSIsContainer -or ($Existing.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
                    throw "Expected a directory at $PluginDir."
                }
                Copy-Item -LiteralPath $PluginDir -Destination $Previous -Recurse -Force
            }
            try {
                [void][IO.Directory]::CreateDirectory($PluginDir)
                foreach ($OldChild in Get-ChildItem -LiteralPath $PluginDir -Force -ErrorAction SilentlyContinue) {
                    Remove-Item -LiteralPath $OldChild.FullName -Recurse -Force
                }
                foreach ($NewChild in Get-ChildItem -LiteralPath $Stage -Force) {
                    Copy-Item -LiteralPath $NewChild.FullName -Destination (Join-Path $PluginDir $NewChild.Name) -Recurse -Force
                }
            } catch {
                if ($Existing -and (Test-Path -LiteralPath $Previous)) {
                    foreach ($CurChild in Get-ChildItem -LiteralPath $PluginDir -Force -ErrorAction SilentlyContinue) {
                        Remove-Item -LiteralPath $CurChild.FullName -Recurse -Force
                    }
                    foreach ($PrevChild in Get-ChildItem -LiteralPath $Previous -Force) {
                        Copy-Item -LiteralPath $PrevChild.FullName -Destination (Join-Path $PluginDir $PrevChild.Name) -Recurse -Force
                    }
                }
                throw
            } finally {
                if (Test-Path -LiteralPath $Previous) { Remove-Item -LiteralPath $Previous -Recurse -Force -ErrorAction SilentlyContinue }
            }
        } finally {
            [IO.Directory]::Delete($Lock)
        }
    } finally {
        if ($Stage) { [IO.Directory]::Delete($Stage, $true) }
        if ($DownloadDir) { [IO.Directory]::Delete($DownloadDir, $true) }
    }

    $Agy = Find-Agy
    if (!$Agy -and $env:GEMINI_ORCHESTRATOR_INSTALL_AGY -eq '1') {
        try {
            $AgyInstaller = (Invoke-WebRequest -UseBasicParsing -Uri 'https://antigravity.google/cli/install.ps1').Content
            & ([ScriptBlock]::Create([string]$AgyInstaller))
            $Agy = Find-Agy
        } catch {
            Write-Warning "Antigravity CLI setup failed. $($_.Exception.Message)"
        }
    }
    if (!$Agy) {
        Write-Host 'Optional Antigravity CLI for headless Claude Opus 5.5 on your Antigravity quota.'
        Write-Host 'irm https://antigravity.google/cli/install.ps1 | iex'
    }

    $Node = Get-Command node -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    $Runner = Join-Path $PluginDir 'scripts\orchestrator_runner.mjs'
    if ($Node -and (Test-Path -LiteralPath $Runner -PathType Leaf)) {
        $RunnerHome = $Parent
        if ($PluginDir -match '^(.*)[\\/]\.gemini[\\/]config[\\/]plugins[\\/]gemini-orchestrator$') {
            $RunnerHome = $Matches[1] + [IO.Path]::DirectorySeparatorChar
        }
        $SavedHome, $SavedProfile, $SavedPath = $env:HOME, $env:USERPROFILE, $env:Path
        $SavedExitCode = $global:LASTEXITCODE
        try {
            $env:HOME = $env:USERPROFILE = $RunnerHome
            if ($Agy) { $env:Path = (Split-Path -Parent $Agy) + [IO.Path]::PathSeparator + $env:Path }
            & $Node.Source $Runner --doctor --refresh
            if ($LASTEXITCODE -ne 0) { Write-Warning "Capability refresh exited $LASTEXITCODE. Run gemini-orchestrator doctor --refresh to retry." }
        } catch {
            Write-Warning "Capability refresh failed. $($_.Exception.Message)"
        } finally {
            $env:HOME, $env:USERPROFILE, $env:Path = $SavedHome, $SavedProfile, $SavedPath
            $global:LASTEXITCODE = $SavedExitCode
        }
    }

    Write-Host ('Gemini Orchestrator installed in {0:F2}s' -f $Timer.Elapsed.TotalSeconds) -ForegroundColor Cyan
    Write-Host $PluginDir
    Write-Host '/gemini-orchestrator  /gemini-orchestrator-pro  /gemini-orchestrator-research'
    Write-Host '/gemini-orchestrator Review this project and propose three concrete improvements.'
} $args
