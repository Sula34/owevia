import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { AuthShell } from '@/components/auth/AuthShell';
import { MailLogo } from '@/components/auth/AuthProviderIcons';
import { SocialAuth } from '@/components/auth/SocialAuth';
import { LogoLockup } from '@/components/brand/LogoLockup';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export default function AuthEntryScreen() {
  const theme = useTheme();

  return (
    <AuthShell>
      <View style={styles.hero}>
        <LogoLockup size={72} />
        <AppText variant="display">Welcome to OWEVIA</AppText>
        <AppText variant="body" color="textSecondary">
          Find it. Claim it. Get it back.
        </AppText>
        <AppText variant="caption" color="textTertiary">
          Sign in to connect Gmail and review real recovery opportunities.
        </AppText>
      </View>

      <View style={styles.actions}>
        <Button label="Create Account" onPress={() => router.push('/auth/register')} />
        <Button label="Log In" variant="secondary" onPress={() => router.push('/auth/login')} />
      </View>

      <SocialAuth divider="or" />

      <Button
        label="Continue with Email"
        variant="secondary"
        icon={<MailLogo color={theme.text} />}
        onPress={() => router.push('/auth/register')}
      />
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  hero: {
    gap: Spacing.md,
  },
  actions: {
    gap: Spacing.sm,
  },
});
