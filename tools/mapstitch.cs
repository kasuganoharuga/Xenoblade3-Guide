// Stitches downloaded map tiles into one JPEG per map.
// usage: mapstitch.exe <tilesDir> <maps.json> <outDir>
using System;
using System.Collections;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Linq;
using System.Web.Script.Serialization;

class MapStitch
{
    static int Main(string[] args)
    {
        string tilesDir = args[0], mapsJson = args[1], outDir = args[2];
        Directory.CreateDirectory(outDir);
        var ser = new JavaScriptSerializer();
        var maps = (object[])ser.DeserializeObject(File.ReadAllText(mapsJson));
        ImageCodecInfo jpg = ImageCodecInfo.GetImageEncoders().First(e => e.MimeType == "image/jpeg");
        var ep = new EncoderParameters(1);
        ep.Param[0] = new EncoderParameter(System.Drawing.Imaging.Encoder.Quality, 84L);
        var result = new List<Dictionary<string, object>>();
        foreach (Dictionary<string, object> m in maps)
        {
            string id = (string)m["id"];
            int tx0 = Convert.ToInt32(m["tx0"]), ty0 = Convert.ToInt32(m["ty0"]);
            int tx1 = Convert.ToInt32(m["tx1"]), ty1 = Convert.ToInt32(m["ty1"]);
            // find actual used tile range
            int minX = int.MaxValue, minY = int.MaxValue, maxX = int.MinValue, maxY = int.MinValue;
            var tiles = new List<Tuple<int, int, string>>();
            for (int x = tx0; x <= tx1; x++)
                for (int y = ty0; y <= ty1; y++)
                {
                    string k = x.ToString("00") + y.ToString("00");
                    string f = Path.Combine(tilesDir, id, k + ".png");
                    if (!File.Exists(f) || new FileInfo(f).Length < 100) f = Path.Combine(tilesDir, id, k + ".base.png");
                    if (!File.Exists(f) || new FileInfo(f).Length < 100) continue;
                    tiles.Add(Tuple.Create(x, y, f));
                    minX = Math.Min(minX, x); minY = Math.Min(minY, y); maxX = Math.Max(maxX, x); maxY = Math.Max(maxY, y);
                }
            if (tiles.Count == 0) { Console.WriteLine(id + ": no tiles"); continue; }
            int w = (maxX - minX + 1) * 256, h = (maxY - minY + 1) * 256;
            using (var bmp = new Bitmap(w, h, PixelFormat.Format24bppRgb))
            using (var g = Graphics.FromImage(bmp))
            {
                g.Clear(Color.FromArgb(14, 20, 34));
                foreach (var t in tiles)
                {
                    try
                    {
                        using (var img = Image.FromFile(t.Item3))
                            g.DrawImage(img, (t.Item1 - minX) * 256, (t.Item2 - minY) * 256, 256, 256);
                    }
                    catch (Exception ex) { Console.WriteLine("bad tile " + t.Item3 + " " + ex.Message); }
                }
                bmp.Save(Path.Combine(outDir, id + ".jpg"), jpg, ep);
            }
            var r = new Dictionary<string, object>(m);
            r["tx0"] = minX; r["ty0"] = minY; r["w"] = w; r["h"] = h;
            result.Add(r);
            Console.WriteLine(id + ": " + tiles.Count + " tiles -> " + w + "x" + h);
        }
        File.WriteAllText(Path.Combine(outDir, "maps.json"), ser.Serialize(result));
        return 0;
    }
}
