import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

import { FirstRunGuide } from '@/components/home/FirstRunGuide';
import { MailProviderStrip } from '@/components/mail/MailProviderLogos';
import { NextStepCard } from '@/components/home/NextStepCard';
import { HeroMoneyCard } from '@/components/recovery/HeroMoneyCard';
import { OpportunityCard } from '@/components/recovery/OpportunityCard';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Screen } from '@/components/ui/Screen';
import { Brand, Radii, Spacing } from '@/constants/theme';
import { useRecovery } from '@/context/recovery';
import { useSession } from '@/context/session';
import { useLayout } from '@/hooks/use-layout';
import { useTheme } from '@/hooks/use-theme';
import { formatRelativeDate, formatTimestamp } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { PLAN_LIMITS } from '@/lib/plan';
import { explainGmailError, gmailNeedsReconnect } from '@/lib/gmail-error';
import { connectedMailbox, greetingForHour, openOpportunities, openPotential } from '@/types/recovery';

export default function HomeScreen() {
  const theme = useTheme();
  const layout = useLayout();
  const { user } = useSession();
  const { loading, error, sources, opportunities, events, refresh, activeJob, plan, scanAvailable, nextScanAt } =
    useRecovery();
  const firstName = user?.name.split(' ')[0] ?? 'there';
  const greeting = greetingForHour(new Date().getHours());
  const mailbox = connectedMailbox(sources);
  const gmail = mailbox;
  const open = openOpportunities(opportunities);
  const total = openPotential(open);
  const needsAttention = open.filter((item) => item.status === 'action_ready' || item.status === 'waiting');
  const recent = events.slice(0, 3);
  const topOpportunity = open[0];

  return (
    <Screen scroll edges={['top', 'left', 'right']} contentContainerStyle={{ paddingBottom: layout.tabBarInset }}>
      <View style={styles.header}>
        <View style={styles.greeting}>
          <AppText variant="label" color="textTertiary">
            {greeting}
          </AppText>
          <AppText variant="display">{firstName} 👋</AppText>
          <AppText variant="caption" color="textSecondary">
            Find it. Claim it. Get it back.
          </AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open profile"
          onPress={() => router.push('/profile')}
          style={[styles.avatar, { backgroundColor: theme.surfaceAlt }]}>
          <AppText variant="bodyStrong">{firstName.slice(0, 1).toUpperCase()}</AppText>
        </Pressable>
      </View>

      {loading ? (
        <EmptyState visual="loading" title="Loading your account" body="Checking OWEVIA for real recovery data." />
      ) : error ? (
        <EmptyState
          visual="shield"
          title="Unable to load recoveries"
          body={error}
          action={<Button label="Try again" onPress={() => void refresh()} />}
        />
      ) : !gmail ? (
        <>
          <FirstRunGuide />
          <LinearGradient
            colors={[`${Brand.blue}22`, `${Brand.cyan}12`]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.heroPanel, { borderColor: `${Brand.blue}28` }]}>
            <EmptyState
              compact
              visual="mail"
              title="Let's find your money."
              body="Connect Gmail, Outlook, Hotmail, or Yahoo Mail so OWEVIA can look for legitimate recovery opportunities in mail you authorize. Read-only. No password. No fake amounts."
              action={
                <View style={styles.connectAction}>
                  <MailProviderStrip size={32} />
                  <Button
                    label="Connect mailbox"
                    breathe
                    onPress={() => {
                      void haptic('light');
                      router.push('/connect/mail');
                    }}
                  />
                </View>
              }
            />
          </LinearGradient>
        </>
      ) : (
        <>
          <FirstRunGuide />
          <NextStepCard
            gmailConnected
            hasSynced={Boolean(gmail.lastSyncedAt)}
            scanAvailable={scanAvailable}
            scanning={Boolean(activeJob)}
            topOpportunity={topOpportunity}
            needsAttentionCount={needsAttention.length}
          />
          <HeroMoneyCard
            amount={total}
            opportunityCount={open.length}
            empty={open.length === 0}
            scanning={Boolean(activeJob)}
            findLabel={
              scanAvailable || Boolean(activeJob)
                ? 'Find My Money'
                : nextScanAt
                  ? `Next scan ${formatRelativeDate(nextScanAt)}`
                  : 'See scan limits'
            }
            findHint={
              plan === 'free'
                ? scanAvailable
                  ? `Free: 1 scan per mailbox every ${PLAN_LIMITS.free.scanCooldownDays} days · last ${PLAN_LIMITS.free.lookbackDays} days.`
                  : 'Free wait is active. Open your plan to see Plus.'
                : `${plan === 'pro' ? 'Pro' : 'Plus'}: unlimited scans of authorized mail.`
            }
            onFindMoney={() => router.push(scanAvailable ? '/scan' : '/settings/plan')}
          />
          <Button label="Ask OWEVIA" variant="secondary" onPress={() => router.push('/ask')} />
          {gmail.lastError ? (
            <View style={styles.errorBlock}>
              <AppText variant="caption" color="danger">
                {explainGmailError(gmail.lastError)}
              </AppText>
              {gmailNeedsReconnect(gmail.lastError) ? (
                <Button label="Reconnect Gmail" variant="secondary" onPress={() => router.push('/connect/gmail')} />
              ) : null}
            </View>
          ) : null}

          <SectionHeader title="Potential money" subtitle="From real records in your account" />

          {open.length === 0 ? (
            <EmptyState
              compact
              visual="search"
              title="No opportunities found yet."
              body={
                gmail.lastSyncedAt
                  ? 'OWEVIA did not find supported evidence in the mail it was allowed to read. That is a real result.'
                  : 'A mailbox is connected. Run Find My Money when you are ready.'
              }
              action={
                scanAvailable ? (
                  <Button label="Find My Money" onPress={() => router.push('/scan')} />
                ) : undefined
              }
            />
          ) : (
            <View style={styles.cards}>
              {open.slice(0, 4).map((item, index) => (
                <OpportunityCard
                  key={item.id}
                  item={item}
                  index={index}
                  onPress={() => router.push(`/recovery/${item.id}`)}
                />
              ))}
              {open.length > 4 ? (
                <Button label={`View all ${open.length} recoveries`} variant="ghost" onPress={() => router.push('/recoveries')} />
              ) : null}
            </View>
          )}

          {needsAttention.length > 0 ? (
            <>
              <SectionHeader title="Needs attention" />
              <View style={styles.cards}>
                {needsAttention.slice(0, 2).map((item, index) => (
                  <OpportunityCard
                    key={`attn-${item.id}`}
                    item={item}
                    index={index}
                    onPress={() => router.push(`/recovery/${item.id}`)}
                  />
                ))}
              </View>
            </>
          ) : null}

          {recent.length > 0 ? (
            <>
              <SectionHeader title="Recent activity" />
              <View style={styles.activity}>
                {recent.map((event) => (
                  <View key={event.id} style={[styles.activityRow, { backgroundColor: theme.surfaceAlt }]}>
                    <AppText variant="caption" color="textSecondary">
                      {event.title}
                    </AppText>
                    <AppText variant="caption" color="textTertiary">
                      {formatTimestamp(event.createdAt)}
                    </AppText>
                  </View>
                ))}
              </View>
            </>
          ) : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.lg,
  },
  greeting: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroPanel: {
    borderWidth: 1,
    borderRadius: Radii.xl,
    overflow: 'hidden',
  },
  connectAction: {
    alignItems: 'center',
    gap: Spacing.md,
    alignSelf: 'stretch',
  },
  cards: {
    gap: Spacing.md,
  },
  activity: {
    gap: Spacing.sm,
  },
  activityRow: {
    borderRadius: Radii.md,
    padding: Spacing.md,
    gap: 4,
  },
  errorBlock: {
    gap: Spacing.sm,
  },
});
