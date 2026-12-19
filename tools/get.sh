#!/bin/bash
# usage: get.sh <site-path-utf8> <outfile.rsc>   -> raw RSC payload (Next.js flight data)
UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36"
enc=$(printf '%s' "$1" | perl -pe 's/([^A-Za-z0-9\-._~\/])/sprintf("%%%02X", ord($1))/ge')
if [ -s "$2" ]; then exit 0; fi
curl -sL --compressed --retry 3 --retry-delay 2 -A "$UA" -H "RSC: 1" "https://xenoblade3.cn/$enc" -o "$2"
echo "$2 $(wc -c < "$2")"
