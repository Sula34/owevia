import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { MailProviderStrip } from '@/components/mail/MailProviderLogos';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Brand, Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { dismissFirstRunGuide, hasSeenFirstRunGuide } from '@/lib/storage';
import { useMotionProfile } from '@/lib/motion';

export function FirstRunGuide() {
  const theme = useTheme();
  const { reducedMotion } = useMotionProfile();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    void hasSeenFirstRunGuide().then((seen) => setVisible(!seen));
  }, []);

  if (!visible) return null;

  const body = (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: `${Brand.blue}33` }]}>
      <View style={styles.head}>
        <AppText variant="bodyStrong">Your first steps</AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss guide"
          hitSlop={8}
          onPress={() => {
            void dismissFirstRunGuide();
            setVisible(false);
          }}>
          <AppText variant="caption" color="textTertiary">
            Dismiss
          </AppText>
        </Pressable>
      </View>
      <AppText variant="caption" color="textSecondary">
        Sign-in identifies you. Connect Gmail, Outlook, Hotmail, or Yahoo separately so OWEVIA can read authorized mail on the server.
      </AppText>
      <MailProviderStrip size={30} />
      <View style={styles.steps}>
        <Step n="1" label="Connect a mailbox" detail="Gmail, Outlook, Hotmail, or Yahoo. Read-only. Password never stored." />
        <Step n="2" label="Find My Money" detail="Real scan of relevant receipts and billing mail." />
        <Step n="3" label="Review & ask" detail="Check evidence, then Ask OWEVIA if you need help." />
      </View>
      <Button
        label="Connect a mailbox"
        onPress={() => {
          void dismissFirstRunGuide();
          setVisible(false);
          router.push('/connect/mail');
        }}
      />
    </View>
  );

  if (reducedMotion) return body;
  return <Animated.View entering={FadeInDown.duration(420)}>{body}</Animated.View>;
}

function Step({ n, label, detail }: { n: string; label: string; detail: string }) {
  return (
    <View style={styles.step}>
      <View style={[styles.badge, { backgroundColor: `${Brand.blue}18` }]}>
        <AppText variant="caption" style={{ color: Brand.blue, fontWeight: '700' }}>
          {n}
        </AppText>
      </View>
      <View style={styles.stepCopy}>
        <AppText variant="bodyStrong">{label}</AppText>
        <AppText variant="caption" color="textSecondary">
          {detail}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1.5,
    borderRadius: Radii.xl,
    padding: Spacing.lg,
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  steps: {
    gap: Spacing.md,
  },
  step: {
    flexDirection: 'row',
    gap: Spacing.md,
    alignItems: 'flex-start',
  },
  badge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCopy: {
    flex: 1,
    gap: 2,
  },
});
