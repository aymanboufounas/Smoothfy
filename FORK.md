# Smooth AI 0.1.0 · fork notes

Modified 2027-01-01. Based on [fursonek/smooth v0.7.1](https://github.com/fursonek/smooth/tree/0b93af734ee2cc3ff02f89d10e24eb874bd22107). All six upstream crates, translations, app icon, manifest, Cargo configuration, lockfile and license texts are included. The promotional film, docs images and upstream GitHub actions are excluded. The upstream README is renamed to UPSTREAM.md for reference. Its single-file install and update instructions apply to upstream only. Use the root README for this distribution. No public repository was created.

## Native changes

- `crates/core/src/lib.rs` and the shell install metadata use a separate application identity for settings and startup.
- The shell home and settings views add a Studio action. The dispatcher opens the included companion using an explicit path. `--island` is also available. The fork is portable. It disables upstream self-updates and single-file installer commands to avoid losing the companion or replacing the original install.
- `crates/platform/src/lib.rs` makes the existing GPU module public. The new console binary `smooth-sensors` shares Smooth's Windows counters and media-session adapter. It communicates with the island over inherited standard I/O using one JSON object per line. It exits when its input pipe closes.
- The helper accepts a GPU sample request and the finite transport operations toggle, previous, next, seek and source. It returns device readings and media events. No shell strings or file operations are accepted in this protocol.

## Island

The Electron main process in `island/main.cjs` owns dialogs, selected paths, the tray, window shapes, the single-instance lock and communication with the native helper. The pinned shelf and top panel are separate transparent windows. The preload bridge exposes messages to the sandboxed renderer. Main-process actions require the expected frame, local URL and window role. Web navigation, webviews and direct renderer network requests are disabled.

The model connector accepts one local Ollama response per request. A pending edit keeps its own original snapshot, exact replacement and expiry in memory. The only edit decision contains its random ID and a boolean. The renderer highlights the changed region, escapes markup and labels bidirectional controls. Model completions are never run. An undo is another review. The file policy is intended for trusted local development folders. It is not a filesystem sandbox against another process racing local changes.

The user interface in `island/ui` is shared with the separate HTML simulation. The demo uses in-memory fixtures. It does not have the Electron bridge or access to your Windows desktop. The island's own LRC player uses local files. The upstream shell has its own independent music and privacy settings, described in UPSTREAM.md.

## Verification

The Node suite exercises the filesystem against disposable files, mock model responses, hidden and linked paths, single-use approval, expiry, stale writes, undo, ZIP parsing, manifest validation, GPU parsing and LRC handling. Controller tests use a small DOM double. They check generated view content and transitions, not pixels. Windows compilation, Electron window interaction, GPU sensors, actual media playback and model inference have not been verified on a Windows computer.

The new source is distributed under GPL-3.0-only. Retain the licenses of the original project and its component crates. The launcher downloads Electron separately and keeps its accompanying files intact.
