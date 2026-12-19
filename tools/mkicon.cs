// Draws the app icon (original design: a faceted cross-shaped core crystal, in the spirit of a Blade's core) -> app.ico (multi-size, PNG entries) + app.png
// mkicon.exe <outDir>
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;

class MkIcon
{
    static Bitmap Draw(int S)
    {
        var bmp = new Bitmap(S, S, PixelFormat.Format32bppArgb);
        using (var g = Graphics.FromImage(bmp))
        {
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            g.Clear(Color.Transparent);
            float k = S / 256f;
            Func<float, float, PointF> P = (x, y) => new PointF(x * k, y * k);
            // rounded square background (deep teal night)
            var bg = RoundRect(8 * k, 8 * k, 240 * k, 240 * k, 54 * k);
            using (var pb = new PathGradientBrush(bg))
            {
                pb.CenterPoint = P(128, 118);
                pb.CenterColor = Color.FromArgb(255, 16, 54, 64);
                pb.SurroundColors = new[] { Color.FromArgb(255, 5, 10, 20) };
                g.FillPath(pb, bg);
            }
            using (var pen = new Pen(Color.FromArgb(110, 110, 240, 210), Math.Max(1f, 3 * k))) g.DrawPath(pen, bg);

            // soft aura behind the crystal
            var aura = new GraphicsPath(); aura.AddEllipse(28 * k, 28 * k, 200 * k, 200 * k);
            using (var ab = new PathGradientBrush(aura))
            {
                ab.CenterColor = Color.FromArgb(150, 70, 255, 200);
                ab.SurroundColors = new[] { Color.FromArgb(0, 70, 255, 200) };
                g.FillPath(ab, aura);
            }
            // thin halo ring
            if (S >= 32)
                using (var hp = new Pen(Color.FromArgb(70, 150, 255, 225), Math.Max(1f, 2.2f * k))) g.DrawEllipse(hp, 40 * k, 40 * k, 176 * k, 176 * k);

            // ---- cross-shaped core crystal (long vertical arms, shorter horizontal arms) ----
            PointF C = P(128, 128);
            PointF T = P(128, 26), TL = P(102, 70), TR = P(154, 70);
            PointF R = P(212, 128), RT = P(170, 104), RB = P(170, 152);
            PointF B = P(128, 230), BR = P(154, 186), BL = P(102, 186);
            PointF L = P(44, 128), LB = P(86, 152), LT = P(86, 104);
            PointF NE = P(141, 115), SE = P(141, 141), SW = P(115, 141), NW = P(115, 115);
            var outline = new[] { T, TR, NE, RT, R, RB, SE, BR, B, BL, SW, LB, L, LT, NW, TL };
            var cross = new GraphicsPath(); cross.AddPolygon(outline);
            // outer glow
            for (int i = 4; i >= 1; i--)
                using (var gp = new Pen(Color.FromArgb(34, 90, 255, 205), i * 6 * k)) { gp.LineJoin = LineJoin.Round; g.DrawPath(gp, cross); }
            // facets: light from the upper left
            Color cLight = Color.FromArgb(255, 196, 255, 234), cHi = Color.FromArgb(255, 110, 244, 200),
                  cMid = Color.FromArgb(255, 34, 196, 160), cDark = Color.FromArgb(255, 12, 120, 116), cDeep = Color.FromArgb(255, 8, 78, 92);
            Action<PointF[], Color, Color> face = (pts, c1, c2) =>
            {
                var fp = new GraphicsPath(); fp.AddPolygon(pts);
                var rb = fp.GetBounds(); if (rb.Width < 1 || rb.Height < 1) { using (var sb = new SolidBrush(c1)) g.FillPath(sb, fp); return; }
                using (var lb = new LinearGradientBrush(pts[1], C, c1, c2)) g.FillPath(lb, fp);
            };
            face(new[] { C, T, TL, NW }, cLight, cHi);     // top arm, left face
            face(new[] { C, T, TR, NE }, cHi, cMid);       // top arm, right face
            face(new[] { C, R, RT, NE }, cHi, cMid);       // right arm, upper face
            face(new[] { C, R, RB, SE }, cDark, cDeep);    // right arm, lower face
            face(new[] { C, B, BR, SE }, cDark, cDeep);    // bottom arm, right face
            face(new[] { C, B, BL, SW }, cMid, cDark);     // bottom arm, left face
            face(new[] { C, L, LB, SW }, cMid, cDark);     // left arm, lower face
            face(new[] { C, L, LT, NW }, cLight, cHi);     // left arm, upper face
            // ridge lines
            if (S >= 40)
                using (var rp = new Pen(Color.FromArgb(150, 235, 255, 248), Math.Max(1f, 1.6f * k)))
                    foreach (var tip in new[] { T, R, B, L }) g.DrawLine(rp, C, tip);
            // crisp outline
            using (var op = new Pen(Color.FromArgb(230, 214, 255, 242), Math.Max(1f, 2.6f * k))) { op.LineJoin = LineJoin.Miter; g.DrawPath(op, cross); }

            // glowing centre gem
            var core = new GraphicsPath(); core.AddPolygon(new[] { P(128, 110), P(146, 128), P(128, 146), P(110, 128) });
            for (int i = 3; i >= 1; i--)
                using (var cg = new Pen(Color.FromArgb(60, 255, 255, 255), i * 5 * k)) { cg.LineJoin = LineJoin.Round; g.DrawPath(cg, core); }
            using (var cb = new PathGradientBrush(core))
            {
                cb.CenterPoint = P(124, 122);
                cb.CenterColor = Color.FromArgb(255, 255, 255, 255);
                cb.SurroundColors = new[] { Color.FromArgb(255, 150, 255, 222) };
                g.FillPath(cb, core);
            }
            // sparkles
            if (S >= 48)
            {
                Star(g, 198 * k, 58 * k, 17 * k, 4 * k, Color.FromArgb(240, 230, 255, 246));
                Star(g, 62 * k, 198 * k, 9 * k, 2.4f * k, Color.FromArgb(200, 180, 255, 230));
            }
        }
        return bmp;
    }
    static void Star(Graphics g, float sx, float sy, float a, float b, Color c)
    {
        var sp = new GraphicsPath();
        sp.AddPolygon(new[] { new PointF(sx, sy - a), new PointF(sx + b, sy - b), new PointF(sx + a, sy), new PointF(sx + b, sy + b), new PointF(sx, sy + a), new PointF(sx - b, sy + b), new PointF(sx - a, sy), new PointF(sx - b, sy - b) });
        using (var sb = new SolidBrush(c)) g.FillPath(sb, sp);
    }
    static GraphicsPath RoundRect(float x, float y, float w, float h, float r)
    {
        var p = new GraphicsPath(); float d = r * 2;
        p.AddArc(x, y, d, d, 180, 90); p.AddArc(x + w - d, y, d, d, 270, 90);
        p.AddArc(x + w - d, y + h - d, d, d, 0, 90); p.AddArc(x, y + h - d, d, d, 90, 90); p.CloseFigure();
        return p;
    }
    static void Main(string[] args)
    {
        string outDir = args.Length > 0 ? args[0] : ".";
        int[] sizes = { 16, 20, 24, 32, 40, 48, 64, 128, 256 };
        var pngs = new List<byte[]>();
        foreach (int s in sizes)
        {
            using (var b = Draw(s))
            using (var ms = new MemoryStream()) { b.Save(ms, ImageFormat.Png); pngs.Add(ms.ToArray()); }
        }
        using (var f = new FileStream(Path.Combine(outDir, "app.ico"), FileMode.Create))
        using (var w = new BinaryWriter(f))
        {
            w.Write((short)0); w.Write((short)1); w.Write((short)sizes.Length);
            int off = 6 + 16 * sizes.Length;
            for (int i = 0; i < sizes.Length; i++)
            {
                w.Write((byte)(sizes[i] >= 256 ? 0 : sizes[i])); w.Write((byte)(sizes[i] >= 256 ? 0 : sizes[i]));
                w.Write((byte)0); w.Write((byte)0); w.Write((short)1); w.Write((short)32);
                w.Write(pngs[i].Length); w.Write(off); off += pngs[i].Length;
            }
            foreach (var p in pngs) w.Write(p);
        }
        File.WriteAllBytes(Path.Combine(outDir, "app.png"), pngs[pngs.Count - 1]);
        Console.WriteLine("icon written to " + outDir);
    }
}
