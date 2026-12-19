package RSC;
# Parse a Next.js RSC (flight) payload into a simplified tree.
use strict; use warnings; use JSON::PP;
our $JSON = JSON::PP->new->utf8(0)->allow_nonref;

sub load_file {
  my ($path) = @_;
  open my $fh, '<:raw', $path or die "$path: $!";
  local $/; my $buf = <$fh>; close $fh;
  return parse($buf);
}

# returns hashref: { lines => {id => decoded}, imports => {id => [mod, export]}, texts => {id => text} }
sub parse {
  my ($buf) = @_;   # raw bytes
  my %lines; my %imports; my %texts;
  my $pos = 0; my $len = length $buf;
  while ($pos < $len) {
    # read id
    my $colon = index($buf, ':', $pos);
    last if $colon < 0;
    my $id = substr($buf, $pos, $colon - $pos);
    $id =~ s/^\s+//;
    my $c = substr($buf, $colon + 1, 1);
    if ($c eq 'T') {
      my $comma = index($buf, ',', $colon);
      my $hex = substr($buf, $colon + 2, $comma - $colon - 2);
      my $n = hex($hex);
      my $txt = substr($buf, $comma + 1, $n);
      utf8::decode($txt);
      $texts{$id} = $txt; $lines{$id} = $txt;
      $pos = $comma + 1 + $n;
      next;
    }
    my $nl = index($buf, "\n", $colon);
    $nl = $len if $nl < 0;
    my $payload = substr($buf, $colon + 1, $nl - $colon - 1);
    $pos = $nl + 1;
    next if $id eq '';
    if ($c eq 'I') {
      my $v = eval { JSON::PP->new->utf8(1)->decode(substr($payload, 1)) };
      $imports{$id} = [$v->[0], $v->[2]] if $v;
      next;
    }
    next if $c eq 'X' || $c eq 'C' || $c eq 'H';
    next if $payload =~ /^H[LCS]/;
    my $v = eval { JSON::PP->new->utf8(1)->allow_nonref->decode($payload) };
    $lines{$id} = $v if defined $v;
  }
  return { lines => \%lines, imports => \%imports, texts => \%texts };
}

# Resolve a value into a simplified tree.
# Elements become { t => tag, p => {props}, c => [children] }
sub tree {
  my ($doc, $v, $depth) = @_;
  $depth //= 0;
  return undef if $depth > 200;
  if (!ref $v) {
    return $v unless defined $v;
    if ($v =~ /^\$(.*)$/s) {
      my $r = $1;
      return '$' . substr($r,1) if $r =~ /^\$/;
      return undef if $r eq 'undefined';
      if ($r =~ /^L?([0-9a-f]+)$/) {
        my $id = $1;
        return undef unless exists $doc->{lines}{$id};
        return tree($doc, $doc->{lines}{$id}, $depth + 1);
      }
      return undef;   # paths, symbols, etc.
    }
    return $v;
  }
  if (ref $v eq 'ARRAY') {
    if (@$v == 4 && defined $v->[0] && !ref $v->[0] && $v->[0] eq '$' && !ref $v->[1]) {
      my ($type, $props) = ($v->[1], $v->[3] || {});
      my $tag = $type;
      if ($type =~ /^\$L?([0-9a-f]+)$/) {
        my $id = $1;
        if (my $imp = $doc->{imports}{$id}) { $tag = "C$imp->[0]" . ($imp->[1] && $imp->[1] ne 'default' ? ".$imp->[1]" : ''); }
        elsif (exists $doc->{lines}{$id} && !ref $doc->{lines}{$id}) {
          my $s = $doc->{lines}{$id};
          $tag = $s =~ /react\.fragment/ ? 'frag' : $s =~ /react\.suspense/ ? 'frag' : "S:$s";
          if (my ($ref) = $s =~ /^\$(\w+)$/) { }
        } else { $tag = 'frag'; }
      }
      my %p; my $children;
      for my $k (keys %$props) {
        next if $k eq 'className' || $k eq 'style' || $k eq 'ref';
        if ($k eq 'children') { $children = tree($doc, $props->{$k}, $depth + 1); next; }
        my $pv = tree($doc, $props->{$k}, $depth + 1);
        $p{$k} = $pv if defined $pv;
      }
      my $node = { t => $tag };
      $node->{p} = \%p if %p;
      if (defined $children) { $node->{c} = ref $children eq 'ARRAY' ? $children : [$children]; }
      return $node;
    }
    my @out = map { tree($doc, $_, $depth + 1) } @$v;
    return \@out;
  }
  if (ref $v eq 'HASH') {
    my %o;
    for my $k (keys %$v) { my $x = tree($doc, $v->{$k}, $depth + 1); $o{$k} = $x if defined $x; }
    return \%o;
  }
  return $v;   # JSON booleans / numbers
}

# plain text of a tree
sub text {
  my ($n) = @_;
  return '' unless defined $n;
  if (!ref $n) { return "$n"; }
  if (ref $n eq 'ARRAY') { return join('', map { text($_) } @$n); }
  if (ref $n eq 'HASH') {
    if (exists $n->{t}) {
      my $s = join('', map { text($_) } @{ $n->{c} || [] });
      $s = "\n$s" if $n->{t} =~ /^(p|div|li|br|tr|h\d)$/;
      if ($n->{t} eq 'br') { return "\n"; }
      if (!length $s && $n->{p} && defined $n->{p}{title} && !ref $n->{p}{title}) { return ''; }
      return $s;
    }
    return '';
  }
  return ref($n) =~ /Boolean/ ? ($n ? 'true' : 'false') : "$n";
}

# find all nodes matching predicate (depth-first)
sub find_all {
  my ($n, $pred, $out) = @_;
  $out //= [];
  if (ref $n eq 'ARRAY') { find_all($_, $pred, $out) for @$n; }
  elsif (ref $n eq 'HASH') {
    push @$out, $n if $pred->($n);
    if (exists $n->{t}) {
      find_all($n->{p}, $pred, $out) if $n->{p};
      find_all($n->{c}, $pred, $out) if $n->{c};
    } else {
      find_all($n->{$_}, $pred, $out) for sort keys %$n;
    }
  }
  return $out;
}

# The page body root: line containing "__mdx_auto_key_0"
sub page_root {
  my ($doc) = @_;
  for my $id (keys %{ $doc->{lines} }) {
    my $v = $doc->{lines}{$id};
    if (ref $v eq 'ARRAY' && @$v == 4 && defined $v->[1] && !ref $v->[1] && $v->[1] eq 'div'
        && ref $v->[3] eq 'HASH' && ($v->[3]{className} // '') eq 'mt-6') {
      return tree($doc, $v);
    }
  }
  return undef;
}

# raw MDX source of the article if present
sub article {
  my ($doc) = @_;
  for my $id (keys %{ $doc->{lines} }) {
    my $v = $doc->{lines}{$id};
    if (ref $v eq 'ARRAY' && @$v == 4 && ref $v->[3] eq 'HASH' && ref $v->[3]{article} eq 'HASH') {
      return $v->[3]{article};
    }
  }
  return undef;
}

1;
