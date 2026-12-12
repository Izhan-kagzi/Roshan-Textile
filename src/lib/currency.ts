export const FREE_SHIPPING_THRESHOLD_INR = 5000;
export const STANDARD_SHIPPING_INR = 250;

export function formatINR(amount: number | undefined | null): string {
  const numeric = Math.round(Number(amount) || 0);
  return `₹${numeric.toLocaleString('en-IN')}`;
}
