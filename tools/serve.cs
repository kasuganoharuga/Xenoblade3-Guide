// Tiny static file server for previewing src/web during development: serve.exe <root> <port>
using System;
using System.IO;
using System.Net;
using System.Text;
using System.Threading;

class Serve
{
    static string root;
    static string Mime(string ext)
    {
        switch (ext.ToLowerInvariant())
        {
            case ".html": return "text/html; charset=utf-8";
            case ".js": return "application/javascript; charset=utf-8";
            case ".css": return "text/css; charset=utf-8";
            case ".json": return "application/json; charset=utf-8";
            case ".png": return "image/png";
            case ".jpg": case ".jpeg": return "image/jpeg";
            case ".webp": return "image/webp";
            case ".svg": return "image/svg+xml";
            case ".ico": return "image/x-icon";
            default: return "application/octet-stream";
        }
    }
    static void Main(string[] args)
    {
        root = Path.GetFullPath(args.Length > 0 ? args[0] : ".");
        int port = args.Length > 1 ? int.Parse(args[1]) : 8765;
        var l = new HttpListener();
        l.Prefixes.Add("http://localhost:" + port + "/");
        l.Start();
        Console.WriteLine("Serving " + root + " on http://localhost:" + port + "/");
        while (true)
        {
            var ctx = l.GetContext();
            ThreadPool.QueueUserWorkItem(_ => Handle(ctx));
        }
    }
    static void Handle(HttpListenerContext ctx)
    {
        try
        {
            string p = Uri.UnescapeDataString(ctx.Request.Url.AbsolutePath).TrimStart('/');
            if (p == "") p = "index.html";
            string f = Path.GetFullPath(Path.Combine(root, p.Replace('/', Path.DirectorySeparatorChar)));
            if (!f.StartsWith(root, StringComparison.OrdinalIgnoreCase) || !File.Exists(f))
            {
                ctx.Response.StatusCode = 404;
                byte[] b = Encoding.UTF8.GetBytes("404");
                ctx.Response.OutputStream.Write(b, 0, b.Length);
            }
            else
            {
                byte[] b = File.ReadAllBytes(f);
                ctx.Response.ContentType = Mime(Path.GetExtension(f));
                ctx.Response.Headers["Cache-Control"] = "no-cache";
                ctx.Response.ContentLength64 = b.Length;
                ctx.Response.OutputStream.Write(b, 0, b.Length);
            }
            Console.WriteLine(ctx.Response.StatusCode + " " + p);
        }
        catch (Exception e) { Console.WriteLine("ERR " + e.Message); }
        finally { try { ctx.Response.Close(); } catch { } }
    }
}
