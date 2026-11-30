export function formatPriceUsd(price: number): string {
  return '$' + Math.round(price).toLocaleString('en-US');
}

export function formatMileage(km: number): string {
  if (km === 0) return '0 km (Yangi)';
  return Math.round(km).toLocaleString('en-US') + ' km';
}

export function getMarketDelta(price: number, marketAvgPrice: number): {
  label: string;
  isBelow: boolean;
  percent: number;
} {
  if (!marketAvgPrice || marketAvgPrice <= 0) {
    return { label: 'Bozor narxi', isBelow: false, percent: 0 };
  }
  const diff = ((marketAvgPrice - price) / marketAvgPrice) * 100;
  const rounded = Math.round(Math.abs(diff));
  if (rounded === 0) {
    return { label: 'Bozor narxida', isBelow: true, percent: 0 };
  }
  if (diff > 0) {
    return { label: `Bozordan ${rounded}% arzon`, isBelow: true, percent: rounded };
  }
  return { label: `Bozordan ${rounded}% yuqori`, isBelow: false, percent: rounded };
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
