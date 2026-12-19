#!/usr/bin/perl
# ex_buffs.pl <site-dir> <out.js>
# Buffs / debuffs (战斗系统/BUFF＆DEBUFF系统), fields (领域 + 领域/<name>), reactions (战斗系统/反应动作与连击系统).
# Inputs live in <site>/raw/buff/. Also prints the buff icon URLs to <site>/raw/buff/icons.txt for download.
use strict; use warnings; use utf8; use FindBin; use lib $FindBin::Bin; use RSC; use Util; use JSON::PP;
binmode STDOUT, ':utf8';
my ($site, $outjs) = @ARGV; die "usage: ex_buffs.pl <site> <out.js>\n" unless $outjs;
my $enc = sub { my $p = shift; utf8::encode($p); $p };
my $root = sub { RSC::page_root(RSC::load_file($enc->("$site/raw/buff/$_[0].rsc"))) };
my $T = sub { my $s = RSC::text($_[0]); $s = '' unless defined $s; $s =~ s/\r//g; $s =~ s/^\s+|\s+$//g; $s =~ s/\x{a0}/ /g; $s =~ s/^\s+|\s+$//g; $s };
my $cells = sub { my $r = shift; ref $r eq 'HASH' ? ($r->{cells} || []) : $r };
my $dur = sub { my $s = shift // ''; my ($a, $b) = $s =~ /^([\d.]+)\s*s?\s*（([\d.]+)\s*s?）/; defined $a ? (0 + $a, 0 + $b) : (undef, undef) };
my $frames = sub { my $s = shift // ''; $s =~ /^(\d+)帧$/ ? 0 + sprintf('%.2f', $1 / 30) : ($s =~ /^([\d.]+)s$/ ? 0 + $1 : undef) };

# ---------- buffs / debuffs ----------
my %out; my @icons;
my @lists = @{ Util::doc_tables($root->('main')) };
for my $t (@lists) {
  my ($hd) = grep { length } reverse @{ $t->{heads} };
  my $kind = $hd =~ /^buff/ ? 'buff' : $hd =~ /物理/ ? 'pdebuff' : 'edebuff';
  my %ci; @ci{ @{ $t->{cols} } } = 0 .. $#{ $t->{cols} };
  for my $row (@{ $t->{rows} }) {
    my $c = $cells->($row);
    my $img = Util::comps($c->[0], qr/^C708011/); my $src = $img->[0] ? $img->[0]{p}{src} : undef;
    my $n = $T->($c->[ $ci{'效果名称'} ]);
    my @v = grep { length } map { $T->($c->[ $ci{$_} ]) } ('效果值1', '效果值2', '效果值3');
    my ($d, $cap) = $dur->($T->($c->[ $ci{'时间（上限）'} ]));
    my %e = (n => $n, v => \@v, dur => $d, cap => $cap, tick => $frames->($T->($c->[ $ci{'效果触发间隔'} ])),
             rand => $T->($c->[ $ci{'是否在随机列表中'} ]) eq '是' ? 1 : 0, pri => $T->($c->[ $ci{'目标优先级（排在前的优先）'} ]),
             raw => $T->($c->[ $ci{'具体效果'} ]));
    $e{rate} = $T->($c->[ $ci{'基础成功率'} ]) if exists $ci{'基础成功率'};
    if ($src) { (my $f = $src) =~ s{.*/}{}; $f =~ s/%([0-9A-Fa-f]{2})/chr(hex($1))/ge; utf8::decode($f); $e{img} = $f; push @icons, $src; }
    delete $e{$_} for grep { !defined $e{$_} || (!ref $e{$_} && $e{$_} eq '') } keys %e;
    push @{ $out{$kind} }, \%e;
  }
}

# ---------- fields ----------
my ($ft) = grep { grep { $_ eq '来源战技' } @{ $_->{cols} } } @{ Util::doc_tables($root->('领域')) };
for my $row (@{ $ft->{rows} }) {
  my $c = $cells->($row);
  my $path = Util::href($c->[0]) // ''; (my $file = $path) =~ s{/}{__}g;
  my $ic = Util::icon($c->[0], qr/^C835886/) || {};
  my @arts = map { s{^(?:崭新的未来/)?(?:战技|灵魂骇客战技)/}{}r } grep { m{^(?:崭新的未来/)?(?:战技|灵魂骇客战技)/} } map { $_->[0] } @{ Util::hrefs($c->[1]) || [] };
  my ($d, $cap) = $dur->($T->($c->[4]));
  my %f = (n => $T->($c->[0]), page => $path, arts => \@arts, v => $T->($c->[2]), tick => $frames->($T->($c->[3])), dur => $d, cap => $cap, burst => $T->($c->[5]), iconId => $ic->{iconId});
  if ($file && -s $enc->("$site/raw/buff/field/$file.rsc")) {
    my @l = grep { length } map { s/^\s+|\s+$//gr } split /\n/, $T->($root->("field/$file"));
    for my $i (0 .. $#l - 1) {
      my ($k, $v) = ($l[$i], $l[$i + 1]);
      if ($k =~ /^(伤害倍率|回复倍率|效果值)$/) { $f{vk} //= $k; }
      elsif ($k eq '副效果值') { $f{sub} //= $v; }
      elsif ($k eq '目标优先级' && $v ne '效果注释') { $f{pri} //= $v; }
      elsif ($k eq '效果注释') { ($f{note} = $v) =~ s/来源战技.*$//; }
    }
  } else { warn "missing field page: $path\n"; }
  delete $f{$_} for grep { !defined $f{$_} || (!ref $f{$_} && $f{$_} eq '') } keys %f;
  push @{ $out{fields} }, \%f;
}

# ---------- reactions ----------
for my $t (@{ Util::doc_tables($root->('战斗系统__反应动作与连击系统')) }) {
  if (grep { $_ eq '反应动作名称' } @{ $t->{cols} }) {
    for my $row (@{ $t->{rows} }) { my @c = map { $T->($_) } @{ $cells->($row) };
      push @{ $out{reactions} }, { n => $c[0], fx => $c[1], pre => $c[2] || undef, dur => $frames->($c[3]), cap => $c[4] || undef }; }
  } elsif (grep { $_ eq '反应动作' } @{ $t->{cols} }) {
    for my $row (@{ $t->{rows} }) { my @c = map { $T->($_) } @{ $cells->($row) };
      push @{ $out{reactArts} }, { art => $c[0], r => $c[1], cls => $c[2], inh => $c[4] eq '是' ? 1 : 0 }; }
  }
}
for my $r (@{ $out{reactions} || [] }) { delete $r->{$_} for grep { !defined $r->{$_} } keys %$r; }

open my $o, '>:utf8', $outjs or die; print $o 'XB3.buffs=', JSON::PP->new->canonical->encode(\%out), ";\n"; close $o;
open my $io, '>', $enc->("$site/raw/buff/icons.txt") or die; print $io "$_\n" for @icons; close $io;
printf "buffs %d, physical debuffs %d, ether debuffs %d, fields %d, reactions %d, reaction arts %d, icons %d\n",
  (map { scalar @{ $out{$_} || [] } } qw(buff pdebuff edebuff fields reactions reactArts)), scalar @icons;
