import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Screen } from '@/components/ui/Screen';
import { Spacing } from '@/constants/theme';
import { LEGAL_CONTACT } from '@/content/legal-contact';

import type { LegalDocumentSection } from '@/content/legal-types';

export type { LegalDocumentSection };

type LegalDocumentScreenProps = {
  title: string;
  subtitle?: string;
  effectiveDate: string;
  lastUpdated: string;
  intro?: string;
  sections: LegalDocumentSection[];
  showContact?: boolean;
};

export function LegalDocumentScreen({
  title,
  subtitle,
  effectiveDate,
  lastUpdated,
  intro,
  sections,
  showContact = true,
}: LegalDocumentScreenProps) {
  return (
    <Screen scroll edges={['left', 'right']} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <AppText variant="title">{title}</AppText>
        {subtitle ? <AppText variant="bodyStrong">{subtitle}</AppText> : null}
        <AppText variant="caption" color="textSecondary">
          Effective: {effectiveDate}
        </AppText>
        <AppText variant="caption" color="textSecondary">
          Last updated: {lastUpdated}
        </AppText>
      </View>

      {intro ? (
        <AppText variant="body" color="textSecondary" style={styles.intro}>
          {intro}
        </AppText>
      ) : null}

      {sections.map((section) => (
        <View key={section.title} style={styles.section}>
          <AppText variant="bodyStrong">{section.title}</AppText>
          <AppText variant="caption" color="textSecondary" style={styles.body}>
            {section.body}
          </AppText>
        </View>
      ))}

      {showContact ? (
        <View style={styles.contact}>
          <AppText variant="bodyStrong">Contact</AppText>
          <AppText variant="caption" color="textSecondary" style={styles.body}>
            {LEGAL_CONTACT.operator}
            {'\n'}
            {LEGAL_CONTACT.operatorNote}
            {'\n\n'}
            {LEGAL_CONTACT.supportEmail}
          </AppText>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: Spacing.sm,
    paddingBottom: 48,
    gap: Spacing.lg,
  },
  header: {
    gap: 4,
  },
  intro: {
    lineHeight: 22,
  },
  section: {
    gap: Spacing.sm,
  },
  body: {
    lineHeight: 21,
  },
  contact: {
    gap: Spacing.sm,
    paddingTop: Spacing.sm,
  },
});
