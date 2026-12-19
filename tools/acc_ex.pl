use utf8; use strict; use warnings; use lib $ARGV[1]; use RSC; use Util; binmode STDOUT, ':utf8';
my $r = RSC::page_root(RSC::load_file($ARGV[0]));
my ($t) = @{ Util::tables($r) }; my @out;
for my $row (@{$t->{p}{rows}}) { push @out, { name => Util::clean($row->[0]), effect => Util::clean($row->[1]) }; }
Util::save_json($ARGV[2], \@out); print scalar(@out), "\n";
