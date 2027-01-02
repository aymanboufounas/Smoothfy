# Windows smoke test

Use a disposable project folder and leave the original Windows taskbar visible until you have tested the shell.

- [ ] Start Spotify on the PC and play a track. Quit any previous island. Run Test-Offline.cmd from an extraction without the Rust helper. Press Win + D. Check the track, cover when supplied, play/pause and supported skip controls. Switch to Local and back. If a second player is open, cycle through both.
- [ ] Open Spotify, a browser and a windowed app in turn. All island surfaces should disappear, even when pinned. Press Win + D to return. Confirm clicks just outside the glass reach the desktop.
- [ ] Hover over the pill. Move away and watch it collapse without an extra click. Repeat during a pending review and confirm the file is unchanged. Hover again to finish the review.
- [ ] Launch an app from the dock. Return and try Files → Pin app, move it first, hide it and check the original shortcut is intact. Open the arrow and grid button. Search for an app, switch to Table, change its category and pin it. Confirm it survives a restart. Check toggles for desktop items and widgets.
- [ ] Check placement with Windows desktop icons visible and hidden. Minimize the last app using the taskbar, press Win+D, switch away and back, and resume from sleep. Verify recovery without a click with a horizontal and a vertical Smooth taskbar.
- [ ] Right-click a widget. Move the clock, resize the weather card, hide a card, press Done and restart. Confirm that layout and the dock position persist. Test Cancel, Show all, Reset and keyboard controls. Confirm that the gaps still reach Explorer.
- [ ] Enter a note while a sensor reading refreshes. Start Focus and switch away. Check that both survive returning and restarting. Compare battery and network rates with Windows when the helper runs.
- [ ] Select a city, check the five-day forecast and remove the city. Add a task on a future day and another for today. Finish the latter from the desktop and confirm the calendar is in sync.
- [ ] Test Spotify artwork, late image loading and manual cover selection. With Auto enabled check a track with synced lyrics and one without. Disable Auto, then load a local LRC file.
- [ ] Verify top-center positioning and Below desktop icons. Switch from an app with Win+D, resume after sleep and try Refresh desktop from the tray.
- [ ] Start the island twice. One top panel should remain. Test tray, shortcut, Esc, pin, and auto-collapse. Check that clicks outside the island pass through.
- [ ] Pin a folder and a ZIP with a few small photos. Hover, refresh and unpin. Check the originals remain untouched.
- [ ] Open the built-in homepage example in Assistant. Propose a replacement, deny, and compare the file. Repeat, allow, and verify the heading. Approve Undo and confirm the original returns.
- [ ] Stage a change and save a different change in an editor. The stale approval must be rejected. Select the file again to continue.
- [ ] With Ollama stopped, check that Replace still works. With a trusted local model, try Ask and Edit on the example.
- [ ] Try a local audio file and matching LRC. Scrub forward and back. Check that highlighting follows playback.
- [ ] Enable, reorder and import a widget. Restart. Confirm your preferences persist.
- [ ] Quit the companion, run `Build.cmd --native-only`, exit original Smooth and open Try-Shell.cmd. The native AI button should show the existing island. Compare Performance with Task Manager, allowing for different sampling. Start a Windows media session and test supported buttons.
- [ ] Close both components. Confirm the normal taskbar and shortcuts are still available.
