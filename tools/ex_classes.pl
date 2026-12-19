#!/usr/bin/perl
# Extract classes -> out/classes.json
use utf8; use strict; use warnings; use FindBin; use lib $FindBin::Bin; use RSC; use Util;
binmode STDOUT, ':utf8';
sub C { my ($r,$ci,$n)=@_; return exists $ci->{$n} ? Util::clean($r->[$ci->{$n}]) : undef; }
my $site = shift // '.';
my @out;
for my $dir ("$site/raw/class", "$site/raw/frclass") {
  opendir my $dh, $dir or die; my @files = sort grep { /\.rsc$/ } readdir $dh; closedir $dh;
  for my $f (@files) {
    my $doc = RSC::load_file("$dir/$f");
    my $root = RSC::page_root($doc);
    my $ctx = Util::data_ctx($root) || {};
    my $cdn = Util::comps($root, qr/^C/);
    my ($cd) = map { $_->{p}{clientData} } grep { $_->{p} && ref $_->{p}{clientData} eq 'HASH' } @$cdn;
    my $name = $f; $name =~ s/\.rsc$//; $name =~ s/.*__//;
    my $isFr = $dir =~ /frclass/ ? JSON::PP::true : JSON::PP::false;
    if (!$cd) { print "NO clientData: $f\n"; next; }
    my %c = (
      name => $cd->{name}, caption => $cd->{caption}, role => $cd->{role}, jobIconId => $cd->{jobIconId},
      faction => $cd->{factionText}, factionIconId => $cd->{factionIconId}, weapon => $cd->{weaponName},
      hero => $cd->{hero}, obtain => $cd->{obtain}, wakeup => $cd->{wakeup}, isFr => $isFr,
      affinity => [ map { { name => $_->{characterName}, letter => $_->{letter}, iconId => $_->{iconId} } } @{ $cd->{affinity} || [] } ],
      features => [ map { { label => $_->{label}, letter => $_->{letter}, value => $_->{value} } } @{ $cd->{featureGrades} || [] } ],
      soulRoles => $cd->{soulRoles}, btlTalent => $ctx->{BTL_Talent},
    );
    if (my $r = $cd->{revisions}) { $c{rev} = { map { $_ => $r->{$_}[-1] } keys %$r }; }
    if (my $r = $cd->{armorRevisions}) { $c{armor} = { map { $_ => $r->{$_}[-1] } keys %$r }; }
    if (my $w = $cd->{weapon}) { my $l = $w->{levels}[-1] || {}; $c{weaponStats} = { stability => $w->{stability}, atk => $l->{damage}, crit => $l->{cri}, block => $l->{guard}, atk2 => $l->{damage2}, crit2 => $l->{cri2}, block2 => $l->{guard2} }; }
    if ($cd->{heroStats}) { $c{heroStats} = $cd->{heroStats}; }
    # tables: arts / skills
    for my $t (@{ Util::tables($root) }) {
      my @cols = @{ $t->{p}{columns} };
      my %ci; @ci{@cols} = 0..$#cols;
      if (exists $ci{'伤害倍率'} || exists $ci{'范围'}) {
        for my $r (@{ $t->{p}{rows} }) {
          my $ic = Util::icon($r->[$ci{'图标'}], qr/ArtsIcon/) || {};
          my $users = exists $ci{'角色'} ? Util::clean(Util::comps($r->[$ci{'角色'}], qr/^span$/)->[0] // $r->[$ci{'角色'}]) : undef;
          push @{ $c{arts} }, {
            name => C($r,\%ci,'名称'), icon => { type => $ic->{type}, iconId => $ic->{iconId}, melee => $ic->{meleeId}, area => $ic->{areaId} },
            users => $users, type => C($r,\%ci,'类型'), range => C($r,\%ci,'范围'),
            ratio => C($r,\%ci,'伤害倍率'), recharge => C($r,\%ci,'计量表回复'),
            mastery => C($r,\%ci,'精通等级'), effect => C($r,\%ci,'效果'),
            talent => ($ic->{type} // '') eq 'talent' ? JSON::PP::true : JSON::PP::false,
          };
        }
      } elsif (exists $ci{'精通等级'} && exists $ci{'效果'}) {
        for my $r (@{ $t->{p}{rows} }) {
          my $ic = Util::icon($r->[$ci{'图标'}], qr/^C/) || {};
          push @{ $c{skills} }, { name => C($r,\%ci,'名称'), iconId => $ic->{iconId}, mastery => C($r,\%ci,'精通等级'), effect => C($r,\%ci,'效果') };
        }
      } else {
        push @{ $c{extraTables} }, { cols => \@cols, rows => [ map { [ map { Util::clean($_) } @$_ ] } @{ $t->{p}{rows} } ] };
      }
    }
    push @out, \%c;
    printf "%-10s role=%s icon=%s arts=%d skills=%d hero=%s fr=%s\n", $c{name}, $c{role}//'-', $c{jobIconId}//'-', scalar(@{$c{arts}||[]}), scalar(@{$c{skills}||[]}), ($c{hero} ? $c{hero}{name} : '-'), $isFr ? 1 : 0;
  }
}
mkdir "$site/out";
Util::save_json("$site/out/classes.json", \@out);
