using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public static class AppIcon {
    [ComImport, Guid("bcc18b79-ba16-442f-80c4-8a59c30c463b"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IImageFactory {
        [PreserveSig] int GetImage(Size size, uint flags, out IntPtr hbitmap);
    }
    [DllImport("shell32.dll", CharSet=CharSet.Unicode, ExactSpelling=true)]
    static extern int SHCreateItemFromParsingName(string name, IntPtr context, ref Guid iid, [MarshalAs(UnmanagedType.Interface)] out IImageFactory result);
    [DllImport("gdi32.dll")] static extern bool DeleteObject(IntPtr hObject);
    public static string Read(string id) {
        var iid=typeof(IImageFactory).GUID;
        IntPtr bitmap=IntPtr.Zero;
        IImageFactory item=null;
        try {
            if (SHCreateItemFromParsingName("shell:AppsFolder\\"+id,IntPtr.Zero,ref iid,out item)!=0) return "";
            if(item.GetImage(new Size(64,64),4,out bitmap)!=0) return "";
            using (var icon=Bitmap.FromHbitmap(bitmap))
            using (var ms=new MemoryStream()) {
                icon.Save(ms,ImageFormat.Png);
                return Convert.ToBase64String(ms.ToArray());
            }
        } catch { return ""; }
        finally {
            if (bitmap!=IntPtr.Zero) DeleteObject(bitmap);
            if (item!=null) Marshal.ReleaseComObject(item);
        }
    }
}
