import { useState } from 'react';
import {
  Box,
  CheckCircle2,
  GitCompareArrows,
  MapPin,
  Phone,
  ShieldCheck,
  X,
} from 'lucide-react';
import { CarListing, PurchaseOrder } from '../types/car';
import { formatMileage, formatPriceUsd, getMarketDelta } from '../utils/format';
import { CarImage } from './CarImage';

interface CarDetailModalProps {
  car: CarListing;
  isCompared: boolean;
  onClose: () => void;
  onToggleCompare: (carId: string) => void;
  onOpen3D: (car: CarListing) => void;
  onOpenMap: (car: CarListing) => void;
  onPurchaseConfirmed: (order: PurchaseOrder) => void;
}

export function CarDetailModal({
  car,
  isCompared,
  onClose,
  onToggleCompare,
  onOpen3D,
  onOpenMap,
  onPurchaseConfirmed,
}: CarDetailModalProps) {
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [showPurchaseForm, setShowPurchaseForm] = useState(false);
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('+998 ');
  const [paymentMethod, setPaymentMethod] = useState("Naqd / Bank o'tkazmasi");
  const [orderReceipt, setOrderReceipt] = useState<PurchaseOrder | null>(null);

  const market = getMarketDelta(car.price, car.marketAvgPrice);

  const handleOrderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyerName.trim() || buyerPhone.trim().length < 7) return;
    const order: PurchaseOrder = {
      orderId: 'AM-' + Math.floor(100000 + Math.random() * 900000),
      carId: car.id,
      carTitle: car.title,
      price: car.price,
      buyerName: buyerName.trim(),
      buyerPhone: buyerPhone.trim(),
      paymentMethod,
      createdAt: new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' }),
    };
    setOrderReceipt(order);
    onPurchaseConfirmed(order);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={car.title}
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full max-w-5xl rounded-2xl border border-zinc-200 overflow-hidden shadow-2xl my-auto max-h-[92vh] flex flex-col"
      >
        {/* Top Modal Header */}
        <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-[#5A616A]">
              <span>{car.brand}</span>
              <span aria-hidden="true">·</span>
              <span>{car.bodyType}</span>
              <span aria-hidden="true">·</span>
              <span>{car.postedDate}</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[#111315] truncate">{car.title}</h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Yopish"
            className="p-2 text-[#5A616A] hover:text-[#111315] hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="overflow-y-auto p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Multi-image Gallery + Specs */}
          <div className="lg:col-span-7 space-y-5">
            <div className="aspect-[4/3] bg-zinc-100 rounded-xl overflow-hidden border border-zinc-200">
              <CarImage
                src={car.images[activeImageIdx] || car.images[0]}
                alt={car.title}
                fallbackTitle={car.title}
                className="w-full h-full object-cover"
              />
            </div>

            {car.images.length > 1 && (
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                {car.images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`w-20 h-15 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer transition-all ${
                      activeImageIdx === idx
                        ? 'border-[#1D4ED8]'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <CarImage src={img} alt={`${car.title} ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            {/* Quick Interactive Launchers */}
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpen3D(car);
                }}
                className="py-2.5 px-3 text-xs sm:text-sm font-medium text-[#111315] bg-zinc-100 hover:bg-zinc-200 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Box className="w-4 h-4 text-[#1D4ED8]" />
                <span>3D ko'rinish</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenMap(car);
                }}
                className="py-2.5 px-3 text-xs sm:text-sm font-medium text-[#111315] bg-zinc-100 hover:bg-zinc-200 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <MapPin className="w-4 h-4 text-[#1D4ED8]" />
                <span>Xaritada</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleCompare(car.id)}
                className={`py-2.5 px-3 text-xs sm:text-sm font-medium rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  isCompared
                    ? 'bg-[#1D4ED8] text-white'
                    : 'bg-zinc-100 hover:bg-zinc-200 text-[#111315]'
                }`}
              >
                <GitCompareArrows className="w-4 h-4" />
                <span>{isCompared ? 'Tanlangan' : 'Taqqoslash'}</span>
              </button>
            </div>

            {/* Technical Specs Grid */}
            <div className="border-t border-zinc-200 pt-5">
              <h3 className="text-sm font-semibold text-[#111315] mb-3">Texnik xususiyatlari</h3>
              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
                <div>
                  <dt className="text-xs text-[#5A616A]">Yili</dt>
                  <dd className="font-mono font-medium tabular-nums text-[#111315] mt-0.5">{car.year}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5A616A]">Yurgan masofa</dt>
                  <dd className="font-mono font-medium tabular-nums text-[#111315] mt-0.5">
                    {formatMileage(car.mileage)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5A616A]">Dvigatel</dt>
                  <dd className="font-medium text-[#111315] mt-0.5">{car.engineSpec}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5A616A]">Quvvat</dt>
                  <dd className="font-mono font-medium tabular-nums text-[#111315] mt-0.5">
                    {car.powerHp} ot kuchi
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5A616A]">Uzatmalar qutisi</dt>
                  <dd className="font-medium text-[#111315] mt-0.5">{car.transmission}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5A616A]">Kuzov rangi</dt>
                  <dd className="font-medium text-[#111315] mt-0.5 flex items-center gap-1.5">
                    <span
                      className="w-3 h-3 rounded-full border border-zinc-300 inline-block"
                      style={{ backgroundColor: car.colorHex }}
                    />
                    {car.colorName}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Description & Equipment */}
            <div className="border-t border-zinc-200 pt-5">
              <h3 className="text-sm font-semibold text-[#111315] mb-2">Tavsif va jihozlanishi</h3>
              <p className="text-sm text-[#5A616A] leading-relaxed">{car.description}</p>
              {car.features.length > 0 && (
                <div className="mt-3 text-xs text-[#5A616A] leading-relaxed">
                  {car.features.join(' · ')}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Contiguous Purchase Module */}
          <div className="lg:col-span-5">
            <div className="bg-[#F8F9FA] border border-zinc-200 rounded-2xl p-5 space-y-5 sticky top-0">
              <div>
                <div className="text-xs text-[#5A616A] mb-1">Sotuv narxi</div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono text-3xl font-bold tabular-nums text-[#111315]">
                    {formatPriceUsd(car.price)}
                  </span>
                  <span
                    className={`text-xs font-medium ${
                      market.isBelow ? 'text-emerald-700' : 'text-[#5A616A]'
                    }`}
                  >
                    {market.label}
                  </span>
                </div>
                <div className="text-xs text-[#5A616A] mt-1">
                  O'rtacha bozor narxi: <span className="font-mono tabular-nums">{formatPriceUsd(car.marketAvgPrice)}</span>
                </div>
              </div>

              <div className="pt-4 border-t border-zinc-200 space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[#5A616A]">Sotuvchi</span>
                  <span className="font-semibold text-[#111315]">{car.sellerName}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#5A616A]">Joylashuv</span>
                  <span className="text-[#111315]">
                    {car.city}, {car.district}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#5A616A]">Holati</span>
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                    <ShieldCheck className="w-4 h-4" />
                    {car.condition}
                  </span>
                </div>
              </div>

              {orderReceipt ? (
                <div className="bg-white border border-emerald-200 rounded-xl p-4 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-700 font-semibold text-sm">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>Buyurtma #{orderReceipt.orderId} tasdiqlandi</span>
                  </div>
                  <p className="text-xs text-[#5A616A] leading-relaxed">
                    {orderReceipt.buyerName}, so'rovingiz sotuvchiga yuborildi. Tez orada{' '}
                    <span className="font-mono">{orderReceipt.buyerPhone}</span> raqamiga bog'lanishadi.
                  </p>
                  <div className="pt-2 border-t border-zinc-100 text-xs text-[#5A616A] flex justify-between">
                    <span>To'lov turi:</span>
                    <span className="font-medium text-[#111315]">{orderReceipt.paymentMethod}</span>
                  </div>
                </div>
              ) : showPurchaseForm ? (
                <form onSubmit={handleOrderSubmit} className="space-y-3 pt-2 border-t border-zinc-200">
                  <div className="text-sm font-semibold text-[#111315]">
                    Xarid yoki ko'rikka buyurtma berish
                  </div>
                  <div>
                    <label className="block text-xs text-[#5A616A] mb-1">Ismingiz</label>
                    <input
                      type="text"
                      required
                      value={buyerName}
                      onChange={(e) => setBuyerName(e.target.value)}
                      placeholder="Masalan: Azizbek Rahimov"
                      className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-2 focus:outline-[#1D4ED8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#5A616A] mb-1">Telefon raqamingiz</label>
                    <input
                      type="tel"
                      required
                      value={buyerPhone}
                      onChange={(e) => setBuyerPhone(e.target.value)}
                      placeholder="+998 90 000 00 00"
                      className="w-full px-3 py-2 text-sm font-mono bg-white border border-zinc-200 rounded-lg focus:outline-2 focus:outline-[#1D4ED8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#5A616A] mb-1">To'lov shakli</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-2 focus:outline-[#1D4ED8]"
                    >
                      <option>Naqd / Bank o'tkazmasi</option>
                      <option>Avtokredit (Boshlang'ich 25%)</option>
                      <option>Muddatli to'lov (12-36 oy)</option>
                    </select>
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="submit"
                      className="flex-1 py-2.5 px-4 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
                    >
                      Tasdiqlash
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowPurchaseForm(false)}
                      className="py-2.5 px-3 text-sm font-medium text-[#5A616A] hover:text-[#111315] bg-white border border-zinc-200 rounded-lg cursor-pointer"
                    >
                      Bekor
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowPurchaseForm(true)}
                    className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#111315] hover:bg-[#1D4ED8] rounded-xl transition-colors cursor-pointer"
                  >
                    Sotib olish / Buyurtma berish
                  </button>
                  <a
                    href={`tel:${car.sellerPhone.replace(/\s+/g, '')}`}
                    className="w-full py-2.5 px-4 text-sm font-medium text-[#111315] bg-white border border-zinc-200 hover:bg-zinc-50 rounded-xl flex items-center justify-center gap-2 transition-colors"
                  >
                    <Phone className="w-4 h-4 text-[#1D4ED8]" />
                    <span className="font-mono tabular-nums">{car.sellerPhone}</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
