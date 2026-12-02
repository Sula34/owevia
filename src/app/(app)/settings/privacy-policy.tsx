import { LegalDocumentScreen } from '@/components/legal/LegalDocumentScreen';
import {
  PRIVACY_INTRO,
  PRIVACY_META,
  PRIVACY_SECTIONS,
} from '@/content/privacy-policy';

export default function PrivacyPolicyScreen() {
  return (
    <LegalDocumentScreen
      title={PRIVACY_META.title}
      effectiveDate={PRIVACY_META.effectiveDate}
      lastUpdated={PRIVACY_META.lastUpdated}
      intro={PRIVACY_INTRO}
      sections={PRIVACY_SECTIONS}
      showContact={false}
    />
  );
}
