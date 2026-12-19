#!/usr/bin/perl
# ex_quests.pl <site-dir> <out.js>
# Side quests (任务/普通任务): region and colony, level, unlock conditions, steps, items to hand in, rewards,
# map points, plus the info (情报) pieces that unlock many of them and an estimated earliest chapter.
# Inputs: <site>/raw/quest/list.rsc, <site>/raw/quest/detail/<path>.rsc, <site>/raw/quest/info/<name>.rsc,
#         <site>/raw/mainq/<path>.rsc, src/web/data/heroq.js (hero quest chapters).
# Writes the info names it still needs to <site>/raw/quest/info_need.txt and thumbnail URLs to <site>/raw/quest/thumbs.txt.
use strict; use warnings; use utf8; use FindBin; use lib $FindBin::Bin; use RSC; use Util; use JSON::PP;
binmode STDOUT, ':utf8'; binmode STDERR, ':utf8';
my ($site, $outjs) = @ARGV; die "usage: ex_quests.pl <site> <out.js>\n" unless $outjs;
my $enc = sub { my $p = shift; utf8::encode($p); $p };
my $load = sub { my $p = $enc->(shift); -s $p ? RSC::page_root(RSC::load_file($p)) : undef };
my $fx = sub { my $v = shift; defined $v ? 0 + sprintf('%.1f', $v) : undef };
my $dec = sub { my $h = shift // ''; $h =~ s/%([0-9A-Fa-f]{2})/chr(hex($1))/ge; utf8::decode($h); $h =~ s/[\\"]+$//; $h };
my $T = sub { my $s = RSC::text($_[0]) // ''; $s =~ s/\x{a0}/ /g; $s =~ s/\s+/ /g; $s =~ s/^\s+|\s+$//g; $s };
my %CN = ('一' => 1, '二' => 2, '三' => 3, '四' => 4, '五' => 5, '六' => 6, '七' => 7);

# ---------- node -> segments: plain strings, {l,t} links, {m,p,t} map points, {n} counts ----------
sub segs {
  my $n = shift;
  return () unless defined $n;
  return () if ref $n && ref $n !~ /^(ARRAY|HASH)$/;      # JSON booleans
  return ($n eq 'false' || $n eq 'true' ? () : ($n)) unless ref $n;
  return map { segs($_) } @$n if ref $n eq 'ARRAY';
  my $t = $n->{t} // ''; my $p = $n->{p} || {};
  return () if $t eq 'C224065' || $t eq 'C477507';
  if ($p->{href}) { return ({ l => $dec->($p->{href}), t => $T->($n) }) }
  if ($p->{mapid}) { return ({ m => $p->{mapid}, t => $T->($n), p => [ map { [ $fx->($_->{X}), $fx->($_->{Z}), $_->{type} ] } @{ $p->{markers} || [] } ] }) }
  my @c = @{ Util::flat($n->{c}) };
  if ($t eq 'span' && @c == 2 && !ref $c[0] && $c[0] =~ /^\d+\/$/) { return ({ n => 0 + $c[1] }) }
  if ($t eq 'tr') { return () if grep { ref $_ eq 'HASH' && ($_->{t} // '') eq 'th' } @c; my @o; for my $td (@c) { push @o, ' · ' if @o; push @o, segs($td) } return (@o, "\n") }
  return (map { segs($_) } @c), '  ' if $t =~ /Chip$/;
  return (map { segs($_) } @c), "\n" if $t =~ /^C698243\.Card(Header)?$/ || $t eq 'li' || $t eq 'p';
  return map { segs($_) } @c;
}
sub tidy {   # merge strings, squeeze spaces, drop empty
  my @o;
  for my $s (@_) {
    if (!ref $s) { if (@o && !ref $o[-1]) { $o[-1] .= $s } else { push @o, $s } }
    else { push @o, $s }
  }
  @o = map { ref $_ ? $_ : do { my $x = $_; $x =~ s/\x{a0}/ /g; $x =~ s/[ \t]+/ /g; $x =~ s/ *\n[ \n]*/\n/g; $x } } @o;
  $o[0] =~ s/^\s+// if @o && !ref $o[0]; $o[-1] =~ s/\s+$// if @o && !ref $o[-1];
  [ grep { ref $_ || length } @o ];
}
sub plain { join '', map { ref $_ ? ($_->{t} // '') : $_ } @{ $_[0] } }

# ---------- list page: order, region, colony ----------
my @order; my %where;
{
  my $r = $load->("$site/raw/quest/list.rsc") or die "no list";
  my ($h2, $h3) = ('', '');
  RSC::find_all($r, sub {
    my $x = shift; return 0 unless ref $x eq 'HASH'; my $t = $x->{t} // '';
    if ($t eq 'C52093.H2') { $h2 = $T->($x); $h3 = ''; return 1 }
    if ($t eq 'C513249.H3') { $h3 = $T->($x); return 1 }
    if ($t eq 'C298955' && $x->{p}{href}) { my $p = $dec->($x->{p}{href}); return 1 if $where{$p}; push @order, $p; $where{$p} = [ $h2, $h3 ]; return 1 }
    0;
  });
}

# ---------- main story: chapter of a step text ----------
my %chapText;
for my $c (keys %CN) { my $r = $load->("$site/raw/mainq/任务__主线剧情__第${c}章.rsc") or next; $chapText{ $CN{$c} } = $T->($r); }
# ---------- hero quests: chapter from heroq.js ----------
my %heroCh;
{
  open my $f, '<:utf8', "$FindBin::Bin/../src/web/data/heroq.js" or die; local $/; my $s = <$f>; close $f;
  $s =~ s/^XB3\.\w+\s*=\s*//; $s =~ s/;\s*$//; my $h = JSON::PP->new->decode($s);
  for my $e (@$h) { for my $k (qw(join wake)) { my $i = $e->{ $k . 'Info' } or next; my ($c) = ($i->{chapter} // '') =~ /第(.)章/; $heroCh{ $e->{$k} } = $CN{$c} if $c && $e->{$k}; } }
}

# ---------- quest pages ----------
my (@Q, %infoNeed, @thumbs);
for my $path (@order) {
  (my $file = $path) =~ s{/}{__}g;
  my $r = $load->("$site/raw/quest/detail/$file.rsc");
  unless ($r) {   # the site's own page is a 404: keep the quest with what the list knows
    warn "no detail page: $path\n"; my $k = $path =~ s{^任务/普通任务/}{}r;
    push @Q, { k => $k, n => $k, rg => $where{$path}[0], grp => $where{$path}[1], nod => 1 }; next;
  }
  my %q = (k => ($path =~ s{^任务/普通任务/}{}r), rg => $where{$path}[0], grp => $where{$path}[1]);
  my ($mode, @cond, @steps) = ('');
  RSC::find_all($r, sub {
    my $x = shift; return 0 unless ref $x eq 'HASH'; my $t = $x->{t} // ''; my $p = $x->{p} || {};
    if ($t eq 'C708615') {
      @q{qw(n lv sum)} = ($p->{title}, $p->{lv}, $p->{summary});
      if ($p->{thumbnail}) { push @thumbs, $p->{thumbnail}; ($q{th} = $p->{thumbnail}) =~ s{.*/}{}; $q{th} =~ s/.png$/.jpg/; }
      for my $res (grep { $_ } $p->{resultA}, $p->{resultB}) {
        my %o = (exp => $res->{exp}, gold => $res->{gold}, sp => $res->{sp}, aff => $res->{respect}, col => $res->{colony}, t => $res->{content});
        $o{rw} = [ map { [ $_->{title}, $_->{num} ] } @{ $res->{rewards} || [] } ] if @{ $res->{rewards} || [] };
        delete $o{$_} for grep { !defined $o{$_} || $o{$_} eq '' || $o{$_} eq '0' } keys %o;
        push @{ $q{res} }, \%o;
      }
      return 1;
    }
    if ($t eq 'C224065') { my $v = $p->{value} || {}; $q{qc} = $v->{QuestCondition} if $v->{QuestCondition}; return 1 }
    if ($t eq 'C52093.H2') { my $h = $T->($x); $mode = $h =~ /任务条件/ ? 'cond' : $h =~ /任务流程/ ? 'steps' : ''; return 1 }
    if ($mode eq 'cond' && $t eq 'li') { my $s = tidy(segs($x)); push @cond, $s if @$s; return 1 }
    if ($mode eq 'steps' && $t =~ /\.H3$/) { push @steps, { h => $T->($x) }; return 1 }
    if ($mode eq 'steps' && $t eq 'C758637') {
      my @tt = grep { ref $_ eq 'HASH' && ($_->{t} // '') eq 'div' && !($_->{p} && $_->{p}{role}) } @{ Util::flat(($p->{taskType}{c} || [])->[1]{c} // []) };
      my %s = (ty => $T->($tt[0]), d => $T->($tt[1]));
      for my $li (grep { ref $_ eq 'HASH' && ($_->{t} // '') eq 'li' } @{ Util::flat($p->{taskLogList}{c}) }) { my $l = tidy(segs($li)); push @{ $s{logs} }, $l if @$l; }
      if ($p->{details}) { my $d = tidy(segs($p->{details})); $s{det} = $d if @$d; }
      push @steps, \%s; return 1;
    }
    0;
  });
  $q{cond} = \@cond if @cond; $q{steps} = \@steps if @steps;
  # items to collect / hand in
  my %need;
  # [key, count, kind]: kind 0 collect, 1 hand in, 2 cooking ingredient. Branches (result A/B) list items
  # for each choice, so a repeated item keeps its largest count instead of adding up.
  my $put = sub { my ($k, $n, $kind) = @_; return unless $k =~ m{^(收藏道具|贵重品)/}; $need{$k} = [ $k, $n, $kind ] if !$need{$k} || $need{$k}[1] < $n; };
  for my $s (grep { $_->{ty} } @steps) {
    my $kind = $s->{ty} eq '交付' ? 1 : $s->{ty} eq '行动' ? 2 : $s->{ty} eq '收集' ? 0 : next;
    for my $l (@{ $s->{logs} || [] }) {
      my ($lk) = grep { ref $_ && $_->{l} } @$l; my ($cn) = grep { ref $_ && defined $_->{n} } @$l;
      $put->($lk->{l}, $cn ? $cn->{n} : 1, $kind) if $lk;
    }
    my @d = @{ $s->{det} || [] };   # hand-in table "[item] · 5" or recipe "[item] x6"
    for my $i (0 .. $#d) {
      next unless ref $d[$i] && $d[$i]{l};
      my $nx = defined $d[ $i + 1 ] && !ref $d[ $i + 1 ] ? $d[ $i + 1 ] : '';
      my ($n) = $nx =~ /^\s*(?:x|×|·)\s*(\d+)/; $put->($d[$i]{l}, 0 + ($n // 1), $kind);
    }
  }
  $q{items} = [ sort { $a->[2] <=> $b->[2] || $a->[0] cmp $b->[0] } values %need ] if %need;
  # unlock condition facts
  for my $c (@cond) {
    my $pl = plain($c);
    if ($pl =~ /^交流情报\s*(.+?)\s*$/) { push @{ $q{info} }, $1; $infoNeed{$1} = 1; }
    if ($pl =~ /必要英雄\s*[：:]?\s*(\S+)/) { push @{ $q{hero} }, $1; }
    $q{miss} = 1 if $pl =~ /^(未进行任务|未完成任务)/;
  }
  delete $q{$_} for grep { !defined $q{$_} } keys %q;
  push @Q, \%q;
}

# ---------- info pages ----------
my %INFO;
for my $name (sort keys %infoNeed) {
  my $r = $load->("$site/raw/quest/info/$name.rsc") or next;
  my $txt = RSC::text($r) // ''; $txt =~ s/\r//g;
  my %o;
  ($o{place}) = $txt =~ /交流地点\s*\n\s*(.+?)\s*\n/;
  ($o{need}) = $txt =~ /必需情报碎片\s*\n\s*(\d+)/; $o{need} += 0 if defined $o{need};
  # pieces: <ol><li>情报碎片 i/n · 获得方式 · 出现条件 <ul><li>…</li></ul></li></ol>, map points in C134939 labelled "碎片 i · NPC"
  my (@pcs, %loc);
  RSC::find_all($r, sub {
    my $x = shift; return 0 unless ref $x eq 'HASH'; my $t = $x->{t} // '';
    if ($t eq 'ol') {
      for my $li (grep { ref $_ eq 'HASH' && ($_->{t} // '') eq 'li' } @{ Util::flat($x->{c}) }) {
        my $lt = $T->($li); my ($i) = $lt =~ /情报碎片\s*(\d+)/; next unless $i;
        my ($how) = $lt =~ /获得方式[：:]\s*(.+?)\s*(?:出现条件|$)/;
        my @cs;
        RSC::find_all($li, sub {
          my $y = shift; return 0 unless ref $y eq 'HASH' && ($y->{t} // '') eq 'ul';
          for my $cl (grep { ref $_ eq 'HASH' && ($_->{t} // '') eq 'li' } @{ Util::flat($y->{c}) }) {
            my $s = tidy(segs($cl)); s/\(\d+\)//g for grep { !ref } @$s;
            push @cs, $s if @$s && plain($s) !~ /^(FLD_|ConditionFlag)/;
          }
          return 1;
        });
        push @pcs, { i => 0 + $i, how => $how, cond => (@cs ? \@cs : undef) };
      }
      return 1;
    }
    if ($t eq 'C134939') {
      for my $l (@{ $x->{p}{locations} || [] }) {
        next unless $l->{mapId}; my ($i) = ($l->{label} // '') =~ /碎片\s*(\d+)/;
        my ($npc) = ($l->{label} // '') =~ /·\s*(.+)$/;
        push @{ $loc{ $i // 0 } }, { npc => $npc, m => $l->{mapId}, x => $fx->($l->{X}), z => $fx->($l->{Z}) };
      }
      return 1;
    }
    0;
  });
  for my $pc (@pcs) {
    my %seen; my @l = grep { !$seen{"$_->{m}|$_->{x}|$_->{z}"}++ } @{ $loc{ $pc->{i} } || [] };
    $pc->{loc} = \@l if @l; ($pc->{npc}) = map { $_->{npc} } grep { $_->{npc} } @l;
    delete $pc->{$_} for grep { !defined $pc->{$_} } keys %$pc;
  }
  $o{pcs} = \@pcs;
  delete $o{$_} for grep { !defined $o{$_} } keys %o;
  $INFO{$name} = \%o;
}
my @missingInfo = grep { !$INFO{$_} } sort keys %infoNeed;
open my $mi, '>:utf8', $enc->("$site/raw/quest/info_need.txt") or die; print $mi "情报/$_\n" for @missingInfo; close $mi;
open my $th, '>:utf8', $enc->("$site/raw/quest/thumbs.txt") or die; print $th "$_\n" for @thumbs; close $th;

# ---------- earliest chapter ----------
my %byName = map { $_->{k} => $_ } @Q;
my %busy;
sub chOfLink {   # chapter a linked quest stands for: [chapter, done?] -> earliest chapter for "start" / "complete"
  my ($l, $complete) = @_;
  if ($l =~ m{^任务/主线剧情/第(.)章}) { my $c = $CN{$1}; return $complete ? $c + 1 : $c; }
  if ($l =~ m{^任务/英雄任务/(.+)$}) { return $heroCh{$1}; }
  if ($l =~ m{^任务/普通任务/(.+)$}) { my $o = $byName{$1}; return $o ? chOf($o) : undef; }
  undef;
}
sub chOf {
  my $q = shift; return $q->{ch} if exists $q->{ch}; return undef if $busy{ $q->{k} }; local $busy{ $q->{k} } = 1;
  my @c;
  for my $c (@{ $q->{cond} || [] }) {
    my $pl = plain($c);
    next if $pl =~ /^(未进行任务|未完成任务|本任务尚未完成)/;
    for my $s (grep { ref $_ && $_->{l} } @$c) { my $v = chOfLink($s->{l}, $pl =~ /完成|子任务/); push @c, $v if $v; }
    push @c, $CN{$1} + ($2 ? 1 : 0) while $pl =~ /第(.)章(后)?/g && !grep { ref $_ && $_->{l} } @$c;
    if ($pl =~ /主线剧情\s*完成步骤「(.+?)」/) { my $step = $1; for my $k (sort keys %chapText) { if (index($chapText{$k}, $step) >= 0) { push @c, $k; last } } }
    if ($pl =~ /^交流情报\s*(.+?)\s*$/ && $INFO{$1}) { my $v = infoCh($INFO{$1}); push @c, $v if $v; }
  }
  my ($m) = sort { $b <=> $a } @c;
  $q->{ch} = $m; return $m;
}
# an info piece appears once all its conditions hold; the info is usable once `need` pieces can be found
sub condCh {
  my $s = shift; my $pl = plain($s);
  return undef if $pl =~ /未接受|未进行|未完成/;
  my @v;
  for my $l (grep { ref $_ && $_->{l} } @$s) { my $v = chOfLink($l->{l}, $pl =~ /已完成/); push @v, $v if $v; }
  push @v, $CN{$1} if !@v && $pl =~ /^第(.)章/;
  my ($m) = sort { $b <=> $a } @v; $m;
}
sub infoCh {
  my $i = shift; return $i->{ch} if exists $i->{ch};
  my @pc = sort { $a <=> $b } map { my @v = grep { $_ } map { condCh($_) } @{ $_->{cond} || [] }; my ($m) = sort { $b <=> $a } @v; $m // 0 } @{ $i->{pcs} || [] };
  my $need = $i->{need} || scalar(@pc) || 1; my $v = @pc >= $need ? $pc[ $need - 1 ] : undef;
  $i->{ch} = $v || undef; return $i->{ch};
}
chOf($_) for @Q;
for (values %INFO) { infoCh($_); delete $_->{ch} unless $_->{ch}; }
for (@Q) { delete $_->{ch} unless defined $_->{ch}; delete $_->{qc}; }

open my $o, '>:utf8', $outjs or die;
my $J = JSON::PP->new->canonical;
print $o 'XB3.quests=', $J->encode(\@Q), ";\nXB3.questInfo=", $J->encode(\%INFO), ";\n"; close $o;
my %st; $st{items}++ for grep { $_->{items} } @Q; $st{ch}++ for grep { $_->{ch} } @Q; $st{info}++ for grep { $_->{info} } @Q;
printf "quests %d, with items %d, with chapter %d, info-unlocked %d, info pages %d (missing %d), thumbs %d\n",
  scalar(@Q), $st{items} // 0, $st{ch} // 0, $st{info} // 0, scalar(keys %INFO), scalar(@missingInfo), scalar(@thumbs);
