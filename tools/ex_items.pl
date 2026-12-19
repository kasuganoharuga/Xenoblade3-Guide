#!/usr/bin/perl
# Extract collectibles -> out/items.json ; also out/drop_enemies.txt (enemy page paths referenced)
use utf8; use strict; use warnings; use FindBin; use lib $FindBin::Bin; use RSC; use Util;
binmode STDOUT, ':utf8';
my $site = shift // '.';

# icon info from list pages
my %icon;
for my $lf ("$site/raw/itemlist.rsc") {
  my $root = RSC::page_root(RSC::load_file($lf));
  for my $t (@{ Util::tables($root) }) {
    for my $r (@{ $t->{p}{rows} }) {
      my $ic = Util::icon($r, qr/ItemIcon/) or next;
      my $h = Util::href($r) or next;
      $icon{$h} = { type => $ic->{type}, id => $ic->{id}, rarity => $ic->{rarity} };
    }
  }
}
# rendered tables in list page may be MDX text instead: parse markdown source too
{
  my $doc = RSC::load_file("$site/raw/itemlist.rsc");
  for my $txt (values %{ $doc->{texts} }) {
    while ($txt =~ /<X\.ItemIcon type=\{'(\w+)'\} id=\{(\d+)\} rarity=\{(\d+)\} \/>\s*\|\s*\[[^\]]*\]\(([^)]+)\)/g) {
      $icon{$4} //= { type => $1, id => $2 + 0, rarity => $3 + 0 };
    }
  }
}
print "icons: ", scalar(keys %icon), "\n";

my %srcname = ('工厂' => 'factory', '特殊行动掉落' => 'special', '商店' => 'shop', '物资箱' => 'container', '空投物资' => 'airdrop', '附加掉落' => 'extra', '任务报酬' => 'quest', '收集手册卡片' => 'card');
my (@out, %enemies);
{
  # DLC list: pair each item icon with the next item link in raw payload order
  open my $fh, '<:raw', "$site/raw/fritemlist.rsc" or die; local $/; my $raw = <$fh>; close $fh; utf8::decode($raw);
  my $pending;
  while ($raw =~ /\{"type":"collection","id":(\d+),"rarity":(\d+)|"href":"(崭新的未来\/收藏道具\/[^"]+)"/g) {
    if (defined $1) { $pending = { type => 'collection', id => $1 + 0, rarity => $2 + 0 }; }
    elsif ($pending) { $icon{$3} //= $pending; $pending = undef; }
  }
}
for my $dir ("$site/raw/item", "$site/raw/fritem") {
  opendir my $dh, $dir or die; my @files = sort grep { /\.rsc$/ } readdir $dh; closedir $dh;
  for my $f (@files) {
    my $path = $f; utf8::decode($path); $path =~ s/\.rsc$//; $path =~ s/__/\//g;
    my $doc = RSC::load_file("$dir/$f");
    my $root = RSC::page_root($doc) or next;
    my $ctx = Util::data_ctx($root) || {};
    my $full = $path; $full =~ s/^(崭新的未来\/)?收藏道具\///;
    my ($base, $dia) = $full =~ /^(.*?)(◆*)$/;
    my %it = (key => $path, name => $base, rarity => length($dia) - 1, id => $ctx->{ITM}{id});
    $it{fr} = JSON::PP::true if $path =~ /^崭新的未来/;
    $it{icon} = $icon{$path} if $icon{$path};
    # info card label/value pairs
    my $pairs = RSC::find_all($root, sub { my $n = shift; ref $n eq 'HASH' && ($n->{t} // '') eq 'div' && ref $n->{c} eq 'ARRAY' && @{ $n->{c} } == 2 && ref $n->{c}[0] eq 'HASH' && ($n->{c}[0]{t} // '') eq 'div' && !ref(($n->{c}[0]{c} // [])->[0]) });
    for my $p (@$pairs) {
      my $label = Util::clean($p->{c}[0]); my $val = Util::clean($p->{c}[1]);
      if ($label eq '出售金额') { ($it{price}) = $val =~ /(\d+)/; $it{price} += 0 if defined $it{price}; }
      elsif ($label eq '采集地区') { $it{regions} = [ grep { length } split /\s*[\n、,]\s*|\s{2,}/, $val ]; }
      elsif ($label eq '分类' || $label eq '类型') { $it{category} = $val; }
    }
    # gather points
    for my $g (@{ Util::comps($root, qr/^C790002$/) }) {
      for my $p (@{ $g->{p}{collectionGimks} || [] }) {
        push @{ $it{gather} }, { m => $p->{MapLevel}{MapId}, x => 0 + sprintf('%.1f', $p->{X}), z => 0 + sprintf('%.1f', $p->{Z}), tip => $p->{tooltip} };
      }
    }
    # tables
    for my $t (@{ Util::tables($root) }) {
      my @cols = @{ $t->{p}{columns} };
      if ($cols[1] && $cols[1] eq '敌人') {
        for my $r (@{ $t->{p}{rows} }) {
          my $h = Util::href($r->[1]);
          push @{ $it{drops} }, { game => Util::clean($r->[0]), href => $h, lv => Util::clean($r->[2]), rate => Util::clean($r->[3]) };
          $enemies{$h}++ if $h;
        }
      } elsif (my $s = $srcname{$cols[0]} // $srcname{$cols[1] // ''}) {
        for my $r (@{ $t->{p}{rows} }) {
          push @{ $it{sources} }, { type => $s, cells => [ map { Util::clean($_) } @$r ] };
        }
      } else {
        print "unknown table in $path: @cols\n";
      }
    }
    if ($it{drops}) {
      # group variants of the same enemy name: [name, [ids], lvMin, lvMax, maxRate%, game(0 base/1 FR)]
      my (%g, @order);
      for my $d (@{ $it{drops} }) {
        my $h = $d->{href} // next;
        my ($nm, $id) = $h =~ /^敌人\/(.*?)(?:\((\d+)\))?$/;
        my $game = $d->{game} eq '本篇' ? 0 : 1;
        my $k = "$game|$nm";
        my ($lv) = $d->{lv} =~ /(\d+)/; $lv //= 0;
        my ($rt) = $d->{rate} =~ /([\d.]+)/; $rt //= 0;
        if (!$g{$k}) { $g{$k} = [ $nm, [], $lv, $lv, $rt + 0, $game ]; push @order, $k; }
        my $e = $g{$k};
        push @{ $e->[1] }, defined $id ? $id + 0 : $h;
        $e->[2] = $lv if $lv < $e->[2]; $e->[3] = $lv if $lv > $e->[3]; $e->[4] = $rt + 0 if $rt > $e->[4];
      }
      $it{drops} = [ map { $g{$_} } @order ];
    }
    push @out, \%it;
  }
}
Util::save_json("$site/out/items.json", \@out);
open my $eh, '>:utf8', "$site/lists/drop_enemies.txt" or die; print $eh "$_\n" for sort keys %enemies; close $eh;
my $g = grep { $_->{gather} } @out; my $d = grep { $_->{drops} } @out; my $ni = grep { !$_->{icon} } @out;
print "items: ", scalar(@out), " gather: $g drops: $d noicon: $ni enemies: ", scalar(keys %enemies), "\n";
