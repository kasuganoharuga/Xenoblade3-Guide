#!/usr/bin/perl
# Extract assorted datasets -> out/*.json
use utf8; use strict; use warnings; use FindBin; use lib $FindBin::Bin; use RSC; use Util; use JSON::PP;
binmode STDOUT, ':utf8';
my $site = shift // '.';
sub root { my $f = shift; return RSC::page_root(RSC::load_file($f)); }
sub files { my $d = shift; opendir my $dh, $d or die "$d"; my @f = sort grep { /\.rsc$/ } readdir $dh; closedir $dh; return map { "$d/$_" } @f; }
sub pname { my $f = shift; utf8::decode($f) unless utf8::is_utf8($f); $f =~ s/.*\///; $f =~ s/\.rsc$//; $f =~ s/.*__//; return $f; }
sub fx { my $v = shift; return 0 + sprintf('%.1f', $v); }

# ---------- arts list ----------
{
  my $r = root("$site/arts.rsc"); my @out;
  for my $t (@{ Util::tables($r) }) {
    my @c = @{ $t->{p}{columns} }; my %ci; @ci{@c} = 0..$#c;
    for my $row (@{ $t->{p}{rows} }) {
      my $ic = Util::icon($row, qr/ArtsIcon/) || {};
      push @out, { name => Util::clean($row->[$ci{'名称'}]), cls => Util::clean($row->[$ci{'职阶'}]), cat => Util::clean($row->[$ci{'分类'}]),
        unique => Util::clean($row->[$ci{'独有战技'}]), type => Util::clean($row->[$ci{'类型'}]), ratio => Util::clean($row->[$ci{'力量倍率'}]),
        recharge => Util::clean($row->[$ci{'计量表回复'}]), effect => Util::clean($row->[$ci{'效果'}]),
        icon => { type => $ic->{type}, iconId => $ic->{iconId}, melee => $ic->{meleeId}, area => $ic->{areaId} } };
    }
  }
  Util::save_json("$site/out/arts.json", \@out); print "arts ", scalar(@out), "\n";
}
# ---------- skills list ----------
{
  my $r = root("$site/skills.rsc"); my @out;
  for my $t (@{ Util::tables($r) }) {
    my @c = @{ $t->{p}{columns} }; my %ci; @ci{@c} = 0..$#c;
    for my $row (@{ $t->{p}{rows} }) {
      my $ic = Util::icon($row, qr/^C626416/) || {};
      push @out, { name => Util::clean($row->[$ci{'名称'}]), cls => Util::clean($row->[$ci{'职阶'}]), mastery => Util::clean($row->[$ci{'精通等级'}]),
        effect => Util::clean($row->[$ci{'最终强化效果'}]), iconId => $ic->{iconId} };
    }
  }
  Util::save_json("$site/out/skills.json", \@out); print "skills ", scalar(@out), "\n";
}
# ---------- soul hacker lists (generic tables) ----------
for my $p (['soularts', 'raw/soularts.rsc'], ['soulskills', 'raw/soulskills.rsc']) {
  my $r = root("$site/$p->[1]"); my @out;
  for my $t (@{ Util::doc_tables($r) }) {
    my @rows;
    for my $row (@{ $t->{rows} }) {
      my $ai = Util::icon($row, qr/ArtsIcon/); my $si = Util::icon($row, qr/^C626416/);
      push @rows, { cells => [ map { Util::clean($_) } @$row ], icon => ($ai ? { type => $ai->{type}, iconId => $ai->{iconId}, melee => $ai->{meleeId}, area => $ai->{areaId} } : undef), skillIcon => ($si ? $si->{iconId} : undef) };
    }
    push @out, { heads => [ grep { length } @{ $t->{heads} } ], cols => $t->{cols}, rows => \@rows };
  }
  Util::save_json("$site/out/$p->[0].json", \@out); print "$p->[0] tables ", scalar(@out), "\n";
}
# ---------- unique monsters ----------
{
  my $r = root("$site/raw/unique.rsc"); my (%mk, @out);
  for my $c (@{ Util::comps($r, qr/^C254020$/) }) {
    for my $m (@{ $c->{p}{markers} || [] }) { push @{ $mk{$m->{title}} }, { m => $m->{mapId}, x => fx($m->{X}), z => fx($m->{Z}) }; }
  }
  for my $t (@{ Util::tables($r) }) {
    for my $row (@{ $t->{p}{rows} }) {
      my $h = Util::href($row->[1]);
      push @out, { region => Util::clean($row->[0]), name => Util::clean($row->[1]), href => $h, lv => Util::clean($row->[2]), group => Util::clean($row->[3]), pts => $mk{$h // ''} || [] };
    }
  }
  Util::save_json("$site/out/unique.json", \@out); print "unique ", scalar(@out), " withpos ", scalar(grep { @{ $_->{pts} } } @out), "\n";
}
# ---------- locations ----------
{
  my $r = root("$site/raw/loc.rsc"); my @out;
  for my $c (@{ Util::comps($r, qr/^C250371$/) }) {
    for my $l (@{ $c->{p}{locationGimks} || [] }) {
      my @pts;
      for my $g (@{ $l->{GMK_Location} || [] }) {
        if (@{ $g->{mapMarkers} || [] }) { push @pts, map { { m => $_->{MapLevel}{MapId} // $_->{mapId}, x => fx($_->{X}), z => fx($_->{Z}) } } @{ $g->{mapMarkers} }; }
        elsif (my $a = ($g->{areas} || [])->[0]) { push @pts, { m => $a->{MapLevel}{MapId}, x => fx($a->{X}), z => fx($a->{Z}), area => 1 }; }
      }
      push @out, { name => $l->{LocationName}, cat => $l->{category}, region => ($l->{SYS_MapList} || [])->[0]{name}, pts => \@pts };
    }
  }
  Util::save_json("$site/out/locations.json", \@out); print "locations ", scalar(@out), "\n";
}
# ---------- map collection markers ----------
{
  my @out;
  for my $f (files("$site/raw/mapcol")) {
    my $region = pname($f);
    my $r = root($f);
    for my $c (@{ Util::comps($r, qr/^C/) }) {
      next unless $c->{p} && ref $c->{p}{data} eq 'ARRAY';
      for my $d (@{ $c->{p}{data} }) {
        for my $m (@{ $d->{markers} || [] }) {
          my $tip = $m->{markerOptions}{tooltip};
          my @lines;
          for my $n (@{ Util::flat($tip) }) {
            next unless ref $n eq 'HASH' && ($n->{t} // '') eq 'div';
            my $s = Util::clean($n->{c}); next if $s =~ /^条件ID/;
            push @lines, $s;
          }
          push @out, { region => $region, m => $m->{mapId}, type => $m->{type}, x => fx($m->{X}), z => fx($m->{Z}), tip => \@lines };
        }
      }
    }
  }
  Util::save_json("$site/out/mapcol.json", \@out); print "mapcol markers ", scalar(@out), "\n";
}
# ---------- hero quests ----------
{
  my %cond;
  for my $f (files("$site/raw/heroq")) {
    my $name = pname($f); my $r = root($f) or next;
    my $txt = RSC::text($r); $txt =~ s/\n+/\n/g;
    my ($c) = $txt =~ /任务条件\n(.*?)\n任务流程/s; $c //= '';
    $c =~ s/\n/ /g; $c =~ s/\s+/ /g; $c =~ s/^\s+|\s+$//g;
    my $info = Util::comps($r, qr/^C708615$/)->[0];
    my ($chap) = $c =~ /(第[一二三四五六七]章)/;
    $cond{$name} = { cond => $c, chapter => $chap, lv => ($info ? $info->{p}{lv} : undef), summary => ($info ? $info->{p}{summary} : undef), thumb => ($info ? $info->{p}{thumbnail} : undef) };
  }
  my $r = root("$site/heroq.rsc"); my @out;
  for my $t (@{ Util::doc_tables($r) }) {
    for my $row (@{ $t->{rows} }) {
      my $ic = Util::icon($row->[0], qr/^C835886/) || {};
      my $join = Util::clean($row->[3]); my $wake = Util::clean($row->[4]);
      push @out, { hero => Util::clean($row->[1]), cls => Util::clean($row->[2]), heroIcon => $ic->{iconId}, join => $join, wake => $wake,
        joinInfo => $cond{$join}, wakeInfo => $cond{$wake} };
    }
  }
  Util::save_json("$site/out/heroq.json", \@out); print "heroq ", scalar(@out), "\n";
}
# ---------- characters ----------
{
  my @out;
  for my $f (files("$site/raw/chara")) {
    my $name = pname($f);
    my $doc = RSC::load_file($f);
    my $art = RSC::article($doc) || {};
    my $md = $art->{revision}{content} // '';
    if ($md =~ /^\$(\w+)$/) { $md = $doc->{texts}{$1} // ''; }
    my $clean = sub { my $s = shift; $s =~ s/\r//g; $s =~ s/<br\s*\/?>/\n/gi; $s =~ s/<x-spoiler>.*?<\/x-spoiler>//gs; $s =~ s/!\[[^\]]*\]\([^)]*\)//g; $s =~ s/\[([^\]]*)\]\([^)]*\)/$1/g; $s =~ s/<[^>]+>//g; $s =~ s/\*\*//g; $s =~ s/&nbsp;/ /g; $s =~ s/[ \t]+\n/\n/g; return $s; };
    my $txt = $clean->($md);
    my %c = (name => $name);
    for my $k (['年龄', 'age'], ['职阶', 'cls'], ['战斗类别', 'role'], ['武器', 'weapon'], ['英雄势力', 'faction'], ['势力', 'faction'], ['所属', 'belong'], ['CV', 'cv'], ['角色设计', 'design']) {
      next if $c{$k->[1]};
      my $lab = $k->[0];
      if ($txt =~ /^[ \t\-*]*\Q$lab\E[ \t]*[：:][ \t]*([^\n]*)/mi) { my $v = $1; $v =~ s/^\s+|\s+$//g; $c{$k->[1]} = $v if length $v && $v ne '？' && $v !~ /[：:]/; }
    }
    my %sec;
    for my $part (split /^#{2,4}\s*/m, $txt) { my ($h, $body) = $part =~ /^([^\n]*)\n(.*)$/s or next; $body =~ s/^\s+|\s+$//g; $sec{$h} = $body; }
    my ($bk) = grep { /人物经历|人物简介|人物介绍|经历/ && $sec{$_} !~ /^年龄/ } sort keys %sec;
    print STDERR "DBG $name: ", join(',', map { "[$_]" } sort keys %sec), " bk=", ($bk // '-'), "\n" if $ENV{DBG};
    $c{bio} = $sec{$bk} if $bk;
    $c{bio} =~ s/\n{2,}/\n/g if $c{bio};
    $c{bio} = $1 if !$c{bio} && $txt =~ /人物经历\n(.*?)(?:\n#|\z)/s;
    push @out, \%c;
  }
  Util::save_json("$site/out/chara.json", \@out); print "chara ", scalar(@out), "\n";
}
# ---------- gems ----------
{
  my $r = root("$site/gem.rsc"); my @out;
  for my $t (@{ Util::doc_tables($r) }) {
    next unless ($t->{cols}[1] // '') eq '宝珠石';
    my @lv;
    for my $row (@{ $t->{rows} }) {
      my $stone = Util::item_links($row->[1])->[0];
      push @lv, { lv => scalar(@lv) + 1, stone => $stone ? $stone->[0] : Util::clean($row->[1]), mats => [ map { [$_->[0], $_->[1]] } @{ Util::item_links($row->[2]) } ], cyl => Util::clean($row->[3]), coin => Util::clean($row->[4]) };
    }
    my @h = grep { length } @{ $t->{heads} };
    push @out, { name => $h[-1], group => (@h > 1 ? $h[-2] : ''), levels => \@lv };
  }
  Util::save_json("$site/out/gems.json", \@out); print "gems ", scalar(@out), "\n";
}
# ---------- cooking / masterwork (generic tables) ----------
for my $p (['cooking', 'cook.rsc'], ['masterwork', 'mw.rsc']) {
  my $r = root("$site/$p->[1]"); my @out;
  for my $t (@{ Util::doc_tables($r) }) {
    push @out, { heads => [ grep { length } @{ $t->{heads} } ], cols => $t->{cols}, rows => [ map { [ map { Util::clean($_) } @$_ ] } @{ $t->{rows} } ] };
  }
  Util::save_json("$site/out/$p->[0].json", \@out); print "$p->[0] tables ", scalar(@out), "\n";
}
# ---------- FR collectopaedia ----------
{
  my $r = root("$site/raw/fritemlist.rsc"); my @out; my @heads = ('', '', '', '');
  my $walk; $walk = sub {
    my ($n) = @_;
    if (ref $n eq 'ARRAY') { $walk->($_) for @$n; return; }
    return unless ref $n eq 'HASH';
    if (!exists $n->{t}) { $walk->($n->{$_}) for sort keys %$n; return; }
    my $t = $n->{t};
    if ($t =~ /^h([1-4])$/ || $t =~ /\.H([1-4])$/) { my $lv = $1; $heads[$lv - 1] = Util::clean($n->{c}); $heads[$_] = '' for $lv .. 3; return; }
    if ($t =~ /^C/ && $n->{p} && $t !~ /ItemIcon/ && !defined $n->{p}{href}) { $walk->($n->{p}{rows}) if $n->{p}{rows}; }
    if ($n->{p} && defined $n->{p}{href} && !ref $n->{p}{href}) {
      my $h = Util::href($n);
      push @out, { heads => [ grep { length } @heads ], href => $h, name => Util::clean($n->{c}) } if $h =~ /收藏道具/;
      return;
    }
    if ($t =~ /ItemIcon/) { push @out, { icon => { type => $n->{p}{type}, id => $n->{p}{id}, rarity => $n->{p}{rarity} } }; return; }
    $walk->($n->{c}) if $n->{c};
  };
  $walk->($r);
  # attach preceding icon to following link
  my @items; my $ic;
  for my $e (@out) { if ($e->{icon}) { $ic = $e->{icon}; next; } $e->{icon} = $ic; $ic = undef; push @items, $e; }
  Util::save_json("$site/out/frcollect.json", \@items); print "frcollect ", scalar(@items), "\n";
}
