#!/usr/bin/perl
# Assemble extracted JSON into web data files: build_data.pl <site-dir> <maps-dir> <web-dir>
use utf8; use strict; use warnings; use FindBin; use lib $FindBin::Bin; use RSC; use Util; use JSON::PP;
use File::Copy;
binmode STDOUT, ':utf8';
my ($site, $mapsdir, $web) = @ARGV;
my $J = JSON::PP->new->utf8(1)->canonical;
sub L { Util::load_json("$site/out/$_[0].json") }
sub emit {
  my ($name, $data) = @_;
  open my $fh, '>:raw', "$web/data/$name.js" or die;
  print $fh "XB3.$name=" . $J->encode($data) . ";\n";
  close $fh;
  printf "%-12s %7.1f KB\n", $name, (-s "$web/data/$name.js") / 1024;
}
mkdir "$web/data"; mkdir "$web/img"; mkdir "$web/img/maps";

# ---------- maps ----------
my %mapname; my %mapregion;
{
  # map/region names from any item page's bdatMapData
  my $r = RSC::page_root(RSC::load_file("$site/raw/item/" . do { my $x = '收藏道具__百万芹菜◆.rsc'; utf8::encode($x); $x }));
  my $c = Util::comps($r, qr/^C790002$/)->[0];
  for my $reg (@{ $c->{p}{bdatMapData} || [] }) {
    for my $mi (@{ $reg->{MNU_MapInfo} || [] }) { $mapname{$mi->{level_name}} = $mi->{name}; $mapregion{$mi->{level_name}} = $reg->{name}; }
  }
}
my $maps = Util::load_json("$mapsdir/maps.json");
my @maps;
for my $m (@$maps) {
  my $id = $m->{id};
  copy("$mapsdir/$id.jpg", "$web/img/maps/$id.jpg") or die "copy $id";
  push @maps, { id => $id, name => $mapname{$id} // $m->{name} // $id, region => $mapregion{$id} // '', ox => $m->{offsetX}, oy => $m->{offsetY}, s => $m->{scale} + 0, tx => $m->{tx0} + 0, ty => $m->{ty0} + 0, w => $m->{w} + 0, h => $m->{h} + 0 };
}
emit('maps', \@maps);

# ---------- classes ----------
my $classes = L('classes');
my $heroq = L('heroq');
my %hq = map { $_->{cls} => $_ } @$heroq;
for my $c (@$classes) {
  next if $c->{isFr};
  if (my $h = $hq{$c->{name}}) { $c->{quest} = $h; }
}
# NS2 Edition class (hand-written page on the wiki; transcribed)
push @$classes, {
  name => '光剑士', caption => "同时精通高速连击与强力一击，注重暴击的攻击手。", role => 2, jobIconId => undef, ns2 => JSON::PP::true,
  faction => '安格努斯', weapon => '光子·零式框架', hero => { name => '迦具夜' }, isFr => JSON::PP::false,
  affinity => [ map { { name => $_->[0], letter => $_->[1] } } (['诺亚','A'],['弥央','S'],['优妮','D'],['泰恩','C'],['兰兹','B'],['圣奈','B']) ],
  features => [ { label => '攻击', letter => 'S', value => 5 }, { label => '防御', letter => 'C', value => 2 }, { label => '回复', letter => 'D', value => 1 }, { label => '战术', letter => 'A', value => 4 } ],
  weaponStats => { atk => 605, crit => 37, block => 8 },
  rev => { HpMax => 75, Strength => 115, PowHeal => 100, Dex => 120, Agility => 100 }, armor => { physical => 10, ether => 10 },
  arts => [
    { name => '光束爆裂', type => '以太攻击', range => '自身周围', ratio => '340%', recharge => '5次', hits => 4, fusion => '范围x1.5', effect => '浮空', mastery => 'Lv.10' },
    { name => '双旋斩II', type => '物理攻击', range => '单体', ratio => '310%', recharge => '3次', hits => 2, fusion => '伤害x1.5', effect => '从侧面攻击时，战斗中百分比暴击率提升100%', mastery => '---' },
    { name => '火花终结', type => '物理攻击', range => '单体', ratio => '400%', recharge => '4次', hits => 10, fusion => '伤害x1.5', effect => '暴击伤害提升70%', mastery => 'Lv.1' },
    { name => '利刃痛击', type => '物理攻击', range => '单体', ratio => '180%', recharge => '3次', hits => 1, fusion => '伤害x1.5', effect => '从背面攻击时，A类伤害增加150%', mastery => '---' },
    { name => '惩戒新星', type => '以太攻击', range => '目标周围', ratio => '340%', recharge => '4次', hits => 1, fusion => '范围x1.5', effect => '对正在使用战技的敌方战斗中百分比暴击率提升100%', mastery => '---' },
    { name => '闪光终结', type => '物理攻击', range => '单体', ratio => '440%', recharge => '4次', hits => 10, effect => '暴击伤害提升70%', mastery => '英雄独有', heroOnly => JSON::PP::true },
    { name => '闪电爆裂', type => '以太攻击', range => '自身周围', ratio => '360%', recharge => '5次', hits => 3, effect => '浮空', mastery => '英雄独有', heroOnly => JSON::PP::true },
    { name => '超级光子斩击', type => '以太攻击', range => '单体', ratio => '700%', recharge => '4', hits => 3, effect => '猛击', mastery => 'Lv.20', talent => JSON::PP::true },
    { name => '超级光子斩击', type => '以太攻击', range => '单体', ratio => '750%', recharge => '4', hits => 3, effect => '猛击（英雄版）', mastery => '英雄独有', talent => JSON::PP::true, heroOnly => JSON::PP::true },
  ],
  skills => [
    { name => '光速连击', effect => '暴击时所使用战技填充回复30%', mastery => '---' },
    { name => '闪光', effect => '每当暴击时，A类伤害增加8%（最高150%）', mastery => 'Lv.5' },
    { name => '因果律预测', effect => '我方全体命中上升，回避上升增加20%，不叠加（同时不与神速旋律叠加）', mastery => '---' },
    { name => '看破虚界', effect => '暴击时无视防御，暴击伤害提升50%', mastery => 'Lv.15' },
  ],
  quest => { hero => '迦具夜', join => 'NS2 版新增任务', joinInfo => { cond => 'Nintendo Switch 2 Edition（2026.12.3）新增英雄及相关任务，具体解锁条件攻略站尚未收录' } },
};
emit('classes', $classes);
emit('heroq', $heroq);
emit('arts', L('arts'));
emit('skills', L('skills'));
emit('soul', { arts => L('soularts'), skills => L('soulskills') });

# ---------- characters ----------
my $chara = L('chara');
opendir my $cd, "$web/img/chara"; my @pics = grep { !/^\./ } readdir $cd; closedir $cd;
my %pic; for (@pics) { my $n = $_; utf8::decode($n); my ($b) = $n =~ /^(.*)\.\w+$/; $pic{$b} = $n; }
$_->{pic} = $pic{$_->{name}} for @$chara;
emit('chara', $chara);

# ---------- items ----------
my $items = L('items');
my @items;
my %ikey;
for my $it (@$items) {
  my %o = (k => $it->{key}, n => $it->{name}, r => $it->{rarity}, id => $it->{id});
  $o{fr} = 1 if $it->{fr};
  $o{ic} = [ $it->{icon}{type} eq 'collection' ? 0 : 1, $it->{icon}{id}, $it->{icon}{rarity} ] if $it->{icon};
  $o{p} = $it->{price} if defined $it->{price};
  $o{rg} = $it->{regions} if $it->{regions} && @{ $it->{regions} };
  $o{g} = [ map { [ $_->{m}, $_->{x}, $_->{z}, $_->{tip} // '' ] } @{ $it->{gather} } ] if $it->{gather};
  $o{d} = $it->{drops} if $it->{drops};
  $o{s} = [ map { [ $_->{type}, $_->{cells} ] } @{ $it->{sources} } ] if $it->{sources};
  $ikey{$it->{key}} = 1;
  push @items, \%o;
}
emit('items', \@items);

# ---------- enemies ----------
my $en = L('enemies');
my @en;
for my $e (@$en) {
  my %o = (i => $e->{id}, h => $e->{href}, n => $e->{name}, lv => $e->{lv}, f => $e->{family}, rg => $e->{regions});
  $o{pt} = [ map { [ $_->{m}, $_->{x}, $_->{z} ] } @{ $e->{pts} } ] if $e->{pts};
  $o{mt} = $e->{mats} if $e->{mats};
  $o{hp} = $e->{hp} if $e->{hp};
  $o{el} = 1 if $e->{elite};
  $o{c} = $e->{cond} if $e->{cond};
  push @en, \%o;
}
emit('enemies', \@en);
emit('unique', L('unique'));
emit('locations', L('locations'));
emit('mapcol', L('mapcol'));
emit('gems', L('gems'));
emit('cooking', L('cooking'));
emit('masterwork', L('masterwork'));
emit('frcollect', L('frcollect'));
