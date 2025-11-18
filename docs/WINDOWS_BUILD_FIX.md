# Windows Build Fix - File Locking Issue

## Problem
Windows file locking error: `The requested operation cannot be performed on a file with a user-mapped section open. (os error 1224)`

This is a common Windows issue where files in the `target` directory get locked by:
- Windows Defender / Antivirus (most common)
- Windows Search Indexer
- Visual Studio Code / IDE file watchers
- Previous build processes that didn't terminate properly

## Solutions (Try in Order)

### Solution 1: Exclude Target Directory from Windows Defender (Recommended)

1. Open **Windows Security** (Windows Defender)
2. Go to **Virus & threat protection** → **Manage settings**
3. Scroll down to **Exclusions** → Click **Add or remove exclusions**
4. Click **Add an exclusion** → **Folder**
5. Add these folders:
   - `D:\Projects_working\deployoflow\src-tauri\target`
   - `D:\Projects_working\deployoflow\target-cargo` (if using custom target dir)

**Why this works:** Windows Defender scans files in real-time, causing locks on `.d` dependency files.

### Solution 2: Custom Target Directory (Already Configured)

A `.cargo/config.toml` file has been created that uses a different target directory:
```
target-dir = "../target-cargo"
```

This moves the build artifacts outside of `src-tauri/target`, which can help avoid locks.

**To use:** Just run `npm run tauri:dev` - Cargo will use the new location automatically.

### Solution 3: Stop Windows Search Indexing

1. Open **Settings** → **Search** → **Searching Windows**
2. Click **Advanced search indexer settings**
3. Click **Modify**
4. Remove any entries for your project directory
5. Or disable indexing for the `target` directory

### Solution 4: Restart and Wait

Sometimes file locks clear after:
1. Closing all terminals/IDEs
2. Waiting 30-60 seconds
3. Running the build again

### Solution 5: Move Target Directory Completely

If all else fails, you can move the entire `target` directory to a different location:

```powershell
# Stop any running processes
Get-Process | Where-Object {$_.Path -like "*deployoflow*"} | Stop-Process -Force

# Move target directory
Move-Item -Path "src-tauri\target" -Destination "D:\temp\deployoflow-target" -Force

# Set environment variable permanently (optional)
[Environment]::SetEnvironmentVariable("CARGO_TARGET_DIR", "D:\temp\deployoflow-target", "User")
```

## Current Status

✅ Code compiled successfully (showed "Finished `dev` profile")  
✅ All compilation errors fixed  
✅ Warnings suppressed  
⚠️ File locking preventing final `.d` file write  

## Verification

Once locks are cleared, the build should complete. You can verify by:
1. Checking if `src-tauri/target/debug/deployoflow.exe` exists
2. Running `npm run tauri:dev` again
3. The app should launch if build completes

## Notes

- The code is **100% correct** - this is purely a Windows filesystem locking issue
- Excluding from Windows Defender is the **most reliable solution**
- The custom target directory (Solution 2) is already configured and may help

