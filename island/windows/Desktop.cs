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

    [StructLayout(LayoutKind.Sequential)]
    struct Rect { public int Left, Top, Right, Bottom; }
    delegate bool EnumProc(IntPtr hwnd, IntPtr data);
    [DllImport("user32.dll")] static extern bool EnumWindows(EnumProc callback, IntPtr data);
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr hwnd);
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr hwnd, out Rect rect);
    [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr hwnd, int attr, out int value, int size);
    [DllImport("user32.dll", EntryPoint="GetWindowLongW")] static extern int GetWindowLong(IntPtr hwnd, int index);
    [DllImport("user32.dll")] static extern int GetSystemMetrics(int index);
    static string Kind(IntPtr handle) {
        var name = new StringBuilder(80);
        GetClassName(handle, name, name.Capacity);
        return name.ToString();
    }
    static bool Bar(string kind) {
        return kind == "SmoothShell" || kind == "SmoothShellHost" ||
            kind == "Shell_TrayWnd" || kind == "Shell_SecondaryTrayWnd" ||
            kind == "NotifyIconOverflowWindow" || kind == "TopLevelWindowForOverflowXamlIsland";
    }
    static bool DesktopKind(string kind) { return kind == "Progman" || kind == "WorkerW"; }
    static bool IsApp(IntPtr h, uint owner, bool background) {
        if (h == IntPtr.Zero || !IsWindowVisible(h) || IsIconic(h)) return false;
        uint pid;
        GetWindowThreadProcessId(h, out pid);
        if (pid == owner) return false;
        int cloaked;
        if (DwmGetWindowAttribute(h, 14, out cloaked, 4) == 0 && cloaked != 0) return false;
        Rect rect;
        if (!GetWindowRect(h,out rect) || rect.Right<=rect.Left || rect.Bottom<=rect.Top) return false;
        var kind = Kind(h);
        if (DesktopKind(kind) || Bar(kind) || kind=="tooltips_class32" || kind=="#32768") return false;
        if (!background) return true;
        // On the desktop only count app windows that can actually cover the primary screen.
        // Exclude persistent non-activating overlays, including a vertical glass taskbar.
        int style = GetWindowLong(h,-20);
        if ((style & 0x08000000)!=0 || (style & 0xA0)==0xA0) return false;
        if (rect.Right<=0 || rect.Bottom<=0 || rect.Left>=GetSystemMetrics(0) || rect.Top>=GetSystemMetrics(1)) return false;
        return rect.Right-rect.Left>=100 && rect.Bottom-rect.Top>=90;
    }
    // Win+D and minimizing the last app can leave focus on a tray or a
    // stale window. A window behind Explorer's desktop isn't covering it.
    static bool DesktopHost(IntPtr h) {
        return DesktopKind(Kind(h)) && IsWindowVisible(h) &&
            FindWindowEx(h, IntPtr.Zero, "SHELLDLL_DefView", null) != IntPtr.Zero;
    }
    static bool ClearDesktop(uint owner) {
        bool clear = true;
        EnumWindows(delegate(IntPtr h, IntPtr data) {
            if (DesktopHost(h)) return false;
            if (!IsApp(h,owner,true)) return true;
            clear = false;
            return false;
        }, IntPtr.Zero);
        return clear;
    }
    // Explorer may reorder a still "visible" native window after Show Desktop.
    // Only ask for a repair if our surfaces have fallen behind the icon host.
    static bool Covered(uint owner) {
        bool host = false, covered = false;
        EnumWindows(delegate(IntPtr h, IntPtr data) {
            if (!host) { host = DesktopHost(h); return true; }
            if (!IsWindowVisible(h)) return true;
            uint pid;
            GetWindowThreadProcessId(h,out pid);
            covered = pid == owner && Kind(h).StartsWith("Chrome_WidgetWin");
            return !covered;
        }, IntPtr.Zero);
        return covered;
    }
    static bool OnDesktop(uint owner) {
        var handle = GetForegroundWindow();
        if (handle != IntPtr.Zero && IsWindowVisible(handle) && !IsIconic(handle)) {
            uint pid;
            GetWindowThreadProcessId(handle, out pid);
            if (pid == owner || handle == GetShellWindow() || DesktopKind(Kind(handle))) return true;
            if (IsApp(handle, owner, false)) return false;
        }
        return ClearDesktop(owner);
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
            int ticks = 0, off = 0;
            while (!input.IsAddingCompleted) {
                bool active = OnDesktop(owner);
                off = active ? 0 : off+1;
                if (!active && Active && off < 2) active = true;
                if (active != Active || ticks == 0) {
                    Active = active;
                    Console.WriteLine("{\"desktop\":" + (active ? "true" : "false") +
                        (active && ticks==0 && Covered(owner) ? ",\"covered\":true" : "") +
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

// Preserve the projected WinRT result until it has been converted to a .NET
// stream. The PowerShell binder cannot always select the stream overload on a
// COM wrapper. Framework reflection here does not require the Windows SDK.
public static class WindowsArtwork {
    public static byte[] Read(object op, Type resultType, System.Reflection.MethodInfo asTask, Type extensions) {
        var task=(System.Threading.Tasks.Task)asTask.MakeGenericMethod(resultType).Invoke(null,new object[]{ op });
        if (!task.Wait(2500)) throw new TimeoutException("Cover timed out.");
        object result=task.GetType().GetProperty("Result").GetValue(task,null);
        if (result==null) return null;
        System.IO.Stream stream=result as System.IO.Stream;
        if (stream==null) {
            foreach(var m in extensions.GetMethods()){
                if(m.Name!="AsStream" || m.GetParameters().Length!=1)continue;
                stream=(System.IO.Stream)m.Invoke(null,new object[]{result});
                break;
            }
        }
        if(stream==null)throw new InvalidOperationException("Missing Windows stream adapter.");
        using(stream)
        using(var bytes=new System.IO.MemoryStream()){
            if(stream.CanSeek)stream.Seek(0,System.IO.SeekOrigin.Begin);
            var buffer=new byte[65536];
            int count;
            while((count=stream.Read(buffer,0,buffer.Length))!=0){
                if(bytes.Length+count>8388608)return null;
                bytes.Write(buffer,0,count);
            }
            return bytes.ToArray();
        }
    }
}

