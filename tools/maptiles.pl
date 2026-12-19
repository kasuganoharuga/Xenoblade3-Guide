#!/usr/bin/perl
# maptiles.pl js/2tbrwysc6zo9y.js outdir  -> writes outdir/maps.json and outdir/tiles.txt (url \t file)
use strict; use warnings; use JSON::PP;
my ($js, $out) = @ARGV;
open my $fh, '<:raw', $js or die; local $/; my $s = <$fh>; close $fh;
my %maps;
while ($s =~ /id:"(ma\d\da_\d\d)"(.*?)(?=id:"ma\d\da_\d\d"|$)/gs) {
  my ($id, $b) = ($1, $2);
  next if $maps{$id};
  my %m = (id => $id);
  ($m{name}) = $b =~ /^,displayName:"([^"]*)"/;
  ($m{offsetX}, $m{offsetY}) = $b =~ /offsetX:(-?[\d.]+),offsetY:(-?[\d.]+)/;
  my @bd = $b =~ /bounds:\[\[(-?\d+),(-?\d+)\],\[(-?\d+),(-?\d+)\]\]/;
  $m{bounds} = [[@bd[0,1]], [@bd[2,3]]];
  my @layers;
  while ($b =~ /nativeZoom:(-?\d+),maxZoom:(-?\d+),minZoom:(-?\d+),prefix:"([^"]*)"(?:,extend:\{([^}]*)\})?/g) {
    my ($nz, $prefix, $ext) = ($1, $4, $5 // '');
    my %e; while ($ext =~ /"?(\d{4})"?:"(_ex\d*)"/g) { $e{$1} = $2; }
    # numeric keys lose leading zeros in JS source when unquoted (e.g. 1119) - all are 4 digits anyway
    push @layers, { nz => $nz + 0, prefix => $prefix, extend => \%e };
  }
  $m{layers} = \@layers;
  $m{$_} += 0 for qw(offsetX offsetY);
  $maps{$id} = \%m;
}
mkdir $out;
open my $tl, '>:raw', "$out/tiles.txt" or die;
my @meta;
for my $id (sort keys %maps) {
  my $m = $maps{$id};
  my ($layer) = sort { $a->{nz} <=> $b->{nz} } grep { $_->{nz} < 0 } @{ $m->{layers} };
  $layer //= (grep { $_->{nz} == 0 } @{ $m->{layers} })[0];
  my $f = 2 ** (-$layer->{nz});
  my ($x0, $y0) = map { int($_ / $f) } @{ $m->{bounds}[0] };
  my ($x1, $y1) = map { int(($_ + $f - 1) / $f) } @{ $m->{bounds}[1] };
  for my $x ($x0 .. $x1) { for my $y ($y0 .. $y1) {
    my $k = sprintf('%02d%02d', $x, $y);
    my $ext = $layer->{extend}{$k} // '';
    my $name = "${id}${ext}$layer->{prefix}_map_$k.0.png";
    print $tl "https://upload.xenoblade.cn/3/menu_image/$name\t$out/$id/$k.png\n";
    if ($ext) { print $tl "https://upload.xenoblade.cn/3/menu_image/${id}$layer->{prefix}_map_$k.0.png\t$out/$id/$k.base.png\n"; }
  } }
  push @meta, { id => $id, name => $m->{name}, offsetX => $m->{offsetX}, offsetY => $m->{offsetY}, bounds => $m->{bounds}, scale => $f, tx0 => $x0, ty0 => $y0, tx1 => $x1, ty1 => $y1 };
  mkdir "$out/$id";
}
close $tl;
open my $mj, '>:raw', "$out/maps.json" or die; print $mj JSON::PP->new->canonical->pretty->encode(\@meta); close $mj;
print scalar(@meta), " maps\n";
