@echo off
setlocal
set "RED_FLAG_NODE="
for /f "delims=" %%N in ('where.exe node.exe 2^>nul') do if not defined RED_FLAG_NODE set "RED_FLAG_NODE=%%N"
if defined RED_FLAG_NODE goto run

if exist "%ProgramFiles%\nodejs\node.exe" set "RED_FLAG_NODE=%ProgramFiles%\nodejs\node.exe"
if defined RED_FLAG_NODE goto run
if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" set "RED_FLAG_NODE=%LOCALAPPDATA%\Programs\nodejs\node.exe"
if defined RED_FLAG_NODE goto run

set "PATH=%SystemRoot%\System32\WindowsPowerShell\v1.0;%PATH%"
for /f "usebackq delims=" %%N in (`powershell.exe -NoProfile -NonInteractive -Command "$latest = $null; foreach ($pkg in (Get-AppxPackage -Name 'OpenAI.CodexPrimaryRuntime*' -ErrorAction SilentlyContinue)) { $candidate = Join-Path $pkg.InstallLocation 'dependencies\node\bin\node.exe'; if ((Test-Path -LiteralPath $candidate -PathType Leaf) -and (!$latest -or $pkg.Version -gt $latest.Version)) { $latest = $pkg } }; if ($latest) { Join-Path $latest.InstallLocation 'dependencies\node\bin\node.exe' }"`) do set "RED_FLAG_NODE=%%N"
if defined RED_FLAG_NODE goto run

echo [MISSING] Node.js in this terminal
echo           Install Node.js 24 LTS and open a new terminal.
exit /b 1

:run
"%RED_FLAG_NODE%" "%~dp0check-local-setup.cjs"
exit /b %errorlevel%
