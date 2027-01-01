# Windows smoke test

Use a disposable project folder and leave the original Windows taskbar visible until you have tested the shell.

- [ ] Start the island twice. One top panel should remain. Test tray, shortcut, Esc, pin, and auto-collapse. Check that clicks outside the island pass through.
- [ ] Pin a folder and a ZIP with a few small photos. Hover, refresh and unpin. Check the originals remain untouched.
- [ ] Open the built-in homepage example in Assistant. Propose a replacement, deny, and compare the file. Repeat, allow, and verify the heading. Approve Undo and confirm the original returns.
- [ ] Stage a change and save a different change in an editor. The stale approval must be rejected. Select the file again to continue.
- [ ] With Ollama stopped, check that Replace still works. With a trusted local model, try Ask and Edit on the example.
- [ ] Try a local audio file and matching LRC. Scrub forward and back. Check that highlighting follows playback.
- [ ] Enable, reorder and import a widget. Restart. Confirm your preferences persist.
- [ ] Quit the companion, run Build.cmd, exit original Smooth and open Try-Shell.cmd. The native AI button should show the existing island. Compare Performance with Task Manager, allowing for different sampling. Start a Windows media session and test supported buttons.
- [ ] Close both components. Confirm the normal taskbar and shortcuts are still available.
