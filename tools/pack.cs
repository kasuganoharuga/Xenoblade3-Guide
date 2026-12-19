// Zip a folder with UTF-8 entry names and forward slashes: pack.exe <srcDir> <out.zip>
using System;
using System.IO;
using System.IO.Compression;
using System.Text;

class Pack
{
    static readonly string[] Stored = { ".png", ".jpg", ".jpeg", ".webp" };
    static void Main(string[] args)
    {
        string src = Path.GetFullPath(args[0]).TrimEnd('\\', '/');
        string outZip = args[1];
        if (File.Exists(outZip)) File.Delete(outZip);
        int n = 0; long total = 0;
        using (var fs = new FileStream(outZip, FileMode.Create))
        using (var zip = new ZipArchive(fs, ZipArchiveMode.Create, false, Encoding.UTF8))
        {
            foreach (var f in Directory.GetFiles(src, "*", SearchOption.AllDirectories))
            {
                string rel = f.Substring(src.Length + 1).Replace('\\', '/');
                string ext = Path.GetExtension(f).ToLowerInvariant();
                var level = Array.IndexOf(Stored, ext) >= 0 ? CompressionLevel.NoCompression : CompressionLevel.Optimal;
                var e = zip.CreateEntry(rel, level);
                using (var es = e.Open())
                using (var inp = File.OpenRead(f)) { inp.CopyTo(es); total += inp.Length; }
                n++;
            }
        }
        Console.WriteLine("packed " + n + " files, " + (total / 1024 / 1024) + " MB -> " + new FileInfo(outZip).Length / 1024 / 1024 + " MB");
    }
}
