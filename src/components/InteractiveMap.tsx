import { useMemo, useRef, useState } from 'react';
import {
  Box,
  Compass,
  GitCompareArrows,
  LocateFixed,
  MapPin,
  Minus,
  Plus,
} from 'lucide-react';
import { CarListing } from '../types/car';
import { UZ_CITIES } from '../data/cars';
import { formatMileage, formatPriceUsd, haversineKm } from '../utils/format';
import { CarImage } from './CarImage';

interface InteractiveMapProps {
  cars: CarListing[];
  focusedCarId?: string | null;
  comparedIds: string[];
  onOpenDetail: (car: CarListing) => void;
  onOpen3D: (car: CarListing) => void;
  onToggleCompare: (carId: string) => void;
}

// Geographic bounding box for Uzbekistan map canvas (1000 x 620)
const MAP_W = 1000;
const MAP_H = 620;
const LNG_MIN = 55.8;
const LNG_MAX = 73.6;
const LAT_MIN = 37.0;
const LAT_MAX = 45.7;

function projectLatLng(lat: number, lng: number): { x: number; y: number } {
  const x = ((lng - LNG_MIN) / (LNG_MAX - LNG_MIN)) * MAP_W;
  const y = ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * MAP_H;
  return { x, y };
}

// Simplified geographic polygon of Uzbekistan border
const UZ_BORDER_COORDS: [number, number][] = [
  [45.55, 58.6],
  [44.9, 60.8],
  [43.7, 62.1],
  [43.0, 64.9],
  [41.4, 67.8],
  [42.1, 69.5],
  [41.5, 70.9],
  [41.3, 72.4],
  [40.75, 73.1],
  [40.1, 71.9],
  [40.25, 70.6],
  [40.5, 69.2],
  [39.8, 68.5],
  [39.4, 67.5],
  [38.3, 67.9],
  [37.2, 67.4],
  [37.35, 66.2],
  [38.9, 64.1],
  [40.1, 62.1],
  [41.1, 60.4],
  [42.2, 58.4],
  [41.3, 56.1],
  [43.6, 56.0],
  [45.1, 56.0],
];

const HIGHWAY_LINES: [number, number][][] = [
  // M39 Toshkent -> Jizzax -> Samarqand -> Qarshi -> Termiz
  [
    [41.2995, 69.2401],
    [40.1158, 67.8422],
    [39.6542, 66.9597],
    [38.8606, 65.7891],
    [37.2242, 67.2783],
  ],
  // Samarqand -> Navoiy -> Buxoro -> Urganch -> Nukus
  [
    [39.6542, 66.9597],
    [40.0844, 65.3792],
    [39.7747, 64.4286],
    [41.55, 60.6333],
    [42.4619, 59.6166],
  ],
  // A373 Toshkent -> Namangan -> Andijon & Farg'ona
  [
    [41.2995, 69.2401],
    [40.9983, 71.6726],
    [40.7821, 72.3442],
  ],
  [
    [40.9983, 71.6726],
    [40.3842, 71.7843],
  ],
];

