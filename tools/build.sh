#!/bin/bash
# Build dist/XB3Guide.exe from src/web + launcher/ (Git Bash on Windows, .NET Framework csc)
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CSC=/c/Windows/Microsoft.NET/Framework64/v4.0.30319/csc.exe
FW=/c/Windows/Microsoft.NET/Framework64/v4.0.30319
w() { cygpath -w "$1"; }
cd "$ROOT"
mkdir -p build dist
[ -f tools/pack.exe ] || MSYS2_ARG_CONV_EXCL='*' "$CSC" -nologo "-r:$(w "$FW/System.IO.Compression.dll")" "-out:$(w "$ROOT/tools/pack.exe")" "$(w "$ROOT/tools/pack.cs")"
tools/pack.exe "$(w "$ROOT/src/web")" "$(w "$ROOT/build/www.zip")"
L="$ROOT/launcher"
MSYS2_ARG_CONV_EXCL='*' "$CSC" -nologo -target:winexe -optimize+ -platform:anycpu \
  "-out:$(w "$ROOT/dist/XB3Guide.exe")" \
  "-win32icon:$(w "$L/app.ico")" "-win32manifest:$(w "$L/app.manifest")" \
  -r:System.Windows.Forms.dll -r:System.Drawing.dll \
  "-r:$(w "$FW/System.IO.Compression.dll")" \
  "-r:$(w "$L/lib/Microsoft.Web.WebView2.Core.dll")" "-r:$(w "$L/lib/Microsoft.Web.WebView2.WinForms.dll")" \
  "-resource:$(w "$ROOT/build/www.zip"),www.zip" \
  "-resource:$(w "$L/lib/Microsoft.Web.WebView2.Core.dll"),Microsoft.Web.WebView2.Core.dll" \
  "-resource:$(w "$L/lib/Microsoft.Web.WebView2.WinForms.dll"),Microsoft.Web.WebView2.WinForms.dll" \
  "-resource:$(w "$L/lib/WebView2Loader.dll"),WebView2Loader.dll" \
  "$(w "$L/Program.cs")"
ls -la dist/XB3Guide.exe
