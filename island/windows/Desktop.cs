// Loaded once by Windows PowerShell. The media loop can wait on WinRT without
// delaying foreground changes. No window titles or process names are collected.
using System;
using System.Collections.Concurrent;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

public static class DesktopMonitor {
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern IntPtr GetShellWindow();
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr window, out uint pid);
    [DllImport("user32.dll", CharSet=CharSet.Unicode)]
    static extern int GetClassName(IntPtr window, StringBuilder name, int size);
    [DllImport("user32.dll", CharSet=CharSet.Unicode)]
    static extern IntPtr FindWindowEx(IntPtr parent, IntPtr after, string type, string caption);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr window);
    [DllImport("user32.dll")] static extern bool IsWindow(IntPtr window);

    static readonly BlockingCollection<string> input = new BlockingCollection<string>(32);
    static IntPtr list;
    public static volatile bool Active;

    static bool IconsVisible() {
        if (list == IntPtr.Zero || !IsWindow(list)) {
            var view = FindWindowEx(GetShellWindow(), IntPtr.Zero, "SHELLDLL_DefView", null);
            var worker = IntPtr.Zero;
            while (view == IntPtr.Zero) {
                worker = FindWindowEx(IntPtr.Zero, worker, "WorkerW", null);
                if (worker == IntPtr.Zero) return true;
                view = FindWindowEx(worker, IntPtr.Zero, "SHELLDLL_DefView", null);
            }
            list = FindWindowEx(view, IntPtr.Zero, "SysListView32", null);
        }
        return list == IntPtr.Zero || IsWindowVisible(list);
    }

    static bool OnDesktop(uint owner) {
        var handle = GetForegroundWindow();
        if (handle == IntPtr.Zero) return false;
        uint pid;
        GetWindowThreadProcessId(handle, out pid);
        if (pid == owner || handle == GetShellWindow()) return true;
        var name = new StringBuilder(64);
        GetClassName(handle, name, name.Capacity);
        // CabinetWClass is File Explorer, even when it displays the Desktop folder.
        return name.ToString() == "Progman" || name.ToString() == "WorkerW";
    }

    public static void Start(uint owner) {
        Console.OutputEncoding = new UTF8Encoding(false);
        var reader = new Thread(() => {
            string line;
            while ((line = Console.ReadLine()) != null)
                if (line.Length < 512) input.TryAdd(line);
            input.CompleteAdding();
        });
        reader.IsBackground = true;
        reader.Start();
        var watcher = new Thread(() => {
            int ticks = 0;
            while (!input.IsAddingCompleted) {
                bool active = OnDesktop(owner);
                if (active != Active || ticks == 0) {
                    Active = active;
                    Console.WriteLine("{\"desktop\":" + (active ? "true" : "false") +
                        ",\"icons\":" + (!active || IconsVisible() ? "true" : "false") + "}");
                }
                ticks = (ticks + 1) % 15;
                Thread.Sleep(80);
            }
        });
        watcher.IsBackground = true;
        watcher.Start();
    }
    public static string Read(int ms) {
        string line;
        if (input.TryTake(out line, ms)) return line;
        return input.IsCompleted ? null : "";
    }
}
