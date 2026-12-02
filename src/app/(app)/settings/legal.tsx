import { Linking, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { LegalHubHeader, LegalHubRow } from '@/components/legal/LegalHubRow';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Spacing } from '@/constants/theme';
import { LEGAL_CONTACT, LEGAL_HOSTING_NOTE, LEGAL_PUBLIC_URLS } from '@/content/legal-contact';
import { PRIVACY_META } from '@/content/privacy-policy';
import { TERMS_META } from '@/content/terms-of-service';

export default function LegalScreen() {
  const openSupport = () => {
    void Linking.openURL(`mailto:${LEGAL_CONTACT.supportEmail}?subject=OWEVIA%20support`);
  };

  return (
    <Screen scroll edges={['left', 'right']} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <AppText variant="title">Legal & Support</AppText>
      </View>

      <LegalHubHeader />

      <LegalHubRow
        index={0}
        icon="privacy"
        title="Privacy Policy"
        subtitle={`How OWEVIA handles your data. Updated ${PRIVACY_META.lastUpdated}.`}
        onPress={() => router.push('/settings/privacy-policy')}
      />
      <LegalHubRow
        index={1}
        icon="terms"
        title="Terms of Service"
        subtitle={`Service terms and limitations. Effective ${TERMS_META.effectiveDate}.`}
        onPress={() => router.push('/settings/terms')}
      />
      <LegalHubRow
        index={2}
        icon="faq"
        title="FAQ & Help"
        subtitle="Gmail, recoveries, Ask OWEVIA, subscriptions, and account questions."
        onPress={() => router.push('/settings/faq')}
      />
      <LegalHubRow
        index={3}
        icon="support"
        title="Contact Support"
        subtitle={LEGAL_CONTACT.supportEmail}
        onPress={openSupport}
      />
      <LegalHubRow
        index={4}
        icon="delete-data"
        title="Delete My Data"
        subtitle="Remove imported Gmail and recovery data. Keeps your account."
        onPress={() => router.push('/settings/delete-data')}
      />
      <LegalHubRow
        index={5}
        icon="delete-account"
        title="Delete My Account"
        subtitle="Permanently delete your OWEVIA account and server-side data."
        onPress={() => router.push('/settings/delete-account')}
        destructive
      />

      <Button label="Email support" variant="secondary" onPress={openSupport} />

      <AppText variant="caption" color="textTertiary" style={styles.note}>
        {LEGAL_CONTACT.operatorNote}
      </AppText>
      <AppText variant="caption" color="textTertiary" style={styles.note}>
        {LEGAL_HOSTING_NOTE}
      </AppText>
      <AppText variant="caption" color="textTertiary" style={styles.note}>
        Public: {LEGAL_PUBLIC_URLS.privacy}
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: Spacing.sm,
    paddingBottom: 48,
    gap: Spacing.md,
  },
  header: {
    marginBottom: Spacing.xs,
  },
  note: {
    lineHeight: 18,
  },
});
