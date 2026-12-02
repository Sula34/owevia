import { LegalDocumentScreen } from '@/components/legal/LegalDocumentScreen';
import { TERMS_INTRO, TERMS_META, TERMS_SECTIONS } from '@/content/terms-of-service';

export default function TermsScreen() {
  return (
    <LegalDocumentScreen
      title={TERMS_META.title}
      effectiveDate={TERMS_META.effectiveDate}
      lastUpdated={TERMS_META.lastUpdated}
      intro={TERMS_INTRO}
      sections={TERMS_SECTIONS}
      showContact={false}
    />
  );
}
