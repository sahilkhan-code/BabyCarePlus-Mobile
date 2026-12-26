param(
  [Parameter(Mandatory)][string]$ApiOrigin,
  [Parameter(Mandatory)][string]$FirebaseConfig,
  [Parameter(Mandatory)][string]$ProjectId,
  [Parameter(Mandatory)][string]$Destination,
  [Parameter(Mandatory)][string]$InviteFile,
  [switch]$PrepareOnly
)
$ErrorActionPreference = 'Stop'
if ($ApiOrigin -cnotmatch '^https://[a-z0-9-]+(\.[a-z0-9-]+)*\.run\.app$') { throw 'Expected a Cloud Run HTTPS origin' }
$firebase = Get-Content -Raw -LiteralPath $FirebaseConfig | ConvertFrom-Json
$client = @($firebase.client | Where-Object { $_.client_info.android_client_info.package_name -ceq 'com.babycareplus.staging' })
if ($client.Count -ne 1 -or $firebase.project_info.project_id -cne $ProjectId) { throw 'Wrong staging project or Android app' }
$web = @($client[0].oauth_client | Where-Object { $_.client_type -eq 3 })[0].client_id
if ($web -cnotmatch '^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$' -or !$web.StartsWith("$($firebase.project_info.project_number)-")) { throw 'Missing staging Web OAuth client' }
$source = $PSScriptRoot
$original = "$source/android/app/google-services.json"
if ((Test-Path $original) -and (Get-Content -Raw $original | ConvertFrom-Json).project_info.project_id -eq $ProjectId) { throw 'Choose a separate Firebase project' }
$invite = (Get-Content -LiteralPath $InviteFile -Raw).Trim()
if ($invite -cnotmatch '^[a-f0-9]{64}$') { throw 'Invalid staging invite' }
if (Test-Path $Destination) { throw 'Choose a fresh, short build directory outside Mobile' }
$m = (New-Item -ItemType Directory -Path $Destination).FullName
if ($m.StartsWith("$source\", [StringComparison]::OrdinalIgnoreCase)) { throw 'Build outside Mobile' }
New-Item -ItemType Directory "$m/android/app" | Out-Null
foreach ($item in 'src','assets','app.json','package.json','index.js','App.js','metro.config.js','babel.config.js','react-native.config.js','android/gradle','android/gradlew.bat','android/build.gradle','android/settings.gradle','android/gradle.properties','android/local.properties','android/app/src','android/app/build.gradle','android/app/debug.keystore','android/app/proguard-rules.pro') {
  Copy-Item -LiteralPath "$source/$item" -Destination "$m/$item" -Recurse
}
Copy-Item -LiteralPath $FirebaseConfig -Destination "$m/android/app/google-services.json"
New-Item -ItemType Junction -Path "$m/node_modules" -Target "$source/node_modules" | Out-Null
function Set-StagingValue($path,$pattern,$replacement) {
  $file = "$m/$path"
  $content = [IO.File]::ReadAllText($file)
  if ([regex]::Matches($content,$pattern).Count -ne 1) { throw "Review staging substitution in $path" }
  [IO.File]::WriteAllText($file,($content -creplace $pattern,$replacement))
}
[IO.File]::WriteAllText("$m/src/utils/constants.js","export const BASE_URL = '$ApiOrigin';")
Set-StagingValue 'src/api/apiClients.js' 'const apiClient = axios.create\(\{' "const apiClient = axios.create({ headers: { 'X-Staging-Invite': '$invite' },"
Set-StagingValue 'src/screens/auth/LoginScreen.js' "'[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com'" "'$web'"
Set-StagingValue 'android/app/build.gradle' 'applicationId "com\.babycareplus"' 'applicationId "com.babycareplus.staging"'
Set-StagingValue 'android/app/build.gradle' 'include "armeabi-v7a", "arm64-v8a"' 'include "arm64-v8a"'
Set-StagingValue 'android/app/build.gradle' 'signingConfig signingConfigs.release' 'signingConfig signingConfigs.debug'
Set-StagingValue 'android/app/src/main/res/values/strings.xml' '>BabyCarePlus<' '>BabyCare Staging<'
Set-StagingValue 'android/app/src/main/AndroidManifest.xml' 'android:scheme="babycareplus"' 'android:scheme="babycareplus-staging"'
Set-StagingValue 'metro.config.js' 'const config = \{\};' "const config = {watchFolders:[require('fs').realpathSync(__dirname + '/node_modules')]};"
if ($PrepareOnly) { return }
Push-Location "$m/android"
try {
  .\gradlew.bat :app:assembleRelease -x :app:uploadCrashlyticsMappingFileRelease -PreactNativeArchitectures=arm64-v8a --console=plain --max-workers=4
  if ($LASTEXITCODE) { throw 'Staging build failed' }
  Get-Item 'app/build/outputs/apk/release/app-arm64-v8a-release.apk'
} finally { Pop-Location }
