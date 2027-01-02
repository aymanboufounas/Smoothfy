# Smoothfy 0.4 · Windows 11

Personal, unofficial fork of [Smooth 0.7.1](https://github.com/fursonek/smooth/tree/v0.7.1) with an optional top island. The original Rust taskbar remains available. The new English-language island uses Electron. It can also run on its own.

[Windows builds](https://github.com/aymanboufounas/Smoothfy/actions/workflows/build-windows.yml) · [Source ZIP](https://github.com/aymanboufounas/Smoothfy/archive/refs/heads/main.zip) · [Windows checks](https://github.com/aymanboufounas/Smoothfy/actions/workflows/island.yml) · [Fork notes](FORK.md)

## Install Smoothfy on Windows 11 x64

1. Quit the old island from its tray icon using **Quit island**. Sign in to GitHub, open **Windows builds** above and choose the latest successful run. Under **Artifacts**, download **Smoothfy-Setup-x64**.
2. Extract the ZIP and run **Smoothfy-Setup-x64.exe**. The unsigned installer installs for your Windows account and adds **Smoothfy** to Start. It includes Electron and the native helper. You can use the desktop without Node.js, Rust or Ollama.
3. Open **Smoothfy** from Start and press **Win + D**. The island and dock appear on the desktop. To hide the Windows shortcuts around them, right-click empty wallpaper, open **View** and untick **Show desktop icons**. Repeat to show them again. This also hides Explorer's folders and Recycle Bin. Your shortcuts are still available in the Smoothfy library.
4. Use the tray menu to quit the island. To uninstall, quit first and open **Settings → Apps → Installed apps → Smoothfy**. Your personal settings and tasks stay in your Windows profile.

**Portable option** — Extract all of **Smoothfy-Portable-x64** and open **Smoothfy.exe**. Keep the files together. The installed and portable editions share preferences and a single running instance. The separate **SmoothAI.exe** is the optional taskbar replacement. The installer leaves your existing taskbar alone.

The setup ZIP includes a SHA-256 file. Compare it with the value printed in the workflow's build step and the output of `Get-FileHash .\Smoothfy-Setup-x64.exe -Algorithm SHA256` in PowerShell. This checks the download. The installer has no publisher signature. Only run builds you trust.

To start with all Ollama requests disabled, quit first and run `.\Smoothfy.exe --offline` from the program folder. Use `.\Smoothfy.exe --quit` to close the running island. The installed folder defaults to `%LOCALAPPDATA%\Programs\Smoothfy`.

## Arrange your desktop

**Right-click a widget** or open **Settings → Desktop widgets → Edit layout**. You can also choose **Edit desktop widgets** from the tray. The island folds while you edit.

- Drag a card to move it. Drag its lower-right corner to resize it. The × in the upper-right hides just that card.
- Choose **Done** to save and lock the layout. **Cancel** discards changes. **Show all** restores hidden cards. **Reset** puts the two columns back in their default positions. Choose **Done** to confirm the reset.
- With a move handle focused, use the arrow keys to move and Shift + arrows to resize. Add Ctrl for one-pixel steps. Escape cancels editing.
- The dock moves by its bottom handle and remembers its position separately. Choose **Recenter dock** in the tray to restore automatic placement. The island stays at the top center.

The ten cards share the primary Windows desktop. Switching into an app hides Smoothfy. Minimizing the last app or pressing **Win + D** brings it back. Smoothfy checks again after Explorer settles and after waking from sleep. It leaves the spaces between cards clickable.

The calendar arrows page through two weeks at a time. Click a date for its tasks. Add a task directly on Today and press Enter. **Quick Notes** saves locally as you type. In **Focus**, click the duration label to change sessions, use the center control to start or pause and use the circular arrow to reset. The timer uses a deadline and continues across desktop switches. The network chart shows traffic on the Windows default adapter. Battery time appears only if Windows reports it. The installer and portable edition include the Rust helper for these readings.

## Run from the source ZIP without Ollama

1. Quit the old island using its tray icon. Extract the **entire Source ZIP** to a new writable folder and run **Test-Offline.cmd**. The first launch downloads Electron. No model, Node.js installation or Rust build is required.
2. **Press Win + D** or minimize your apps. The island starts as a small pill. Hover to expand it. Moving the pointer away starts the closing animation after 160 ms. Pinning keeps it expanded on the desktop. Switching to another app hides all three companion windows, including a pinned island.
3. **Play a track in Spotify Desktop**, return with Win + D and open **Music**. The Windows source switches its label to **Spotify** when detected. Try pause, resume and next from the island or the side widget. **Next app** cycles through available players. **Local** plays your own audio. The desktop widget always follows Windows.
4. **Click the arrow beside the dock apps** or the grid button to open the app library. Type to search apps and folders. Press Enter to open the first match, Esc to dismiss. Use **Table** to change categories and pin an app to the front of the dock. Your choices are local. The folder arrow still cycles through folder previews.
5. **Open the clock or Today** for the monthly calendar. Pick a day, add a task and press Enter. You can check off today's tasks from the desktop. **Weather** lets you choose a city for current conditions and a five-day forecast.
6. The island is centered at the top of the primary monitor. **Settings → Below desktop icons** moves it down one row. Smoothfy leaves Explorer's icons untouched. If the desktop doesn't come back after switching apps, try the tray menu's **Refresh desktop** option.

### App library

Smoothfy reads Desktop and Public Desktop shortcuts, ZIPs and folders. Opening the library also indexes local Start menu shortcuts and supported Windows Store apps. The first scan may take a few seconds. The dock displays eight apps and the library shows six favorites plus the full alphabetical list. Manually pinned apps come first. Pin a trusted local executable or shortcut in **Files**. Numeric Steam game shortcuts are also supported. Other web shortcuts are ignored.

| Category | Examples when installed |
| --- | --- |
| Dev | Visual Studio Code, Git Bash, Zed, Docker Desktop, Unity Hub |
| Games | Rockstar Games Launcher, Grand Theft Auto V, Stumble Guys, MuMuPlayer |
| Browsers | Brave, MoreLogin, BitBrowser, AdsPower |
| Media | Spotify, IB Player |
| Social | Discord, Teams |
| Office | Word, PowerPoint, Access |
| System | File Explorer, NVIDIA App, Norton |
| Other | Apps without a matching name rule |

Use **Files** to refresh shortcuts, pin a folder or ZIP, move items forward, hide a shortcut or restore automatic items. Your original files stay in place. Turn off **Settings → Desktop items** to limit discovery. Click the cover in Music to pick an image for that track in the current session if the player supplies none.

### Online options and privacy

**Test-Offline.cmd** disables Ollama. The optional services below need an internet connection. Both start off. Tasks stay on this computer.

- **Music → Spotify → Auto** looks up the track title and artist on [LRCLIB](https://lrclib.net/) while Music is open. The lookup prefers timed lyrics and checks the track duration. Some tracks have plain text or no entry. Recent matches stay in memory. Use **Load .lrc** for your own timestamped file. Neither option downloads audio.
- **Weather → Find city** sends the search term to [Open-Meteo](https://open-meteo.com/). Selecting a result saves its coordinates and latest forecast locally. Updates use those coordinates about every 20 minutes on the desktop. **Remove city** stops updates. Weather data by Open-Meteo, location data by GeoNames.

### If Spotify is missing

Choose **Music → Windows** after using local audio. Use **Open Spotify** or open the installed player yourself, start a track on this PC, then minimize it. Allow a moment for the session to appear. If another player is shown, select **Next app**. Browser playback may be listed as the browser. The controls depend on the session the player exposes to Windows. Spotify handles sign-in and audio playback.

Windows PowerShell 5.1 runs one local helper while the island is open. It checks the foreground window and reads Windows media controls. Playback stays in the player. Switching away pauses desktop sampling. If an organization blocks the helper, the companion stays hidden instead of appearing over other apps. Keep Windows protections enabled.

### Optional offline edit test

Open **Assistant → Open the included homepage.html example → Propose edit**. Try **Deny** first. To test a real write to the example, propose it again and choose **Allow**. Use **Undo → Allow** to restore it. This mode uses exact text replacement and skips all Ollama requests. For AI chat later, quit from the tray and run **Start.cmd**.

## 1 · Try the top island

1. Extract the entire ZIP to a writable local folder, for example `C:\Users\Ayman\SmoothAI`. Keep the files together.
2. Double-click **Start.cmd**. It uses Windows PowerShell to fetch the matching x64 or ARM64 [Electron 45.8.3 runtime](https://github.com/electron/electron/releases/tag/v45.8.3) from its official GitHub release on the first launch. Allow about 159 MB of download and 600 MB of free space. It verifies the archive digest before extraction to `runtime`. You can inspect the launcher with a text editor before starting. Keep Windows security protections enabled.
3. Return to your desktop. The handle beneath the dock moves the dock and folders together. Click **Files → Refresh** to rescan. Turn off **Settings → Desktop items** to show only your own pins. Use **Edit layout** to hide individual cards or switch off **Desktop widgets** to hide the whole group.
4. Press **Esc** to shrink, hover to reopen, or use **Ctrl + Alt + Space** on the desktop if available. The tray icon gives a Quit option. A collapsed file approval stays pending until you review it or it expires.

If an organization blocks the runtime download, use an approved installation of Node.js 24+ and npm in the `island` folder. Run `npm install` followed by `npm start`. The Rust shortcut expects the runtime set up by Start.cmd. Do not disable protection or run as administrator to fix a download warning.

The separate HTML preview is a simulation. It uses an example GPU, an in-memory website and a silent playback timeline. You can also play your own audio and load an LRC file in it. It cannot communicate with your Windows desktop or a model. No wallpaper is installed.

## 2 · Try a file approval before installing a model

1. On a fresh launch, click **Assistant → Open the included homepage.html example**. This selects the included homepage in Replace mode. Packaged builds create a private working copy under the island user-data folder when you first open the example. You can also choose its folder from Workspace.
2. Click **Propose edit**. The two columns show the current and proposed text. A colored block marks the changed region.
3. Click **Deny** to discard the proposal. Try again and click **Allow** to write just that file. **Undo** makes a second proposal to restore the last version. Approve it to restore the example. This also works offline.
4. The example starts with `Find a space near you.` as its heading. Replace mode matches exactly once, so after approving it, undo before trying the same text again.

For your own work, choose **Workspace → Choose folder → Select file**. A project can also be opened in Explorer, VS Code or Windows PowerShell using the buttons. Only open trusted projects in development tools. The project tab reads a top-level file list and the Git HEAD reference. It never invokes repository commands.

## 3 · Connect the assistant

Install [Ollama for Windows](https://docs.ollama.com/windows) and choose a local text model. For a small starter, open PowerShell and run the following command.

```powershell
ollama pull qwen2.5-coder:1.5b
```

Open Assistant, refresh the model list and select the model. **Ask** sends a single question. **Edit file** sends a request, one selected filename and its text to the local Ollama endpoint. A larger model may give better structured edits. For the example, try “Change only the h1 to Welcome to GarageShare. Keep all other lines.” Some models return invalid JSON or truncate a long file. Review the complete replacement before allowing it.

- The app calls only `127.0.0.1:11434` for AI. It filters known remote model tags. Use a trusted local Ollama installation and model. Do not select secrets. The app has no voice commands, shell tool for the model or automatic approval.
- A proposed edit expires in ten minutes. File selection, single-use authorization and the approved text live in the main process. Each change is checked again before a same-directory file replacement. Changing a selection or quitting discards undo history. A pending proposal prevents navigation. Deny it to leave.
- Only regular UTF-8 text or source files up to 48 KiB inside the project are accepted. Hidden paths, links, hard-linked files, certain generated directories and binary files are excluded. Use a dedicated local project folder and keep a backup. Simultaneous external writes cannot be completely prevented. Replacing a file may change metadata or custom permissions. Approval applies to edits by this assistant, not to other applications or agents.
- The preview can demonstrate the prompts without file access. An Ollama installation is needed only for real model responses.

## 4 · Build the Windows app from source

Use **Actions → Build Smoothfy for Windows → Run workflow** on GitHub to compile the current branch. Each successful run produces the setup ZIP and a second ZIP with the portable app. The workflow packages a snapshot of the corresponding source as `Smoothfy-source.zip` and checks both editions on a Windows runner before uploading them. Download artifacts before they expire or run the workflow again.

To build locally on Windows 11 x64, install [Node.js 24 x64](https://nodejs.org/), [Rust MSVC](https://rustup.rs/) 1.90 or newer and [Visual Studio Build Tools](https://visualstudio.microsoft.com/downloads/) with **Desktop development with C++** and a Windows SDK. For the installer, add [Inno Setup 6](https://jrsoftware.org/isdl.php). Set `ISCC` to the full path of `ISCC.exe` if installed in a custom location.

1. Quit any old copy. Extract the source and open **Build.cmd** in the project root. The first build downloads Rust dependencies and verifies the Electron runtime archive. No npm install is needed for packaging.
2. Open `out\Smoothfy\Smoothfy.exe` to run the portable app. Treat this folder as generated output. Each build replaces it. With Inno Setup installed you also get `out\Smoothfy-Setup-x64.exe` and its checksum. To require an installer in automation, run `node packaging/build.cjs --require-setup`.
3. To build only the two Rust programs for the source launcher, use `.\Build.cmd --native-only`. This keeps the original workflow for **Try-Shell.cmd**.

### Optional Rust taskbar

Quit the original Smooth before starting another taskbar. From the folder containing the binaries, `.\SmoothAI.exe --try` keeps the Windows taskbar visible, and `.\SmoothAI.exe` starts the replacement. The **AI** button and `.\SmoothAI.exe --island` open the desktop companion. In a source checkout, run **Start.cmd** once first to prepare the runtime.

The taskbar and island quit independently. Use `.\SmoothAI.exe --quit` to exit the taskbar and `.\SmoothAI.exe --restore` to request Windows taskbar restoration if needed. Turn off any optional shell autostart before removing the program.

This fork uses separate application names for the normal settings paths. Leave `SMOOTH_HOME` unset to avoid sharing an overridden data directory. To remove the portable edition, quit both parts and remove the extracted folder when you no longer need it. Island preferences live under the Electron user-data folder, normally `%APPDATA%\Smooth AI Island`. Rust settings use `%LOCALAPPDATA%\Smooth AI`. Do not delete user data unless you want to discard it.

## 5 · Controls and limits

| Area | What to try |
| --- | --- |
| Music | Add local audio to a queue, play, pause, seek, repeat, change volume and load a timestamped `.lrc` file. Select audio and a same-name LRC together for automatic pairing. No music or lyrics are supplied. |
| Windows audio | Use **Music → Windows** to follow media sessions exposed by the player. Seek and next/previous depend on the app. Load a local LRC for the current track. |
| Performance | CPU, memory, up to 60 GPU readings and device selection. The native helper reports driver-supported GPU load, memory and available temperature. Shared memory can be included on integrated devices. A standard NVIDIA installation with `nvidia-smi.exe` can additionally provide power and fan speed, even without a native build. A dash indicates unavailable data. |
| Files | The movable shelf shows four folders or archives per page. Up to 24 folders or ZIPs and 520 app candidates are considered. Local EXEs and shortcuts to them are supported. Launch only apps you trust. Previews show up to 12 names and use a few small JPEG, PNG or WebP thumbnails. ZIPs are read in memory. Large directories, ZIP64, split archives and encrypted thumbnails have limited or no support. A ZIP click reveals the archive in Explorer. Windows icons and file associations stay unchanged. |
| Widgets | Toggle up to three on Home, reorder them, make a note, or import `examples\temperature.json`. Imported manifests are stored in island preferences. See [plugin format](docs/PLUGINS.md). |
| Appearance | Choose Violet, Ice or Rose and Soft, Spring or Off. System reduced-motion preference is respected. The clear areas use transparency and tinted layers. Windows compositor effects can differ from the preview. |

The island uses additional memory and CPU compared with the original native shell. No benchmark was performed. Only the main display is targeted by the top island. The island, dock and widgets only appear while the desktop or Smoothfy has focus. The separate native taskbar is independent.

## 6 · Checks

With Node.js 24+, run `node --test` from `island`. **Check.cmd** runs the tests and adds Cargo checks when Rust is present. For Windows verification, work through the short [checklist](docs/WINDOWS-CHECK.md).

The original Rust project is under GPL-3.0-only. See [LICENSE](LICENSE), [upstream documentation](UPSTREAM.md) and the license files inside the individual crates. This project is independent of the original developers, TwoCode and Microsoft.
