#!/usr/bin/perl
# peek.pl file.rsc [maxlen] -> summary: page data context keys, client components with prop keys, tables (first rows), text
use strict; use warnings; use FindBin; use lib $FindBin::Bin; use RSC; use JSON::PP;
binmode STDOUT, ':utf8';
my $max = $ARGV[1] // 400;
my $doc = RSC::load_file($ARGV[0]);
my $root = RSC::page_root($doc);
my $pp = JSON::PP->new->canonical;
my %seen;
RSC::find_all($root, sub {
  my $n = shift; return 0 unless ref $n eq 'HASH' && exists $n->{t};
  my $t = $n->{t};
  return 0 unless $t =~ /^C/;
  return 0 if $t =~ /^C(298955|52093\.H2)$/;
  my $p = $n->{p} || {};
  if ($t eq 'C224065') { print "== DATA: "; for my $k (sort keys %{$p->{value}||{}}) { print "\n   $k => ", substr($pp->encode($p->{value}{$k}), 0, $max); } print "\n"; return 0; }
  if ($p->{columns}) { print "== TABLE $t cols=[@{$p->{columns}}] rows=", scalar(@{$p->{rows}||[]}), "\n"; for my $r (@{$p->{rows}||[]}[0..1]) { next unless $r; print "   ", substr(join(' | ', map { RSC::text($_) || (ref $_ ? $pp->encode($_) : '') } @$r), 0, $max), "\n"; } return 0; }
  return 0 if $seen{$t}++ > 1;
  my %q = %$p; delete $q{bdatMapData};
  print "== COMP $t: ", substr($pp->encode(\%q), 0, $max), "\n";
  return 0;
});
print "== TEXT\n", substr(join("\n", grep { /\S/ } split /\n/, RSC::text($root)), 0, $max * 3), "\n";
