# Smooth AI · Windows 11

Personal, unofficial fork of [Smooth 0.7.1](https://github.com/fursonek/smooth/tree/v0.7.1) with an optional top island. The original Rust taskbar remains available. The new English-language island uses Electron. It can also run on its own.

**Build status** · Source distribution. The archive contains no Windows executable, preinstalled model or audio. The Node tests were run on Linux. A Windows build, real GPU, real media session, real Ollama service and live window behavior still need Windows validation. See [FORK.md](FORK.md) for the architecture, provenance and test scope.

## Test without Ollama on Windows 11

Extract the ZIP and double-click **Test-Offline.cmd**. Quit any running Smooth AI instance from the tray first. The first launch still needs internet for the verified Electron download described below. No model, Node.js installation or Rust build is required.

Open **Assistant → Open the included homepage.html example → Propose edit**. Try **Deny** first. To test a real write to the example, propose it again and choose **Allow**. Use **Undo → Allow** to restore it. This mode uses exact text replacement and skips all Ollama requests. For AI chat later, quit from the tray and run **Start.cmd**.

## 1 · Try the top island

1. Extract the entire ZIP to a writable local folder, for example `C:\Users\Ayman\SmoothAI`. Keep the files together.
2. Double-click **Start.cmd**. It uses Windows PowerShell to fetch the matching x64 or ARM64 [Electron 45.8.3 runtime](https://github.com/electron/electron/releases/tag/v45.8.3) from its official GitHub release on the first launch. Allow about 159 MB of download and 600 MB of free space. It verifies the archive digest before extraction to `runtime`. You can inspect the launcher with a text editor before starting. Keep Windows security protections enabled.
3. The top island can run alongside the original Smooth. Choose **Files → Pin folder** and **Pin ZIP**, then hover over the pins near the bottom of the screen. The line underneath moves the shelf. Use **Refresh** after changing the contents.
4. Use the little pin at the top to keep the panel expanded. Press **Esc** to shrink, hover to reopen, or use **Ctrl + Alt + Space** if available. The tray icon also opens the island and gives a Quit option.

If an organization blocks the runtime download, use an approved installation of Node.js 24+ and npm in the `island` folder. Run `npm install` followed by `npm start`. The Rust shortcut expects the runtime set up by Start.cmd. Do not disable protection or run as administrator to fix a download warning.

The separate HTML preview is a simulation. It uses an example GPU, an in-memory website and a silent playback timeline. You can also play your own audio and load an LRC file in it. It cannot communicate with your Windows desktop or a model. No wallpaper is installed.

## 2 · Try a file approval before installing a model

1. On a fresh launch, click **Assistant → Open the included homepage.html example**. This selects `examples\website\homepage.html` in offline Replace mode. You can also choose its folder from Workspace.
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

## 4 · Build the modified Rust shell and Windows media helper

This step enables the native **AI** button, Windows media sessions and GPU counters from Smooth.

1. Install a recent [Rust MSVC toolchain](https://rustup.rs/) (1.90 or higher) and [Visual Studio Build Tools](https://visualstudio.microsoft.com/downloads/) with **Desktop development with C++** and a Windows SDK. Use the architecture of your PC. Open a new terminal after installation.
2. Exit any running copy of the island from its tray icon. Double-click **Build.cmd**. Cargo uses the included lockfile. The first build needs an internet connection for dependencies. Keep the two generated executables by the launcher.
3. Exit the original Smooth before starting the fork. Double-click **Try-Shell.cmd**. This starts the island and **SmoothAI.exe --try**. Windows keeps its own taskbar and shortcuts in trial mode.
4. Open Smooth's Home panel and use **AI** to bring the island forward. To start the full shell, quit the trial, then run **SmoothAI.exe** without arguments. Use **Start.cmd** too if you want the island. The native shell and the island quit independently.
5. To stop the native shell from its folder, use `.\SmoothAI.exe --quit`. If needed, use `.\SmoothAI.exe --restore` to request taskbar restoration. Use the tray icon to quit the island.

This fork uses separate application names for the normal settings paths. Leave `SMOOTH_HOME` unset to avoid sharing an overridden data directory. The portable fork omits the upstream single-file installer and updater. To remove it, turn off optional startup in the shell, quit both parts and remove the extracted folder when you no longer need it. Island preferences live under the Electron user-data folder, normally `%APPDATA%\Smooth AI Island`. Rust settings use `%LOCALAPPDATA%\Smooth AI`. Do not delete user data unless you want to discard it.

## 5 · Controls and limits

| Area | What to try |
| --- | --- |
| Music | Add local audio to a queue, play, pause, seek, repeat, change volume and load a timestamped `.lrc` file. Select audio and a same-name LRC together for automatic pairing. No music or lyrics are supplied. |
| Windows audio | After a native build, use **Music → Windows** to follow media sessions exposed by the player. Seek and next/previous depend on the app. Load a local LRC for the current track. |
| Performance | CPU, memory, up to 60 GPU readings and device selection. The native helper reports driver-supported GPU load, memory and available temperature. Shared memory can be included on integrated devices. A standard NVIDIA installation with `nvidia-smi.exe` can additionally provide power and fan speed, even without a native build. A dash indicates unavailable data. |
| Files | A separate movable shelf holds up to four local pins. Previews show up to 12 names and use a few small JPEG, PNG or WebP thumbnails. ZIPs are read in memory. Large directories, ZIP64, split archives and encrypted thumbnails have limited or no support. A ZIP click reveals the archive in Explorer. Windows icons and file associations stay unchanged. |
| Widgets | Toggle up to three on Home, reorder them, make a note, or import `examples\temperature.json`. Imported manifests are stored in island preferences. See [plugin format](docs/PLUGINS.md). |
| Appearance | Choose Violet, Ice or Rose and Soft, Spring or Off. System reduced-motion preference is respected. The clear areas use transparency and tinted layers. Windows compositor effects can differ from the preview. |

The island uses additional memory and CPU compared with the original native shell. No benchmark was performed. Only the main display is targeted by the top island. The shelf is an ordinary frameless window that other windows can cover.

## 6 · Checks

With Node.js 24+, run `node --test` from `island`. **Check.cmd** runs the tests and adds Cargo checks when Rust is present. For Windows verification, work through the short [checklist](docs/WINDOWS-CHECK.md).

The original Rust project is under GPL-3.0-only. See [LICENSE](LICENSE), [upstream documentation](UPSTREAM.md) and the license files inside the individual crates. This project is independent of the original developers, TwoCode and Microsoft.
