package Util;
use utf8; use strict; use warnings; use FindBin; use lib $FindBin::Bin; use RSC; use JSON::PP;
our $PP = JSON::PP->new->utf8(1)->canonical;

sub save_json {
  my ($path, $data) = @_;
  open my $fh, '>:raw', $path or die "$path: $!";
  print $fh $PP->encode($data);
  close $fh;
}
sub load_json {
  my ($path) = @_;
  open my $fh, '<:raw', $path or die "$path: $!";
  local $/; my $s = <$fh>; close $fh;
  return $PP->decode($s);
}
sub tables {
  my ($root) = @_;
  return RSC::find_all($root, sub { my $n = shift; ref $n eq 'HASH' && $n->{p} && ref $n->{p}{columns} eq 'ARRAY' && ref $n->{p}{rows} eq 'ARRAY' });
}
sub comps {
  my ($root, $re) = @_;
  return RSC::find_all($root, sub { my $n = shift; ref $n eq 'HASH' && defined $n->{t} && $n->{t} =~ $re });
}
sub data_ctx {
  my ($root) = @_;
  my $c = comps($root, qr/^C224065$/);
  return @$c ? $c->[0]{p}{value} : undef;
}
sub clean {
  my ($s) = @_;
  return '' unless defined $s;
  $s = RSC::text($s) if ref $s;
  $s =~ s/\r//g; $s =~ s/^\s+|\s+$//g; $s =~ s/\n{2,}/\n/g;
  return $s;
}
# href of first link in a cell
sub href {
  my ($cell) = @_;
  my $l = RSC::find_all($cell, sub { my $n = shift; ref $n eq 'HASH' && $n->{p} && defined $n->{p}{href} && !ref $n->{p}{href} });
  return undef unless @$l;
  my $h = $l->[0]{p}{href};
  $h =~ s/%([0-9A-Fa-f]{2})/chr(hex($1))/ge; utf8::decode($h) unless utf8::is_utf8($h);
  $h =~ s/^\///;
  return $h;
}
sub hrefs {
  my ($cell) = @_;
  my $l = RSC::find_all($cell, sub { my $n = shift; ref $n eq 'HASH' && $n->{p} && defined $n->{p}{href} && !ref $n->{p}{href} });
  my @o;
  for (@$l) { my $h = $_->{p}{href}; $h =~ s/%([0-9A-Fa-f]{2})/chr(hex($1))/ge; utf8::decode($h) unless utf8::is_utf8($h); $h =~ s/^\///; push @o, [$h, clean($_->{c})]; }
  return \@o;
}
# first component props matching regex inside a cell
sub icon {
  my ($cell, $re) = @_;
  my $l = comps($cell, $re);
  return @$l ? $l->[0]{p} : undef;
}
# Walk tree in document order; returns list of {heads => [h2,h3,...], table => node} for html <table>
# and component tables; headings: h1-h4 tags or components named *.H2/*.H3
sub doc_tables {
  my ($root) = @_;
  my @out; my @heads = ('', '', '', '');
  my $walk; $walk = sub {
    my ($n) = @_;
    if (ref $n eq 'ARRAY') { $walk->($_) for @$n; return; }
    return unless ref $n eq 'HASH';
    if (exists $n->{t}) {
      my $t = $n->{t};
      if ($t =~ /^h([1-4])$/ || $t =~ /\.H([1-4])$/) {
        my $lv = $1; $heads[$lv - 1] = clean($n->{c}); $heads[$_] = '' for $lv .. 3; return;
      }
      if ($t eq 'table') {
        my $ths = RSC::find_all($n, sub { ref $_[0] eq 'HASH' && ($_[0]{t} // '') eq 'th' });
        my $trs = RSC::find_all($n, sub { ref $_[0] eq 'HASH' && ($_[0]{t} // '') eq 'tr' });
        my @rows;
        for my $tr (@$trs) {
          my @tds = grep { ref $_ eq 'HASH' && ($_->{t} // '') eq 'td' } @{ flat($tr->{c}) };
          push @rows, [ map { $_->{c} } @tds ] if @tds;
        }
        push @out, { heads => [@heads], cols => [ map { clean($_->{c}) } @$ths ], rows => \@rows };
        return;
      }
      if ($n->{p} && ref $n->{p}{columns} eq 'ARRAY') {
        push @out, { heads => [@heads], cols => $n->{p}{columns}, rows => $n->{p}{rows} || [] };
        return;
      }
      $walk->($n->{p}) if $n->{p} && $t =~ /^C/;
      $walk->($n->{c}) if $n->{c};
    } else { $walk->($n->{$_}) for sort keys %$n; }
  };
  $walk->($root);
  return \@out;
}
sub flat { my ($a) = @_; return [] unless defined $a; return [ map { ref $_ eq 'ARRAY' ? @{ flat($_) } : $_ } (ref $a eq 'ARRAY' ? @$a : $a) ]; }
# item links with quantities inside a cell: returns [[name(with ◆), qty, href]]
sub item_links {
  my ($cell) = @_;
  my @o;
  my $txt = clean($cell);
  my $ls = hrefs($cell);
  for my $l (@$ls) {
    my ($h, $name) = @$l;
    my $q = 1;
    if ($txt =~ /\Q$name\E\s*[x×](\d+)/) { $q = $1 + 0; }
    push @o, [$name, $q, $h];
  }
  return \@o;
}
sub num { my $v = shift; return undef unless defined $v; return $v + 0 if !ref $v && $v =~ /^-?[\d.]+(e-?\d+)?$/i; return $v; }
1;
