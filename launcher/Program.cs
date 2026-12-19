// XB3Guide launcher: a single-file WinForms + WebView2 shell around the offline guide (src/web).
// Embedded resources: www.zip, Microsoft.Web.WebView2.Core.dll, Microsoft.Web.WebView2.WinForms.dll, WebView2Loader.dll
using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;

static class Program
{
    public static string DataDir;
    public static string BinDir;
    public static string WwwDir;

    [STAThread]
    static void Main()
    {
        DataDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "XB3Guide");
        Directory.CreateDirectory(DataDir);
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        try
        {
            Prepare();
        }
        catch (Exception ex)
        {
            MessageBox.Show("初始化失败：\n" + ex.Message, "异度之刃3 攻略手册", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return;
        }
        AppDomain.CurrentDomain.AssemblyResolve += Resolve;
        Run();
    }

    [MethodImpl(MethodImplOptions.NoInlining)]
    static void Run() { Application.Run(new MainForm()); }

    static Stream Res(string name) { return Assembly.GetExecutingAssembly().GetManifestResourceStream(name); }

    static string HashOf(Stream s)
    {
        using (var md5 = MD5.Create())
        {
            byte[] h = md5.ComputeHash(s);
            var sb = new StringBuilder();
            for (int i = 0; i < 6; i++) sb.Append(h[i].ToString("x2"));
            return sb.ToString();
        }
    }

    // Extract the web content and WebView2 binaries once per build (folder keyed by content hash).
    static void Prepare()
    {
        string ver;
        using (var s = Res("www.zip")) ver = HashOf(s);
        WwwDir = Path.Combine(DataDir, "www_" + ver);
        BinDir = Path.Combine(DataDir, "bin_" + ver);
        if (!File.Exists(Path.Combine(WwwDir, ".ok")))
        {
            string tmp = WwwDir + ".tmp";
            if (Directory.Exists(tmp)) Directory.Delete(tmp, true);
            Directory.CreateDirectory(tmp);
            using (var s = Res("www.zip"))
            using (var zip = new ZipArchive(s, ZipArchiveMode.Read, false, Encoding.UTF8))
            {
                foreach (var e in zip.Entries)
                {
                    if (string.IsNullOrEmpty(e.Name)) continue;
                    string dest = Path.Combine(tmp, e.FullName.Replace('/', Path.DirectorySeparatorChar));
                    Directory.CreateDirectory(Path.GetDirectoryName(dest));
                    using (var es = e.Open())
                    using (var fs = File.Create(dest)) es.CopyTo(fs);
                }
            }
            File.WriteAllText(Path.Combine(tmp, ".ok"), DateTime.Now.ToString("s"));
            if (Directory.Exists(WwwDir)) Directory.Delete(WwwDir, true);
            Directory.Move(tmp, WwwDir);
        }
        if (!File.Exists(Path.Combine(BinDir, "WebView2Loader.dll")))
        {
            Directory.CreateDirectory(BinDir);
            foreach (var n in new[] { "Microsoft.Web.WebView2.Core.dll", "Microsoft.Web.WebView2.WinForms.dll", "WebView2Loader.dll" })
                using (var s = Res(n))
                using (var fs = File.Create(Path.Combine(BinDir, n))) s.CopyTo(fs);
        }
        // An older guide window can remain open during an update. Its maps
        // and images are loaded on demand, so defer cleanup until a solo launch.
        using (var current = Process.GetCurrentProcess())
        {
            foreach (var other in Process.GetProcessesByName(current.ProcessName))
                using (other) if (other.Id != current.Id) return;
        }
        // Only remove versioned cache entries created by this launcher.
        foreach (var d in Directory.GetDirectories(DataDir))
        {
            string name = Path.GetFileName(d);
            if (System.Text.RegularExpressions.Regex.IsMatch(name, @"^(www|bin)_[0-9a-f]{12}$") && !name.EndsWith(ver))
                try { Directory.Delete(d, true); } catch { }
        }
    }

    static Assembly Resolve(object sender, ResolveEventArgs args)
    {
        string n = new AssemblyName(args.Name).Name;
        string p = Path.Combine(BinDir, n + ".dll");
        return File.Exists(p) ? Assembly.LoadFrom(p) : null;
    }
}

class MainForm : Form
{
    Microsoft.Web.WebView2.WinForms.WebView2 web;
    string boundsFile;

