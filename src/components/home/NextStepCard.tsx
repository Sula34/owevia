import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Brand, Radii, Spacing, cardShadow } from '@/constants/theme';
import { useResolvedScheme } from '@/hooks/use-resolved-scheme';
import { useTheme } from '@/hooks/use-theme';
import type { Opportunity } from '@/types/recovery';

type NextStepCardProps = {
  gmailConnected: boolean;
  hasSynced: boolean;
  scanAvailable: boolean;
  scanning: boolean;
  topOpportunity?: Opportunity;
  needsAttentionCount: number;
};

export function NextStepCard({
  gmailConnected,
  hasSynced,
  scanAvailable,
  scanning,
  topOpportunity,
  needsAttentionCount,
}: NextStepCardProps) {
  const theme = useTheme();
  const scheme = useResolvedScheme();

  let title = 'Connect a mailbox to begin';
  let body = 'Authorize read-only access so OWEVIA can look for real recovery opportunities.';
  let cta = 'Connect mailbox';
  let onPress = () => router.push('/connect/mail');

  if (gmailConnected && !hasSynced && scanAvailable && !scanning) {
    title = 'Ready for your first scan';
    body = 'A mailbox is connected. Run Find My Money to analyze relevant mail on the server.';
    cta = 'Find My Money';
    onPress = () => router.push('/scan');
  } else if (scanning) {
    title = 'Scan in progress';
    body = 'OWEVIA is reading authorized mail. Progress comes from the backend.';
    cta = 'View scan';
    onPress = () => router.push('/scan');
  } else if (needsAttentionCount > 0 && topOpportunity) {
    title = 'Needs your attention';
    body = `${needsAttentionCount} ${needsAttentionCount === 1 ? 'recovery' : 'recoveries'} waiting for review or follow-up.`;
    cta = 'Review now';
    onPress = () => router.push(`/recovery/${topOpportunity.id}`);
  } else if (topOpportunity) {
    title = `Review ${topOpportunity.merchant.name}`;
    body = topOpportunity.title;
    cta = 'Open opportunity';
    onPress = () => router.push(`/recovery/${topOpportunity.id}`);
  } else if (gmailConnected && hasSynced) {
    title = 'No new opportunities';
    body = 'Your last scan did not find supported evidence. Ask OWEVIA or run another scan when available.';
    cta = 'Ask OWEVIA';
    onPress = () => router.push('/ask');
  }

  return (
    <LinearGradient
      colors={[`${Brand.blue}18`, `${Brand.cyan}10`]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.wrap, cardShadow(scheme), { borderColor: `${Brand.blue}28`, backgroundColor: theme.surface }]}>
      <View style={styles.copy}>
        <AppText variant="label" color="textSecondary">
          Next step
        </AppText>
        <AppText variant="bodyStrong">{title}</AppText>
        <AppText variant="caption" color="textSecondary">
          {body}
        </AppText>
      </View>
      <Button label={cta} onPress={onPress} style={styles.cta} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderWidth: 1,
    borderRadius: Radii.xl,
    padding: Spacing.lg,
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  copy: {
    gap: 4,
  },
  cta: {
    alignSelf: 'flex-start',
  },
});
