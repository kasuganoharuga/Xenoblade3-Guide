#!/usr/bin/perl
# dump.pl file.rsc  -> pretty JSON of page root tree (debug)
use strict; use warnings; use FindBin; use lib $FindBin::Bin; use RSC; use JSON::PP;
binmode STDOUT, ':utf8';
my $doc = RSC::load_file($ARGV[0]);
my $root = RSC::page_root($doc);
my $mode = $ARGV[1] // 'json';
if ($mode eq 'text') { print RSC::text($root), "\n"; }
else { print JSON::PP->new->utf8(0)->canonical->pretty->encode($root); }