function formatCompactPrice(price: number): string {
  if (price >= 1000) {
    const k = price / 1000;
    return `$${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return `$${price}`;
}

export function InteractiveMap({
  cars,
  focusedCarId,
  comparedIds,
  onOpenDetail,
  onOpen3D,
  onToggleCompare,
}: InteractiveMapProps) {
  const [selectedCarId, setSelectedCarId] = useState<string>(
    focusedCarId || cars[0]?.id || '',
  );
  const [centerCity, setCenterCity] = useState<string>('Barchasi');
  const [radiusKm, setRadiusKm] = useState<number>(0); // 0 = All Uzbekistan
  const [zoom, setZoom] = useState<number>(focusedCarId ? 4.2 : 1.15);
  const [pan, setPan] = useState<{ x: number; y: number }>(() => {
    const targetCar = cars.find((c) => c.id === focusedCarId);
    if (targetCar) {
      const p = projectLatLng(targetCar.lat, targetCar.lng);
      return { x: MAP_W / 2 - p.x, y: MAP_H / 2 - p.y };
    }
    return { x: 0, y: 0 };
  });

  const dragRef = useRef<{
    dragging: boolean;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  }>({ dragging: false, startX: 0, startY: 0, origPanX: 0, origPanY: 0 });

  const activeHub = useMemo(
    () => UZ_CITIES.find((c) => c.name === centerCity) || null,
    [centerCity],
  );

  const visibleCars = useMemo(() => {
    if (!activeHub || radiusKm === 0) return cars;
    return cars.filter(
      (car) => haversineKm(activeHub.lat, activeHub.lng, car.lat, car.lng) <= radiusKm,
    );
  }, [cars, activeHub, radiusKm]);

  const selectedCar = useMemo(
    () => visibleCars.find((c) => c.id === selectedCarId) || visibleCars[0] || cars[0],
    [visibleCars, selectedCarId, cars],
  );

  const borderPath = useMemo(() => {
    return (
      UZ_BORDER_COORDS.map(([lat, lng], idx) => {
        const pt = projectLatLng(lat, lng);
        return `${idx === 0 ? 'M' : 'L'}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      }).join(' ') + ' Z'
    );
  }, []);

  const focusOnLatLng = (lat: number, lng: number, targetZoom: number) => {
    const pt = projectLatLng(lat, lng);
    setZoom(targetZoom);
    setPan({
      x: MAP_W / 2 - pt.x,
      y: MAP_H / 2 - pt.y,
    });
  };

  const resetView = () => {
    setCenterCity('Barchasi');
    setRadiusKm(0);
    setZoom(1.15);
    setPan({ x: 0, y: 0 });
  };

  const handleCitySelect = (cityName: string) => {
    setCenterCity(cityName);
    if (cityName === 'Barchasi') {
      setRadiusKm(0);
      setZoom(1.15);
      setPan({ x: 0, y: 0 });
      return;
    }
    const city = UZ_CITIES.find((c) => c.name === cityName);
    if (city) {
      if (radiusKm === 0) setRadiusKm(100);
      focusOnLatLng(city.lat, city.lng, city.name === 'Toshkent' ? 5.2 : 3.2);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if ((e.target as HTMLElement).closest('[data-pin]')) return;
    dragRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current.dragging) return;
    const dx = (e.clientX - dragRef.current.startX) / zoom;
    const dy = (e.clientY - dragRef.current.startY) / zoom;
    setPan({
      x: Math.max(-450, Math.min(450, dragRef.current.origPanX + dx)),
      y: Math.max(-320, Math.min(320, dragRef.current.origPanY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragRef.current.dragging = false;
  };

  // Approximate km-to-SVG-px conversion at Uzbekistan latitude (~40.5 deg)
  const pxPerKm = MAP_W / ((LNG_MAX - LNG_MIN) * 85);
  const tashkentHub = projectLatLng(41.2995, 69.2401);

  return (
    <section aria-label="Interaktiv xarita" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header & Geographic Filters */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111315]">
            Interaktiv xarita bo'yicha qidiruv
          </h1>
          <p className="text-sm text-[#5A616A] mt-1">
            Hudud va radiusni tanlang yoki narx belgilarini bosib avtomobillarni ko'ring.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Shaharni tanlash"
            value={centerCity}
            onChange={(e) => handleCitySelect(e.target.value)}
            className="px-3 py-2 text-sm font-medium bg-white border border-zinc-200 rounded-lg text-[#111315] focus:outline-2 focus:outline-[#1D4ED8] cursor-pointer"
          >
            <option value="Barchasi">Butun O'zbekiston</option>
            {UZ_CITIES.map((city) => (
              <option key={city.name} value={city.name}>
                {city.name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg">
            {[
              { label: 'Barchasi', val: 0 },
              { label: '25 km', val: 25 },
              { label: '100 km', val: 100 },
              { label: '250 km', val: 250 },
            ].map((opt) => (
              <button
                key={opt.val}
                type="button"
                disabled={centerCity === 'Barchasi' && opt.val > 0}
                onClick={() => setRadiusKm(opt.val)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  radiusKm === opt.val
                    ? 'bg-white text-[#111315] shadow-sm'
                    : 'text-[#5A616A] hover:text-[#111315]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Split Map + Synchronized Listing Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Map Canvas (8 cols on desktop) */}
        <div className="lg:col-span-8 relative bg-[#EEF2F6] border border-zinc-200 rounded-2xl overflow-hidden min-h-[420px] sm:min-h-[540px]">
          <svg
            viewBox={`0 0 ${MAP_W} ${MAP_H}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onWheel={(e) => {
              e.preventDefault();
              const delta = e.deltaY < 0 ? 0.35 : -0.35;
              setZoom((z) => Math.max(1.0, Math.min(8.0, Number((z + delta).toFixed(2)))));
            }}
            className="w-full h-full touch-none select-none cursor-grab active:cursor-grabbing"
          >
            {/* Subtle coordinate grid */}
            <defs>
              <pattern id="mapGrid" width="50" height="50" patternUnits="userSpaceOnUse">
                <path
                  d="M 50 0 L 0 0 0 50"
                  fill="none"
                  stroke="#CBD5E1"
                  strokeWidth="0.5"
                  strokeOpacity="0.45"
                />
              </pattern>
            </defs>
            <rect width={MAP_W} height={MAP_H} fill="url(#mapGrid)" />

            <g
              transform={`translate(${MAP_W / 2}, ${MAP_H / 2}) scale(${zoom}) translate(${
                -MAP_W / 2 + pan.x
              }, ${-MAP_H / 2 + pan.y})`}
            >
              {/* Uzbekistan territory polygon */}
              <path
                d={borderPath}
                fill="#FFFFFF"
                stroke="#94A3B8"
                strokeWidth={1.6 / zoom}
                strokeLinejoin="round"
              />

              {/* Major Highways */}
              {HIGHWAY_LINES.map((line, i) => {
                const d = line
                  .map(([lat, lng], idx) => {
                    const p = projectLatLng(lat, lng);
                    return `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                  })
                  .join(' ');
                return (
                  <path
                    key={i}
                    d={d}
                    fill="none"
                    stroke="#CBD5E1"
                    strokeWidth={2.2 / zoom}
                    strokeDasharray={`${5 / zoom} ${3 / zoom}`}
                  />
                );
              })}

              {/* Tashkent detailed district ring roads when zoomed in */}
              {zoom >= 3.2 && (
                <g opacity={Math.min(1, (zoom - 3.0) / 1.5)}>
                  <circle
                    cx={tashkentHub.x}
                    cy={tashkentHub.y}
                    r={12}
                    fill="none"
                    stroke="#94A3B8"
                    strokeWidth={0.8 / zoom}
                    strokeDasharray={`${2 / zoom} ${2 / zoom}`}
                  />
                  <circle
                    cx={tashkentHub.x}
                    cy={tashkentHub.y}
                    r={6}
                    fill="none"
                    stroke="#CBD5E1"
                    strokeWidth={0.6 / zoom}
                  />
                  <line
                    x1={tashkentHub.x - 15}
                    y1={tashkentHub.y}
                    x2={tashkentHub.x + 15}
                    y2={tashkentHub.y}
                    stroke="#CBD5E1"
                    strokeWidth={0.6 / zoom}
                  />
                  <line
                    x1={tashkentHub.x}
                    y1={tashkentHub.y - 15}
                    x2={tashkentHub.x}
                    y2={tashkentHub.y + 15}
                    stroke="#CBD5E1"
                    strokeWidth={0.6 / zoom}
                  />
                </g>
              )}

              {/* Active Radius Circle */}
              {activeHub && radiusKm > 0 && (
                <circle
                  cx={projectLatLng(activeHub.lat, activeHub.lng).x}
                  cy={projectLatLng(activeHub.lat, activeHub.lng).y}
                  r={radiusKm * pxPerKm}
                  fill="#1D4ED8"
                  fillOpacity={0.08}
                  stroke="#1D4ED8"
                  strokeWidth={1.5 / zoom}
                  strokeDasharray={`${4 / zoom} ${3 / zoom}`}
                />
              )}

              {/* City Nodes & Labels */}
              {UZ_CITIES.map((city) => {
                const pt = projectLatLng(city.lat, city.lng);
                const isSelectedCity = centerCity === city.name;
                return (
                  <g
                    key={city.name}
                    onClick={() => handleCitySelect(city.name)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={(isSelectedCity ? 5 : 3.2) / zoom}
                      fill={isSelectedCity ? '#1D4ED8' : '#64748B'}
                    />
                    <text
                      x={pt.x}
                      y={pt.y - 7 / zoom}
                      textAnchor="middle"
                      fontSize={10.5 / zoom}
                      fontWeight={isSelectedCity ? 700 : 500}
                      fill={isSelectedCity ? '#1D4ED8' : '#475569'}
                      style={{ pointerEvents: 'none', fontFamily: 'DM Sans, sans-serif' }}
                    >
                      {city.name}
                    </text>
                  </g>
                );
              })}

              {/* Car Price Pins */}
              {visibleCars.map((car) => {
                const pt = projectLatLng(car.lat, car.lng);
                const isSelected = selectedCar?.id === car.id;
                const scaleInv = 1 / zoom;
                const label = formatCompactPrice(car.price);
                const boxW = Math.max(46, label.length * 7.5 + 14);
                const boxH = 22;

                return (
                  <g
                    key={car.id}
                    data-pin="true"
                    transform={`translate(${pt.x}, ${pt.y}) scale(${scaleInv})`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCarId(car.id);
                    }}
                    className="cursor-pointer"
                  >
                    {/* Pin pointer triangle */}
                    <polygon
                      points="-5,-3 5,-3 0,4"
                      fill={isSelected ? '#1D4ED8' : '#111315'}
                    />
                    {/* Price pill box */}
                    <rect
                      x={-boxW / 2}
                      y={-boxH - 2}
                      width={boxW}
                      height={boxH}
                      rx={6}
                      fill={isSelected ? '#1D4ED8' : '#111315'}
                      stroke="#FFFFFF"
                      strokeWidth={1.5}
                    />
                    <text
                      x={0}
                      y={-8}
                      textAnchor="middle"
                      fontSize={11}
                      fontWeight={600}
                      fill="#FFFFFF"
                      style={{ fontFamily: 'JetBrains Mono, monospace' }}
                    >
                      {label}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>

          {/* Top-Left Map Count Info */}
          <div className="absolute top-3 left-3 bg-white/95 border border-zinc-200 rounded-lg px-3 py-1.5 text-xs font-medium text-[#111315] shadow-sm">
            Xaritada <span className="font-mono tabular-nums font-semibold">{visibleCars.length}</span> ta avtomobil
          </div>

          {/* Top-Right Quick Presets */}
          <div className="absolute top-3 right-3 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleCitySelect('Toshkent')}
              className="px-2.5 py-1.5 bg-white/95 border border-zinc-200 rounded-lg text-xs font-medium text-[#111315] hover:bg-zinc-50 shadow-sm cursor-pointer"
            >
              Toshkent
            </button>
            <button
              type="button"
              onClick={resetView}
              className="px-2.5 py-1.5 bg-white/95 border border-zinc-200 rounded-lg text-xs font-medium text-[#111315] hover:bg-zinc-50 shadow-sm flex items-center gap-1 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Umumiy</span>
            </button>
          </div>

          {/* Bottom-Right Zoom Controls */}
          <div className="absolute bottom-3 right-3 flex flex-col bg-white border border-zinc-200 rounded-lg overflow-hidden shadow-sm">
            <button
              type="button"
              aria-label="Yaqinlashtirish"
              onClick={() => setZoom((z) => Math.min(8, Number((z + 0.5).toFixed(2))))}
              className="p-2 hover:bg-zinc-100 text-[#111315] border-b border-zinc-200 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Uzoqlashtirish"
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(2))))}
              className="p-2 hover:bg-zinc-100 text-[#111315] border-b border-zinc-200 cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Tanlangan avtomobilga qaratish"
              onClick={() => {
                if (selectedCar) focusOnLatLng(selectedCar.lat, selectedCar.lng, 4.2);
              }}
              className="p-2 hover:bg-zinc-100 text-[#1D4ED8] cursor-pointer"
            >
              <LocateFixed className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Synchronized Side Panel (4 cols on desktop) */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          {selectedCar ? (
            <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-zinc-100 relative">
                <CarImage
                  src={selectedCar.images[0]}
                  alt={selectedCar.title}
                  fallbackTitle={selectedCar.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5">
                <div className="flex items-center gap-1.5 text-xs text-[#5A616A] mb-1">
                  <MapPin className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  <span>
                    {selectedCar.city}, {selectedCar.district}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-[#111315]">{selectedCar.title}</h2>
                <div className="flex items-center gap-1.5 text-xs text-[#5A616A] mt-1">
                  <span className="font-mono tabular-nums">{selectedCar.year}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{formatMileage(selectedCar.mileage)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedCar.engineSpec}</span>
                </div>

                <div className="mt-4 pt-3 border-t border-zinc-100 flex items-baseline justify-between">
                  <span className="font-mono text-xl font-bold tabular-nums text-[#111315]">
                    {formatPriceUsd(selectedCar.price)}
                  </span>
                  <span className="text-xs text-[#5A616A]">{selectedCar.sellerType}</span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenDetail(selectedCar)}
                    className="py-2.5 px-3 text-xs font-medium text-white bg-[#111315] hover:bg-[#1D4ED8] rounded-lg transition-colors cursor-pointer"
                  >
                    Sotib olish / Batafsil
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpen3D(selectedCar)}
                    className="py-2.5 px-3 text-xs font-medium text-[#111315] border border-zinc-200 hover:bg-zinc-50 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Box className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    <span>3D Ko'rish</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleCompare(selectedCar.id)}
                  className={`mt-2 w-full py-2 px-3 text-xs font-medium border rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    comparedIds.includes(selectedCar.id)
                      ? 'bg-[#1D4ED8]/10 border-[#1D4ED8] text-[#1D4ED8]'
                      : 'border-zinc-200 text-[#5A616A] hover:text-[#111315] hover:bg-zinc-50'
                  }`}
                >
                  <GitCompareArrows className="w-3.5 h-3.5" />
                  <span>
                    {comparedIds.includes(selectedCar.id)
                      ? 'Taqqoslash ro\'yxatida'
                      : "Taqqoslashga qo'shish"}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-zinc-200 rounded-2xl p-6 text-center text-sm text-[#5A616A]">
              Tanlangan radiusda avtomobillar topilmadi. Radiusni kengaytiring.
            </div>
          )}

          {/* Compact List of Visible Cars on Map */}
          <div className="bg-white border border-zinc-200 rounded-2xl p-4 flex-1 max-h-[260px] overflow-y-auto space-y-2">
            <div className="text-xs font-semibold text-[#5A616A] mb-2">
              Hududdagi e'lonlar ({visibleCars.length})
            </div>
            {visibleCars.map((car) => {
              const active = selectedCar?.id === car.id;
              return (
                <button
                  key={car.id}
                  type="button"
                  onClick={() => {
                    setSelectedCarId(car.id);
                    focusOnLatLng(car.lat, car.lng, Math.max(zoom, 3.2));
                  }}
                  className={`w-full text-left p-2.5 rounded-lg border transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                    active
                      ? 'border-[#1D4ED8] bg-[#1D4ED8]/5'
                      : 'border-zinc-100 hover:border-zinc-200 hover:bg-zinc-50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#111315] truncate">
                      {car.title}
                    </div>
                    <div className="text-[11px] text-[#5A616A] truncate">
                      {car.city} · {car.year}
                    </div>
                  </div>
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#111315] shrink-0">
                    {formatPriceUsd(car.price)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
