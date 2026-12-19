use utf8; use strict; use JSON::PP; binmode STDOUT,":utf8";
local $/; open F,"<:raw",$ARGV[0] or die; my $a=JSON::PP->new->utf8->decode(<F>); close F;
my @o = map { my $e=$_->{effect}; $e=~s/\s*\n\s*/ /g; $e=~s/\s+\[[\d.,\s-]+\]$//; [$_->{name}, $e] } @$a;
open O,">:raw",$ARGV[1] or die; print O "XB3.acc=", JSON::PP->new->utf8->canonical->encode(\@o), ";\n"; close O;
print scalar(@o), " accessories\n";
