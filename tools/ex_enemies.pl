#!/usr/bin/perl
# Extract enemies -> out/enemies.json (list page + detail pages if present)
use utf8; use strict; use warnings; use FindBin; use lib $FindBin::Bin; use RSC; use Util; use JSON::PP;
binmode STDOUT, ':utf8';
my $site = shift // '.';
sub fx { my $v = shift; return 0 + sprintf('%.1f', $v); }

my $root = RSC::page_root(RSC::load_file("$site/raw/enemylist.rsc"));
my $t = Util::tables($root)->[0];
my (@out, $withPts);
for my $row (@{ $t->{p}{rows} }) {
  my $h = Util::href($row->[1]) or next;
  my %e = (id => $row->[0] + 0, href => $h, name => Util::clean($row->[1]), lv => [ $row->[2] + 0, $row->[3] + 0 ], family => Util::clean($row->[4]), regions => $row->[5]);
  my $f = "$site/raw/enemy/" . join('__', split m{/}, $h) . ".rsc";
  utf8::encode($f);
  if (-s $f) {
    my $r = RSC::page_root(RSC::load_file($f));
    if ($r) {
      my $ctx = Util::data_ctx($r) || {};
      my %seen;
      for my $g (@{ $ctx->{EnemyGimmickLocation} || [] }, @{ $ctx->{GraveGimmickLocation} || [] }) {
        my $m = $g->{MapLevel}{MapId} or next;
        my $k = "$m:" . int($g->{X}) . ':' . int($g->{Z});
        next if $seen{$k}++;
        push @{ $e{pts} }, { m => $m, x => fx($g->{X}), z => fx($g->{Z}) };
      }
      $withPts++ if $e{pts};
      my $info = Util::comps($r, qr/^C657155$/)->[0];
      if ($info) {
        my $d = $info->{p}{data};
        my $lp = ($d->{lvParams} || [])->[0] || {};
        $e{hp} = $lp->{hp}; $e{elite} = $lp->{canBeElite} ? JSON::PP::true : JSON::PP::false;
        my (%mat, %acc);
        for my $p (@{ $d->{lvParams} || [] }) {
          for my $m (@{ $p->{materialDrop} || [] }) { $mat{$m->{title}} //= $m->{chance}; }
          for my $m (@{ $p->{dropNormal} || [] }) { $acc{$m->{title}} //= $m->{chance}; }
        }
        $e{mats} = [ map { [$_, $mat{$_}] } sort keys %mat ] if %mat;
        $e{accs} = [ map { [$_, $acc{$_}] } sort keys %acc ] if %acc;
        if (my $pc = $d->{popCondition}) { my $s = Util::clean($pc); $s =~ s/FLD_ConditionFlag#\d+\n?//g; $s =~ s/^\s+|\s+$//g; $e{cond} = $s if length $s; }
        $e{weak} = { phy => $d->{phyDef}, eth => $d->{ethDef} };
      }
    }
  }
  push @out, \%e;
}
Util::save_json("$site/out/enemies.json", \@out);
print "enemies ", scalar(@out), " with positions ", ($withPts // 0), "\n";
