# Smoothfy 0.4.0 · fork notes

Modified 2027-01-02. Based on [fursonek/smooth v0.7.1](https://github.com/fursonek/smooth/tree/0b93af734ee2cc3ff02f89d10e24eb874bd22107). All six upstream crates, translations, app icon, manifest, Cargo configuration, lockfile and license texts are included. The promotional film, docs images and upstream GitHub actions are excluded. The upstream README is renamed to UPSTREAM.md for reference. Its single-file install and update instructions apply to upstream only. Use the root README for this distribution. This fork is published at [aymanboufounas/Smoothfy](https://github.com/aymanboufounas/Smoothfy).

## Native changes

- `crates/core/src/lib.rs` and the shell install metadata use a separate application identity for settings and startup.
- The shell home and settings views add a Studio action. The dispatcher opens the included companion using an explicit path. `--island` is also available. The packaged shell also recognizes the adjacent Smoothfy.exe. The fork disables upstream self-updates and single-file installer commands to avoid losing the companion or replacing the original install.
- `crates/platform/src/lib.rs` makes the existing GPU module public. The new console binary `smooth-sensors` shares Smooth's Windows counters and media-session adapter. It communicates with the island over inherited standard I/O using one JSON object per line. It exits when its input pipe closes.
- The helper accepts a GPU sample request and the finite transport operations toggle, previous, next, seek and source. It returns device readings, default-adapter transfer rates, battery status and media events. No shell strings or file operations are accepted in this protocol.

## Island

The Electron main process in `island/main.cjs` owns dialogs, selected paths, the tray, window shapes, the single-instance lock and communication with the native helper. The dock, side widgets and top panel are separate transparent windows. Each is hidden until the foreground monitor identifies the desktop or the companion. They are never marked always-on-top. The preload bridge exposes messages to the sandboxed renderer. Main-process actions require the expected frame, local URL and window role. Web navigation, webviews and direct renderer network requests are disabled.

The portable launcher runs one Windows PowerShell process with the included C# monitor and Windows media adapter in `island/windows`. Focus checks run independently of media operations. A pipe carries desktop visibility and session events. Only the fixed toggle, seek, previous, next and source commands are accepted. Spotify is preferred unless a different player is selected. The Rust helper is optional.

The main process scans local desktop items, supplies previews and icons, and holds the paths for launch. Only app IDs travel back from the renderer. A shortcut is read again and checked before opening. Unpinning only changes Smoothfy preferences. The user controls visibility of Explorer icons.

The model connector accepts one local Ollama response per request. A pending edit keeps its own original snapshot, exact replacement and expiry in memory. The only edit decision contains its random ID and a boolean. The renderer highlights the changed region, escapes markup and labels bidirectional controls. Model completions are never run. An undo is another review. The file policy is intended for trusted local development folders. It is not a filesystem sandbox against another process racing local changes.

The user interface in `island/ui` is shared with the separate HTML simulation. The demo uses in-memory fixtures. It does not have the Electron bridge or access to your Windows desktop. The LRC player supports local files and opt-in LRCLIB lookup for Spotify. The main process makes optional HTTPS requests to LRCLIB and Open-Meteo through a fixed host list. Desktop shortcuts, tasks and app classifications stay local. The upstream shell has its own independent music and privacy settings, described in UPSTREAM.md.

## Desktop widget layout

As of 0.4 the widget window uses separate hit regions on a shared canvas. A right-click or the tray starts the layout editor. The main process validates IDs and saved geometry, and stores the layout and shelf position with the other island settings. The note and focus timer stay in the renderer’s local storage. The foreground monitor ignores SmoothShell taskbar surfaces and checks whether Explorer has covered a visible widget window. The three desktop windows stay in the normal window order.

## Verification

The Node suite exercises the filesystem against disposable files, mock model responses, hidden and linked paths, single-use approval, expiry, stale writes, undo, ZIP parsing, manifest validation, GPU parsing and LRC handling. Controller tests use a small DOM double. They check generated view content and transitions, not pixels. Windows CI exercises the PowerShell monitor, connection to Windows media, and session selection with test players. The Electron test uses a temporary desktop, injected focus events and a simulated track. A real Spotify login, actual speakers, Windows shell behavior on the target PC, GPU sensors and model inference need on-device checks.

The new source is distributed under GPL-3.0-only. Retain the licenses of the original project and its component crates. The source launcher downloads Electron separately. The Windows x64 installer and portable app bundle the verified Electron runtime and retain its license and Chromium notices. CI includes the source snapshot and component licenses in Smoothfy-source.zip.
