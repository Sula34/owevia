import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { Spacing } from '@/constants/theme';
import { useRecovery } from '@/context/recovery';
import { useLayout } from '@/hooks/use-layout';
import { formatTimestamp } from '@/lib/format';

export default function ActivityScreen() {
  const { loading, error, events } = useRecovery();
  const layout = useLayout();

  return (
    <Screen scroll contentContainerStyle={[styles.content, { paddingBottom: layout.tabBarInset }]}>
      <AppText variant="display">Activity</AppText>
      {loading ? (
        <EmptyState visual="loading" title="Loading activity" body="Fetching your account timeline." />
      ) : error ? (
        <EmptyState visual="shield" title="Unable to load activity" body={error} />
      ) : events.length === 0 ? (
        <EmptyState
          visual="activity"
          title="No activity yet"
          body="Connections, scans, and detected opportunities will show here with timestamps."
        />
      ) : (
        <View style={styles.list}>
          {events.map((event) => (
            <Card
              key={event.id}
              onPress={event.opportunityId ? () => router.push(`/recovery/${event.opportunityId}`) : undefined}>
              <AppText variant="bodyStrong">{event.title}</AppText>
              <AppText variant="caption" color="textSecondary">
                {formatTimestamp(event.createdAt)}
              </AppText>
            </Card>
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
  list: {
    gap: Spacing.md,
  },
});