    [DllImport("dwmapi.dll")]
    static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int value, int size);

    public MainForm()
    {
        Text = "异度之刃3 攻略手册";
        AutoScaleMode = AutoScaleMode.None;
        BackColor = Color.FromArgb(7, 11, 22);
        try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }
        boundsFile = Path.Combine(Program.DataDir, "window.txt");
        var wa = Screen.PrimaryScreen.WorkingArea;
        StartPosition = FormStartPosition.Manual;
        int w = Math.Min(wa.Width, Math.Max(1100, (int)(wa.Width * 0.82))), h = Math.Min(wa.Height, Math.Max(700, (int)(wa.Height * 0.86)));
        Bounds = new Rectangle(wa.X + (wa.Width - w) / 2, wa.Y + (wa.Height - h) / 2, w, h);
        MinimumSize = new Size(960, 620);
        LoadBounds();

        web = new Microsoft.Web.WebView2.WinForms.WebView2();
        web.Dock = DockStyle.Fill;
        web.DefaultBackgroundColor = Color.FromArgb(7, 11, 22);
        Controls.Add(web);
        Load += async (s, e) => { await InitWeb(); };
        FormClosing += (s, e) => SaveBounds();
    }

    protected override void OnHandleCreated(EventArgs e)
    {
        base.OnHandleCreated(e);
        try { int on = 1; if (DwmSetWindowAttribute(Handle, 20, ref on, 4) != 0) DwmSetWindowAttribute(Handle, 19, ref on, 4); } catch { }
    }

    async Task InitWeb()
    {
        try
        {
            Microsoft.Web.WebView2.Core.CoreWebView2Environment.SetLoaderDllFolderPath(Program.BinDir);
            var env = await Microsoft.Web.WebView2.Core.CoreWebView2Environment.CreateAsync(null, Path.Combine(Program.DataDir, "webview"));
            await web.EnsureCoreWebView2Async(env);
            var core = web.CoreWebView2;
            core.SetVirtualHostNameToFolderMapping("xb3.guide", Program.WwwDir, Microsoft.Web.WebView2.Core.CoreWebView2HostResourceAccessKind.Allow);
            core.Settings.IsStatusBarEnabled = false;
            core.Settings.AreDevToolsEnabled = false;
            core.Settings.IsPasswordAutosaveEnabled = false;
            core.Settings.IsGeneralAutofillEnabled = false;
            core.NewWindowRequested += (s, e) => { e.Handled = true; OpenExternal(e.Uri); };
            core.NavigationStarting += (s, e) =>
            {
                Uri u;
                if (Uri.TryCreate(e.Uri, UriKind.Absolute, out u) && u.Host != "xb3.guide" && (u.Scheme == "http" || u.Scheme == "https"))
                { e.Cancel = true; OpenExternal(e.Uri); }
            };
            core.DocumentTitleChanged += (s, e) => { string t = core.DocumentTitle; Text = string.IsNullOrEmpty(t) || t.StartsWith("http") ? "异度之刃3 攻略手册" : t; };
            core.Navigate("https://xb3.guide/index.html");
        }
        catch (Microsoft.Web.WebView2.Core.WebView2RuntimeNotFoundException)
        {
            if (MessageBox.Show("需要 Microsoft Edge WebView2 运行库才能运行本程序。\n是否打开下载页面？", "异度之刃3 攻略手册", MessageBoxButtons.YesNo, MessageBoxIcon.Warning) == DialogResult.Yes)
                OpenExternal("https://go.microsoft.com/fwlink/p/?LinkId=2124703");
            Close();
        }
        catch (Exception ex)
        {
            MessageBox.Show("WebView2 初始化失败：\n" + ex.Message, "异度之刃3 攻略手册", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }

    static void OpenExternal(string url)
    {
        try { Process.Start(new ProcessStartInfo(url) { UseShellExecute = true }); } catch { }
    }

    void LoadBounds()
    {
        try
        {
            if (!File.Exists(boundsFile)) return;
            var p = File.ReadAllText(boundsFile).Split(',');
            var r = new Rectangle(int.Parse(p[0]), int.Parse(p[1]), int.Parse(p[2]), int.Parse(p[3]));
            bool visible = false;
            foreach (var sc in Screen.AllScreens) if (sc.WorkingArea.IntersectsWith(r)) visible = true;
            if (visible && r.Width >= 600 && r.Height >= 400) Bounds = r;
            if (p.Length > 4 && p[4] == "1") WindowState = FormWindowState.Maximized;
        }
        catch { }
    }

    void SaveBounds()
    {
        try
        {
            var r = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
            File.WriteAllText(boundsFile, r.X + "," + r.Y + "," + r.Width + "," + r.Height + "," + (WindowState == FormWindowState.Maximized ? "1" : "0"));
        }
        catch { }
    }
}
