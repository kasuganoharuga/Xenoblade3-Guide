#!/usr/bin/perl
# links.pl file.rsc [prefix-regex] -> unique decoded hrefs inside article body
use strict; use warnings; use FindBin; use lib $FindBin::Bin; use RSC;
binmode STDOUT, ':utf8';
my $doc = RSC::load_file($ARGV[0]);
my $re = $ARGV[1] // '.';
utf8::decode($re);
my $root = RSC::page_root($doc);
my %seen;
for my $n (@{ RSC::find_all($root, sub { my $n = shift; ref $n eq 'HASH' && $n->{p} && defined $n->{p}{href} && !ref $n->{p}{href} }) }) {
  my $h = $n->{p}{href};
  $h =~ s/%([0-9A-Fa-f]{2})/chr(hex($1))/ge; utf8::decode($h) unless utf8::is_utf8($h);
  $h =~ s/^\///; $h =~ s/#.*//;
  next unless length $h && $h =~ /$re/;
  print "$h\n" unless $seen{$h}++;
}
