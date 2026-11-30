import { useMemo } from 'react';
import { Award, Box, Plus, Trash2, TrendingDown } from 'lucide-react';
import { CarListing } from '../types/car';
import { formatMileage, formatPriceUsd, getMarketDelta } from '../utils/format';
import { CarImage } from './CarImage';

interface CompareViewProps {
  allCars: CarListing[];
  comparedCars: CarListing[];
  onToggleCompare: (carId: string) => void;
  onOpenDetail: (car: CarListing) => void;
  onOpen3D: (car: CarListing) => void;
}

export function CompareView({
  allCars,
  comparedCars,
  onToggleCompare,
  onOpenDetail,
  onOpen3D,
}: CompareViewProps) {
  const availableToAdd = useMemo(
    () => allCars.filter((c) => !comparedCars.some((cc) => cc.id === c.id)),
    [allCars, comparedCars],
  );

  const maxPrice = useMemo(
    () => Math.max(...comparedCars.map((c) => c.price), 1),
    [comparedCars],
  );

  const lowestPriceId = useMemo(() => {
    if (comparedCars.length < 2) return null;
    return comparedCars.reduce((best, cur) => (cur.price < best.price ? cur : best)).id;
  }, [comparedCars]);

  const lowestMileageId = useMemo(() => {
    if (comparedCars.length < 2) return null;
    return comparedCars.reduce((best, cur) => (cur.mileage < best.mileage ? cur : best)).id;
  }, [comparedCars]);

  const highestPowerId = useMemo(() => {
    if (comparedCars.length < 2) return null;
    return comparedCars.reduce((best, cur) => (cur.powerHp > best.powerHp ? cur : best)).id;
  }, [comparedCars]);

  return (
    <section aria-label="Narxlar va xususiyatlarni taqqoslash" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111315]">
            Narxlar va xususiyatlarni taqqoslash
          </h1>
          <p className="text-sm text-[#5A616A] mt-1">
            4 tagacha avtomobilni yonma-yon solishtiring va eng maqbul taklifni tanlang.
          </p>
        </div>

        {comparedCars.length < 4 && availableToAdd.length > 0 && (
          <div className="flex items-center gap-2">
            <select
              aria-label="Taqqoslashga avtomobil qo'shish"
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) {
                  onToggleCompare(e.target.value);
                  e.target.value = '';
                }
              }}
              className="px-3.5 py-2 text-sm font-medium bg-white border border-zinc-200 rounded-lg text-[#111315] focus:outline-2 focus:outline-[#1D4ED8] cursor-pointer"
            >
              <option value="" disabled>
                + Taqqoslashga qo'shish...
              </option>
              {availableToAdd.map((car) => (
                <option key={car.id} value={car.id}>
                  {car.title} — {formatPriceUsd(car.price)}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {comparedCars.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-2xl p-10 text-center">
          <p className="text-base font-semibold text-[#111315] mb-1">
            Taqqoslash ro'yxati bo'sh
          </p>
          <p className="text-sm text-[#5A616A] mb-5">
            Katalogdan istalgan avtomobillarni tanlang yoki quyidagi mashinalardan qo'shing.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {allCars.slice(0, 3).map((car) => (
              <button
                key={car.id}
                type="button"
                onClick={() => onToggleCompare(car.id)}
                className="px-3.5 py-2 text-xs font-medium bg-zinc-100 hover:bg-zinc-200 text-[#111315] rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{car.title}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Visual Price Bar Comparison */}
          <div className="bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-[#111315] mb-4">
              Narxlar bo'yicha vizual solishtirma
            </h2>
            <div className="space-y-4">
              {comparedCars.map((car) => {
                const widthPct = Math.max(12, Math.round((car.price / maxPrice) * 100));
                const market = getMarketDelta(car.price, car.marketAvgPrice);
                const isBestPrice = car.id === lowestPriceId;

                return (
                  <div key={car.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs sm:text-sm gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-semibold text-[#111315] truncate">{car.title}</span>
                        {isBestPrice && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 shrink-0">
                            <TrendingDown className="w-3.5 h-3.5" />
                            <span>Eng arzon</span>
                          </span>
                        )}
                      </div>
                      <div className="flex items-baseline gap-2 shrink-0">
                        <span className="font-mono font-semibold tabular-nums text-[#111315]">
                          {formatPriceUsd(car.price)}
                        </span>
                        <span className="text-xs text-[#5A616A] hidden sm:inline">
                          ({market.label})
                        </span>
                      </div>
                    </div>
                    <div className="h-2.5 bg-zinc-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isBestPrice ? 'bg-emerald-600' : 'bg-[#1D4ED8]'
                        }`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Side-by-Side Comparison Matrix Table */}
          <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[640px]">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50/70">
                    <th className="p-4 text-xs font-semibold text-[#5A616A] w-44 align-top">
                      Ko'rsatkichlar
                    </th>
                    {comparedCars.map((car) => (
                      <th key={car.id} className="p-4 align-top min-w-[200px]">
                        <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-zinc-100 mb-3">
                          <CarImage
                            src={car.images[0]}
                            alt={car.title}
                            fallbackTitle={car.title}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => onToggleCompare(car.id)}
                            title="Ro'yxatdan olib tashlash"
                            aria-label={`${car.title} ni olib tashlash`}
                            className="absolute top-2 right-2 p-1.5 bg-white/95 hover:bg-red-50 text-[#5A616A] hover:text-red-600 rounded-md border border-zinc-200 cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="text-sm font-bold text-[#111315] line-clamp-1">
                          {car.title}
                        </div>
                        <div className="text-xs font-normal text-[#5A616A] mt-0.5">
                          {car.city} · {car.sellerType}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 text-sm">
                  <tr>
                    <td className="p-4 font-medium text-[#5A616A]">Narx</td>
                    {comparedCars.map((car) => (
                      <td key={car.id} className="p-4 font-mono font-semibold tabular-nums text-[#111315]">
                        <div className="flex items-center gap-2">
                          <span>{formatPriceUsd(car.price)}</span>
                          {car.id === lowestPriceId && (
                            <span className="inline-flex items-center gap-1 text-xs font-sans font-medium text-emerald-700">
                              <Award className="w-3.5 h-3.5" />
                              Eng maqbul
                            </span>
                          )}
                        </div>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-medium text-[#5A616A]">Bozor bahosi</td>
                    {comparedCars.map((car) => {
                      const delta = getMarketDelta(car.price, car.marketAvgPrice);
                      return (
                        <td key={car.id} className="p-4">
                          <span className={delta.isBelow ? 'text-emerald-700 font-medium' : 'text-[#5A616A]'}>
                            {delta.label}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="p-4 font-medium text-[#5A616A]">Ishlab chiqarilgan yili</td>
                    {comparedCars.map((car) => (
                      <td key={car.id} className="p-4 font-mono tabular-nums text-[#111315]">
                        {car.year}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-medium text-[#5A616A]">Yurgan masofa</td>
                    {comparedCars.map((car) => (
                      <td key={car.id} className="p-4 font-mono tabular-nums text-[#111315]">
                        <div className="flex items-center gap-2">
                          <span>{formatMileage(car.mileage)}</span>
                          {car.id === lowestMileageId && (
                            <span className="text-xs font-sans font-medium text-emerald-700">
                              Eng kam
                            </span>
                          )}
                        </div>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-medium text-[#5A616A]">Kuzov va Yoqilg'i</td>
                    {comparedCars.map((car) => (
                      <td key={car.id} className="p-4 text-[#111315]">
                        {car.bodyType} · {car.fuelType}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-medium text-[#5A616A]">Dvigatel / Quvvat</td>
                    {comparedCars.map((car) => (
                      <td key={car.id} className="p-4 text-[#111315]">
                        <div>{car.engineSpec}</div>
                        <div className="font-mono text-xs tabular-nums text-[#5A616A] mt-0.5">
                          {car.powerHp} ot kuchi
                          {car.id === highestPowerId ? ' · Eng kuchli' : ''}
                        </div>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-medium text-[#5A616A]">Uzatmalar qutisi</td>
                    {comparedCars.map((car) => (
                      <td key={car.id} className="p-4 text-[#111315]">
                        {car.transmission}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-medium text-[#5A616A]">Amallar</td>
                    {comparedCars.map((car) => (
                      <td key={car.id} className="p-4">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenDetail(car)}
                            className="px-3 py-1.5 text-xs font-medium bg-[#111315] hover:bg-[#1D4ED8] text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Sotib olish
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpen3D(car)}
                            className="px-2.5 py-1.5 text-xs font-medium border border-zinc-200 hover:bg-zinc-50 text-[#111315] rounded-lg flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <Box className="w-3.5 h-3.5 text-[#1D4ED8]" />
                            <span>3D</span>
                          </button>
                        </div>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
