import { Box, Check, GitCompareArrows, MapPin } from 'lucide-react';
import { CarListing } from '../types/car';
import { formatMileage, formatPriceUsd, getMarketDelta } from '../utils/format';
import { CarImage } from './CarImage';

interface CarCardProps {
  car: CarListing;
  isCompared: boolean;
  onOpenDetail: (car: CarListing) => void;
  onToggleCompare: (carId: string) => void;
  onOpen3D: (car: CarListing) => void;
  onOpenMap: (car: CarListing) => void;
}

export function CarCard({
  car,
  isCompared,
  onOpenDetail,
  onToggleCompare,
  onOpen3D,
  onOpenMap,
}: CarCardProps) {
  const market = getMarketDelta(car.price, car.marketAvgPrice);

  return (
    <article className="group bg-white border border-zinc-200 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      {/* Image area (4:3 aspect ratio) */}
      <div
        onClick={() => onOpenDetail(car)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenDetail(car);
          }
        }}
        className="relative aspect-[4/3] bg-zinc-100 overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#1D4ED8]"
      >
        <CarImage
          src={car.images[0]}
          alt={car.title}
          fallbackTitle={car.title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/50 via-black/15 to-transparent pointer-events-none" />
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-white/95">
          <span className="font-medium truncate">
            {car.city}, {car.district}
          </span>
          {car.images.length > 1 && (
            <span className="font-mono tabular-nums text-[11px] bg-black/55 px-2 py-0.5 rounded">
              1/{car.images.length} rasm
            </span>
          )}
        </div>
      </div>

      {/* Content area */}
      <div className="p-5 flex-1 flex flex-col">
        {/* Clean unboxed metadata with typographic separators */}
        <div className="flex items-center gap-1.5 text-xs text-[#5A616A] mb-1.5 truncate">
          <span className="font-mono tabular-nums">{car.year}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{formatMileage(car.mileage)}</span>
          <span aria-hidden="true">·</span>
          <span>{car.fuelType}</span>
          <span aria-hidden="true">·</span>
          <span>{car.transmission}</span>
        </div>

        <h3
          onClick={() => onOpenDetail(car)}
          className="text-base font-semibold text-[#111315] leading-snug mb-3 cursor-pointer hover:text-[#1D4ED8] transition-colors line-clamp-1"
        >
          {car.title}
        </h3>

        {/* Price baseline + Market evaluation */}
        <div className="mt-auto pt-3 border-t border-zinc-100 flex items-baseline justify-between gap-2">
          <span className="font-mono text-lg font-semibold tabular-nums text-[#111315]">
            {formatPriceUsd(car.price)}
          </span>
          <span
            className={`text-xs font-medium whitespace-nowrap ${
              market.isBelow ? 'text-emerald-700' : 'text-[#5A616A]'
            }`}
          >
            {market.label}
          </span>
        </div>

        {/* Action controls */}
        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenDetail(car)}
            className="flex-1 py-2 px-3 text-xs font-medium text-[#111315] bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            Batafsil
          </button>
          <button
            type="button"
            onClick={() => onOpen3D(car)}
            title="3D ko'rinishda ochish"
            className="py-2 px-3 text-xs font-medium text-[#111315] border border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Box className="w-3.5 h-3.5 text-[#1D4ED8]" />
            <span>3D</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenMap(car)}
            title="Xaritada ko'rish"
            className="p-2 text-[#5A616A] border border-zinc-200 hover:border-zinc-300 hover:text-[#111315] hover:bg-zinc-50 rounded-lg transition-colors cursor-pointer shrink-0"
          >
            <MapPin className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onToggleCompare(car.id)}
            title={isCompared ? 'Taqqoslashdan olib tashlash' : "Taqqoslashga qo'shish"}
            className={`p-2 border rounded-lg transition-colors cursor-pointer shrink-0 ${
              isCompared
                ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                : 'border-zinc-200 text-[#5A616A] hover:border-zinc-300 hover:text-[#111315] hover:bg-zinc-50'
            }`}
          >
            {isCompared ? <Check className="w-3.5 h-3.5" /> : <GitCompareArrows className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </article>
  );
}
