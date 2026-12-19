#!/usr/bin/perl
# ex_soul.pl <site-dir> <out.js>
# Soul Hacker arts/skills: which unique monster grants each one, where it lives, the upgrade condition,
# and the effect before/after upgrading.
# Inputs: <site>/raw/soul/list.rsc (page 灵魂骇入列表) and <site>/raw/soul/detail/<path with / -> __>.rsc
use strict; use warnings; use utf8; use FindBin; use lib $FindBin::Bin; use RSC; use Util; use JSON::PP;
binmode STDOUT, ':utf8';
my ($site, $outjs) = @ARGV; die "usage: ex_soul.pl <site> <out.js>\n" unless $outjs;
my $fx = sub { my $v = shift; defined $v ? 0 + sprintf('%.1f', $v) : undef };
my $T = sub { my $s = RSC::text($_[0]); $s = '' unless defined $s; $s =~ s/\r//g; $s =~ s/^\s+|\s+$//g; $s };

sub file_of { my $p = shift; (my $f = $p) =~ s{/}{__}g; my $path = "$site/raw/soul/detail/$f.rsc"; utf8::encode($path); $path }

# label -> value pairs from the page text ("类型\n物理攻击")
sub fields {
  my $txt = shift; my @l = grep { length } map { s/^\s+|\s+$//gr } split /\n/, $txt; my %f;
  for my $i (0 .. $#l - 1) { $f{$l[$i]} //= $l[$i + 1] if $l[$i] =~ /^(类型|目标|范围类型|范围|阵营|仇恨|效果)$/; }
  \%f;
}
# rows of the "效果强化" table: [level, cells...]
sub upgrade_rows {
  my $root = shift; my @rows;
  RSC::find_all($root, sub {
    my $n = shift; return 0 unless ref $n eq 'HASH' && ($n->{t} // '') eq 'tr';
    my @td = grep { ref $_ eq 'HASH' && ($_->{t} // '') eq 'td' } @{ Util::flat($n->{c}) };
    my @c = map { $T->($_) } @td;
    push @rows, \@c if @c && $c[0] =~ /^(未强化|已强化)$/;
    return 0;
  });
  \@rows;
}

my $list = RSC::page_root(RSC::load_file(do { my $p = "$site/raw/soul/list.rsc"; utf8::encode($p); $p }));
my @out;
RSC::find_all($list, sub {
  my $n = shift; return 0 unless ref $n eq 'HASH' && $n->{p} && $n->{p}{listKey} && $n->{p}{items};
  my $kind = $n->{p}{listKey} =~ /arts/ ? 'a' : 's';
  for my $it (@{ $n->{p}{items} }) {
    my ($cName, $cEnemy, $lv, $cLoc, $cUp) = @{ $it->{cells} };
    my ($link) = grep { ref $_ eq 'HASH' && $_->{p} && $_->{p}{href} } @{ $cName->{c} || [] };
    my $path = $link->{p}{href};
    my $ic = Util::icon($cName, qr/ArtsIcon|^C626416/) || {};
    my @loc;
    for my $l (grep { ref $_ eq 'HASH' && $_->{p} && $_->{p}{mapid} } @{ Util::flat(ref $cLoc eq "HASH" ? $cLoc->{c} : []) }) {
      my %m = (m => $l->{p}{mapid}, rg => $T->($l));
      for my $mk (@{ $l->{p}{markers} || [] }) {
        if ($mk->{type} eq 'grave') { $m{g} = [ $fx->($mk->{X}), $fx->($mk->{Z}) ]; }
        else { $m{x} //= $fx->($mk->{X}); $m{z} //= $fx->($mk->{Z}); }
      }
      push @loc, \%m;
    }
    my %r = (t => $kind, id => 0 + $it->{id}, n => $it->{label}, en => $T->($cEnemy), e => (ref $cEnemy eq "HASH" && $cEnemy->{p} ? $cEnemy->{p}{href} : undef), lv => 0 + ($lv || 0),
             up => $T->($cUp), loc => \@loc);
    $r{ic} = $kind eq 'a' ? { type => $ic->{type}, iconId => $ic->{iconId}, melee => $ic->{meleeId}, area => $ic->{areaId} } : $ic->{iconId};
    # detail page
    my $df = file_of($path);
    if (-s $df) {
      my $root = RSC::page_root(RSC::load_file($df));
      my $data = {}; RSC::find_all($root, sub { my $x = shift; if (ref $x eq 'HASH' && ($x->{t} // '') eq 'C224065') { $data = $x->{p}{value} || {}; } 0 });
      my $f = fields($T->($root)); my $up = upgrade_rows($root);
      my ($u0) = grep { $_->[0] eq '未强化' } @$up; my ($u1) = grep { $_->[0] eq '已强化' } @$up;
      if ($kind eq 's') {
        $r{e0} = $u0 ? $u0->[1] : undef; $r{e1} = $u1 ? $u1->[1] : ($data->{finalEffectText} // undef);
      } else {
        @r{qw(kind tgt fac fx)} = ($f->{'类型'}, $f->{'目标'}, $data->{factionText} // $f->{'阵营'}, $data->{Caption} // $f->{'效果'});
        $r{rng} = join(' · ', grep { defined && length && $_ ne '---' } $f->{'范围类型'}, $f->{'范围'});
        $r{a0} = $u0 ? [ @$u0[1 .. 3] ] : undef; $r{a1} = $u1 ? [ @$u1[1 .. 3] ] : undef;
      }
    } else { warn "missing detail: $path\n"; }
    push @out, \%r;
  }
  return 0;
});
@out = sort { $a->{lv} <=> $b->{lv} || $a->{t} cmp $b->{t} || $a->{id} <=> $b->{id} } @out;
my $json = JSON::PP->new->canonical->utf8(0)->encode(\@out);
open my $o, '>:utf8', $outjs or die "$outjs: $!"; print $o "XB3.soulhack=$json;\n"; close $o;
my %c; $c{$_->{t}}++ for @out;
printf "soulhack: %d arts, %d skills, missing effects: %d\n", $c{a} // 0, $c{s} // 0, scalar(grep { $_->{t} eq 's' ? !$_->{e1} : !$_->{a1} } @out);
