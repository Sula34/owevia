import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';

import { RecoveryRow } from '@/components/recovery/RecoveryRow';
import { AppText } from '@/components/ui/AppText';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { Radii, Spacing } from '@/constants/theme';
import { useRecovery } from '@/context/recovery';
import { useLayout } from '@/hooks/use-layout';
import { useTheme } from '@/hooks/use-theme';
import { connectedMailbox, kindLabel, type OpportunityKind } from '@/types/recovery';

const FILTERS: { id: 'all' | OpportunityKind; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'refund_status', label: 'Refunds' },
  { id: 'return_window', label: 'Returns' },
  { id: 'subscription_price_change', label: 'Subscriptions' },
  { id: 'unused_credit', label: 'Credits' },
  { id: 'warranty', label: 'Other' },
];

export default function RecoveriesScreen() {
  const theme = useTheme();
  const layout = useLayout();
  const { loading, error, opportunities, sources } = useRecovery();
  const gmail = connectedMailbox(sources);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['id']>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<'newest' | 'amount'>('newest');

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = opportunities.filter((item) => {
      if (item.status === 'dismissed') return false;
      if (filter !== 'all' && item.kind !== filter) {
        if (filter === 'warranty') return item.kind === 'warranty' || item.kind === 'duplicate_charge';
        return false;
      }
      if (!q) return true;
      return (
        item.merchant.name.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.status.toLowerCase().includes(q) ||
        kindLabel(item.kind).toLowerCase().includes(q)
      );
    });
    return rows.sort((a, b) => {
      if (sort === 'amount') return (b.potentialAmount ?? 0) - (a.potentialAmount ?? 0);
      return Date.parse(b.foundAt) - Date.parse(a.foundAt);
    });
  }, [filter, opportunities, query, sort]);

  return (
    <Screen scroll contentContainerStyle={[styles.content, { paddingBottom: layout.tabBarInset }]}>
      <AppText variant="display">Recoveries</AppText>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search merchant or type"
        placeholderTextColor={theme.textTertiary}
        style={[styles.search, { color: theme.text, backgroundColor: theme.surface, borderColor: theme.border }]}
      />
      <View style={styles.filters}>
        {FILTERS.map((item) => {
          const selected = filter === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => setFilter(item.id)}
              style={[styles.chip, { backgroundColor: selected ? theme.primary : theme.surfaceAlt }]}>
              <AppText variant="caption" style={{ color: selected ? theme.primaryText : theme.text }}>
                {item.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.filters}>
        {(['newest', 'amount'] as const).map((item) => {
          const selected = sort === item;
          return (
            <Pressable
              key={item}
              onPress={() => setSort(item)}
              style={[styles.chip, { backgroundColor: selected ? theme.primary : theme.surfaceAlt }]}>
              <AppText variant="caption" style={{ color: selected ? theme.primaryText : theme.text }}>
                {item === 'newest' ? 'Newest' : 'Potential amount'}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      {loading ? (
        <EmptyState visual="loading" title="Loading recoveries" body="Fetching opportunities from your account." />
      ) : error ? (
        <EmptyState visual="shield" title="Unable to load recoveries" body={error} />
      ) : visible.length === 0 ? (
        <EmptyState
          visual="search"
          title={gmail ? 'No opportunities found yet.' : 'Nothing to recover yet'}
          body={
            gmail
              ? 'No qualifying evidence was found in the mail OWEVIA was allowed to read. This list stays empty until real opportunities appear.'
              : 'Connect Gmail or Outlook so OWEVIA can look for legitimate opportunities. This list stays empty until real data exists.'
          }
        />
      ) : (
        <View>
          {visible.map((item) => (
            <RecoveryRow key={item.id} item={item} onPress={() => router.push(`/recovery/${item.id}`)} />
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: Spacing.sm,
    paddingBottom: 28,
    gap: Spacing.md,
  },
  search: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chip: {
    borderRadius: Radii.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
});
