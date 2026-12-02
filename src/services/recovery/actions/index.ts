import { draftRequestFromEvidence } from '../detection/engine';
import type { Opportunity } from '@/types/recovery';

export function localDraftFromOpportunity(item: Opportunity) {
  return draftRequestFromEvidence({
    merchantName: item.merchant.name,
    productName: item.evidence.productName,
    purchaseDate: item.evidence.purchaseDate,
    orderReference: item.evidence.orderReference,
    purchaseAmount: item.evidence.purchaseAmount,
    currentAmount: item.evidence.currentAmount,
  });
}
