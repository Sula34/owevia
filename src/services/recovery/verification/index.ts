export function evidenceLooksComplete(input: {
  merchantName: string;
  purchaseDate: string | null;
  purchaseAmount: number | null;
  orderReference: string | null;
}) {
  return Boolean(input.merchantName && (input.purchaseDate || input.orderReference || input.purchaseAmount != null));
}
