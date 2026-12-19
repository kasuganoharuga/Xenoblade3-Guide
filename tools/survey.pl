#!/usr/bin/perl
# survey.pl dir -> counts of table column-sets, component types and data-ctx keys across pages
use utf8; use strict; use warnings; use FindBin; use lib $FindBin::Bin; use RSC; use Util;
binmode STDOUT, ':utf8';
my $dir = shift;
opendir my $dh, $dir or die; my @files = grep { /\.rsc$/ } readdir $dh; closedir $dh;
my (%cols, %comp, %ctx, %ex);
for my $f (@files) {
  my $doc = RSC::load_file("$dir/$f"); my $root = RSC::page_root($doc) or next;
  for my $t (@{ Util::tables($root) }) { my $k = join('|', @{ $t->{p}{columns} }); $cols{$k}++; $ex{$k} //= $f; }
  for my $c (@{ Util::comps($root, qr/^C/) }) { $comp{$c->{t} . ' {' . join(',', sort keys %{ $c->{p} || {} }) . '}'}++; }
  my $v = Util::data_ctx($root); if ($v) { $ctx{$_}++ for keys %$v; }
}
print "TABLES:\n"; print "  $cols{$_}\t$_\t($ex{$_})\n" for sort { $cols{$b} <=> $cols{$a} } keys %cols;
print "COMPS:\n"; print "  $comp{$_}\t$_\n" for sort { $comp{$b} <=> $comp{$a} } keys %comp;
print "CTX:\n"; print "  $ctx{$_}\t$_\n" for sort { $ctx{$b} <=> $ctx{$a} } keys %ctx;
