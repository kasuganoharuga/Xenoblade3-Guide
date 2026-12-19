#!/usr/bin/perl
# extract Next.js flight (RSC) payload from an HTML file -> stdout
use strict; use warnings; use JSON::PP;
binmode STDOUT, ':utf8';
local $/; my $html = <>;
my $out = '';
my $bs = chr(92);
while ($html =~ /self\.__next_f\.push\((\[1,"(?:[^"\x5c]|\x5c.)*"\])\)/gs) {
  my $s = $1;
  my $arr = JSON::PP->new->utf8(1)->decode($s);
  $out .= $arr->[1];
}
print $out;
