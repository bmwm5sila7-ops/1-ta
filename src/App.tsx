import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Box,
  CheckCircle2,
  GitCompareArrows,
  MapPin,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  ActiveTab,
  BodyType,
  CarListing,
  FuelType,
  PurchaseOrder,
} from './types/car';
import { HERO_IMAGE, INITIAL_CARS, UZ_CITIES } from './data/cars';
import { Header } from './components/Header';
import { CarCard } from './components/CarCard';
import { CarImage } from './components/CarImage';
import { ThreeShowroom } from './components/ThreeShowroom';
import { InteractiveMap } from './components/InteractiveMap';
import { CompareView } from './components/CompareView';
import { CarDetailModal } from './components/CarDetailModal';
import { SellCarModal } from './components/SellCarModal';

const STORAGE_USER_CARS_KEY = 'avtomaydon_user_cars_v1';
const STORAGE_COMPARE_KEY = 'avtomaydon_compare_v1';

const BODY_TYPES: ('Barchasi' | BodyType)[] = [
  'Barchasi',
  'Sedan',
  'Krossover',
  'SUV',
  'Elektromobil',
  'Kupe',
];

export default function App() {
  const [userCars, setUserCars] = useState<CarListing[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_USER_CARS_KEY);
      return raw ? (JSON.parse(raw) as CarListing[]) : [];
    } catch {
      return [];
    }
  });

  const allCars = useMemo(() => [...userCars, ...INITIAL_CARS], [userCars]);

  const [activeTab, setActiveTab] = useState<ActiveTab>('catalog');
  const [comparedIds, setComparedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_COMPARE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : ['car-1', 'car-3'];
    } catch {
      return ['car-1', 'car-3'];
    }
  });

  // Catalog Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBody, setSelectedBody] = useState<'Barchasi' | BodyType>('Barchasi');
  const [selectedCity, setSelectedCity] = useState<string>('Barchasi');
  const [selectedFuel, setSelectedFuel] = useState<'Barchasi' | FuelType>('Barchasi');
  const [maxPrice, setMaxPrice] = useState<number>(200000);
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc' | 'mileage_asc'>('newest');
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);

  // Active Selections & Modals
  const [detailCar, setDetailCar] = useState<CarListing | null>(null);
  const [showSellModal, setShowSellModal] = useState(false);
  const [threeDCarId, setThreeDCarId] = useState<string>(INITIAL_CARS[0].id);
  const [mapFocusCarId, setMapFocusCarId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_USER_CARS_KEY, JSON.stringify(userCars));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [userCars]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_COMPARE_KEY, JSON.stringify(comparedIds));
    } catch {
      // Ignore storage errors
    }
  }, [comparedIds]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? null : cur));
    }, 4000);
  };

  const filteredCars = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allCars.filter((car) => {
      if (selectedBody !== 'Barchasi' && car.bodyType !== selectedBody) return false;
      if (selectedCity !== 'Barchasi' && car.city !== selectedCity) return false;
      if (selectedFuel !== 'Barchasi' && car.fuelType !== selectedFuel) return false;
      if (car.price > maxPrice) return false;
      if (q) {
        const hay = `${car.title} ${car.brand} ${car.model} ${car.city} ${car.district}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price_asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price_desc') return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'mileage_asc') return [...list].sort((a, b) => a.mileage - b.mileage);
    return list;
  }, [allCars, searchQuery, selectedBody, selectedCity, selectedFuel, maxPrice, sortBy]);

  const comparedCars = useMemo(
    () => comparedIds.map((id) => allCars.find((c) => c.id === id)).filter(Boolean) as CarListing[],
    [comparedIds, allCars],
  );

  const selected3DCar = useMemo(
    () => allCars.find((c) => c.id === threeDCarId) || allCars[0],
    [allCars, threeDCarId],
  );

  const handleToggleCompare = (carId: string) => {
    setComparedIds((prev) => {
      if (prev.includes(carId)) {
        return prev.filter((id) => id !== carId);
      }
      if (prev.length >= 4) {
        showToast("Taqqoslash uchun ko'pi bilan 4 ta avtomobil tanlash mumkin.");
        return prev;
      }
      showToast("Avtomobil taqqoslash ro'yxatiga qo'shildi.");
      return [...prev, carId];
    });
  };

  const handleOpen3D = (car: CarListing) => {
    setThreeDCarId(car.id);
    setActiveTab('3d');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenMap = (car: CarListing) => {
    setMapFocusCarId(car.id);
    setActiveTab('map');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePublishCar = (newCar: CarListing) => {
    setUserCars((prev) => [newCar, ...prev]);
    setShowSellModal(false);
    setActiveTab('catalog');
    showToast(`"${newCar.title}" e'loningiz muvaffaqiyatli joylandi.`);
  };

  const handlePurchaseConfirmed = (order: PurchaseOrder) => {
    showToast(`Buyurtma #${order.orderId} qabul qilindi.`);
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedBody('Barchasi');
    setSelectedCity('Barchasi');
    setSelectedFuel('Barchasi');
    setMaxPrice(200000);
    setSortBy('newest');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-[#111315]">
      <Header
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        compareCount={comparedCars.length}
        onOpenSellModal={() => setShowSellModal(true)}
      />

      {/* Non-intrusive confirmation toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed top-20 right-4 z-50 bg-[#111315] text-white text-xs sm:text-sm font-medium px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 border border-zinc-700"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Yopish"
            className="ml-1 text-zinc-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <main className="flex-1">
        {activeTab === 'catalog' && (
          <>
            {/* Storefront Hero Section */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8">
              <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-center">
                  <div className="text-xs font-medium text-[#5A616A] mb-3">
                    O'zbekiston bo'ylab ishonchli avtomobil savdosi
                  </div>
                  <h1
                    className="font-bold tracking-tight text-[#111315] leading-[1.12] max-w-xl"
                    style={{
                      fontSize: 'clamp(2rem, 3.6vw, 3.15rem)',
                      textWrap: 'balance',
                    }}
                  >
                    Avtomobilni oson sotib oling va soting
                  </h1>
                  <p className="text-sm sm:text-base text-[#5A616A] leading-relaxed mt-4 max-w-lg">
                    Rasmlar yuklab e'lon joylashtiring, bozor narxlarini yonma-yon taqqoslang, har bir kuzovni 3D studiyada aylantiring va interaktiv xaritadan eng yaqin taklifni toping.
                  </p>

                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <a
                      href="#katalog-royxat"
                      className="px-5 py-3 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      <span>Katalogni ko'rish</span>
                      <ArrowRight className="w-4 h-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => setShowSellModal(true)}
                      className="px-5 py-3 text-sm font-semibold text-[#111315] bg-zinc-100 hover:bg-zinc-200 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Avtomobil sotish
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-6 min-h-[240px] sm:min-h-[340px] lg:min-h-[420px] bg-zinc-100">
                  <CarImage
                    src={HERO_IMAGE}
                    alt="AvtoMaydon zamonaviy avtosalon ko'rinishi"
                    fallbackTitle="AvtoMaydon Showroom"
                    className="w-full h-full lg:h-full object-cover"
                  />
                </div>
              </div>

              {/* Full-width 4-column summary strip directly below hero */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
                <div className="bg-white border border-zinc-200 rounded-xl p-4">
                  <div className="text-xs text-[#5A616A]">Faol e'lonlar</div>
                  <div className="font-mono text-xl font-bold tabular-nums text-[#111315] mt-1">
                    {allCars.length} ta
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('3d')}
                  className="bg-white border border-zinc-200 hover:border-[#1D4ED8] rounded-xl p-4 text-left transition-colors cursor-pointer"
                >
                  <div className="text-xs text-[#5A616A] flex items-center justify-between">
                    <span>3D Avtosalon</span>
                    <Box className="w-4 h-4 text-[#1D4ED8]" />
                  </div>
                  <div className="text-sm font-semibold text-[#111315] mt-1.5">
                    360° Kuzov va rang ko'rinishi
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('map')}
                  className="bg-white border border-zinc-200 hover:border-[#1D4ED8] rounded-xl p-4 text-left transition-colors cursor-pointer"
                >
                  <div className="text-xs text-[#5A616A] flex items-center justify-between">
                    <span>Interaktiv xarita</span>
                    <MapPin className="w-4 h-4 text-[#1D4ED8]" />
                  </div>
                  <div className="text-sm font-semibold text-[#111315] mt-1.5">
                    {UZ_CITIES.length} ta shahar bo'yicha qidiruv
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('compare')}
                  className="bg-white border border-zinc-200 hover:border-[#1D4ED8] rounded-xl p-4 text-left transition-colors cursor-pointer"
                >
                  <div className="text-xs text-[#5A616A] flex items-center justify-between">
                    <span>Narx taqqoslash</span>
                    <GitCompareArrows className="w-4 h-4 text-[#1D4ED8]" />
                  </div>
                  <div className="text-sm font-semibold text-[#111315] mt-1.5">
                    {comparedCars.length} ta mashina tanlangan
                  </div>
                </button>
              </div>
            </section>

            {/* Filter & Catalog Grid Section */}
            <section id="katalog-royxat" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
              <div className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5 mb-6 space-y-4">
                {/* Search & Mobile Filter Toggle */}
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#5A616A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Marka, model yoki shahar bo'yicha qidirish..."
                      className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#F8F9FA] border border-zinc-200 rounded-xl focus:outline-2 focus:outline-[#1D4ED8]"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      aria-label="Saralash"
                      value={sortBy}
                      onChange={(e) =>
                        setSortBy(e.target.value as 'newest' | 'price_asc' | 'price_desc' | 'mileage_asc')
                      }
                      className="px-3.5 py-2.5 text-sm font-medium bg-[#F8F9FA] border border-zinc-200 rounded-xl text-[#111315] focus:outline-2 focus:outline-[#1D4ED8] cursor-pointer"
                    >
                      <option value="newest">Yangi e'lonlar</option>
                      <option value="price_asc">Avval arzonlari</option>
                      <option value="price_desc">Avval qimmatlari</option>
                      <option value="mileage_asc">Kam yurganlari</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => setShowFiltersMobile((prev) => !prev)}
                      className="sm:hidden px-3.5 py-2.5 text-sm font-medium bg-zinc-100 rounded-xl flex items-center gap-1.5 cursor-pointer"
                    >
                      <SlidersHorizontal className="w-4 h-4" />
                      <span>Filtr</span>
                    </button>
                  </div>
                </div>

                {/* Body Type Segmented Filter + Dropdowns */}
                <div className={`${showFiltersMobile ? 'flex' : 'hidden sm:flex'} flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1`}>
                  <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-xl overflow-x-auto">
                    {BODY_TYPES.map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setSelectedBody(type)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          selectedBody === type
                            ? 'bg-white text-[#111315] shadow-sm'
                            : 'text-[#5A616A] hover:text-[#111315]'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <select
                      aria-label="Shahar filtri"
                      value={selectedCity}
                      onChange={(e) => setSelectedCity(e.target.value)}
                      className="px-3 py-2 text-xs font-medium bg-white border border-zinc-200 rounded-lg text-[#111315] cursor-pointer"
                    >
                      <option value="Barchasi">Barcha shaharlar</option>
                      {UZ_CITIES.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label="Yoqilg'i turi"
                      value={selectedFuel}
                      onChange={(e) => setSelectedFuel(e.target.value as 'Barchasi' | FuelType)}
                      className="px-3 py-2 text-xs font-medium bg-white border border-zinc-200 rounded-lg text-[#111315] cursor-pointer"
                    >
                      <option value="Barchasi">Barcha yoqilg'i</option>
                      <option value="Benzin">Benzin</option>
                      <option value="Elektr">Elektr</option>
                      <option value="Gibrid">Gibrid</option>
                      <option value="Gaz-Benzin">Gaz-Benzin</option>
                    </select>

                    <select
                      aria-label="Maksimal narx"
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(Number(e.target.value))}
                      className="px-3 py-2 text-xs font-medium bg-white border border-zinc-200 rounded-lg text-[#111315] font-mono cursor-pointer"
                    >
                      <option value={200000}>Narx: Barchasi</option>
                      <option value={35000}>$35,000 gacha</option>
                      <option value={50000}>$50,000 gacha</option>
                      <option value={100000}>$100,000 gacha</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Listings Count Header */}
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-[#111315]">
                  Avtomobillar katalogi{' '}
                  <span className="font-mono text-sm font-normal text-[#5A616A] tabular-nums">
                    ({filteredCars.length})
                  </span>
                </h2>
                {(searchQuery ||
                  selectedBody !== 'Barchasi' ||
                  selectedCity !== 'Barchasi' ||
                  selectedFuel !== 'Barchasi' ||
                  maxPrice < 200000) && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    Filtrlarni tozalash
                  </button>
                )}
              </div>

              {/* 3-Column Responsive Grid */}
              {filteredCars.length === 0 ? (
                <div className="bg-white border border-zinc-200 rounded-2xl p-12 text-center">
                  <p className="text-base font-semibold text-[#111315]">
                    Mos keluvchi avtomobil topilmadi
                  </p>
                  <p className="text-sm text-[#5A616A] mt-1 mb-4">
                    Qidiruv so'rovini o'zgartiring yoki filtrlarni bekor qiling.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-4 py-2 text-sm font-medium text-white bg-[#111315] rounded-lg cursor-pointer"
                  >
                    Barchasini ko'rsatish
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredCars.map((car) => (
                    <CarCard
                      key={car.id}
                      car={car}
                      isCompared={comparedIds.includes(car.id)}
                      onOpenDetail={setDetailCar}
                      onToggleCompare={handleToggleCompare}
                      onOpen3D={handleOpen3D}
                      onOpenMap={handleOpenMap}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {activeTab === 'map' && (
          <InteractiveMap
            cars={allCars}
            focusedCarId={mapFocusCarId}
            comparedIds={comparedIds}
            onOpenDetail={setDetailCar}
            onOpen3D={handleOpen3D}
            onToggleCompare={handleToggleCompare}
          />
        )}

        {activeTab === '3d' && (
          <ThreeShowroom
            cars={allCars}
            selectedCar={selected3DCar}
            onSelectCar={(car) => setThreeDCarId(car.id)}
            onOpenDetail={setDetailCar}
          />
        )}

        {activeTab === 'compare' && (
          <CompareView
            allCars={allCars}
            comparedCars={comparedCars}
            onToggleCompare={handleToggleCompare}
            onOpenDetail={setDetailCar}
            onOpen3D={handleOpen3D}
          />
        )}
      </main>

      {/* Compact Sticky Comparison Bar when on Catalog */}
      {activeTab === 'catalog' && comparedCars.length > 0 && (
        <div className="sticky bottom-3 z-30 mx-auto px-4 max-w-lg w-full">
          <div className="bg-[#111315] text-white rounded-xl px-4 py-2.5 shadow-xl border border-zinc-800 flex items-center justify-between gap-4">
            <div className="text-xs sm:text-sm truncate">
              <span className="font-mono font-semibold tabular-nums">{comparedCars.length}</span> ta avtomobil taqqoslashda
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveTab('compare');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-3.5 py-1.5 text-xs font-semibold bg-[#1D4ED8] hover:bg-[#2563EB] text-white rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Taqqoslashga o'tish
            </button>
          </div>
        </div>
      )}

      {/* Minimalist Footer */}
      <footer className="bg-white border-t border-zinc-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5A616A]">
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-sm text-[#111315]">AvtoMaydon</span>
            <span aria-hidden="true">·</span>
            <span>© 2026 Barcha huquqlar himoyalangan</span>
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setActiveTab('catalog')}
              className="hover:text-[#111315] cursor-pointer"
            >
              Katalog
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('map')}
              className="hover:text-[#111315] cursor-pointer"
            >
              Xarita
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('3d')}
              className="hover:text-[#111315] cursor-pointer"
            >
              3D Ko'rinish
            </button>
            <button
              type="button"
              onClick={() => setShowSellModal(true)}
              className="hover:text-[#111315] cursor-pointer"
            >
              E'lon joylash
            </button>
          </div>
        </div>
      </footer>

      {/* Car Detail & Purchase Modal */}
      {detailCar && (
        <CarDetailModal
          car={detailCar}
          isCompared={comparedIds.includes(detailCar.id)}
          onClose={() => setDetailCar(null)}
          onToggleCompare={handleToggleCompare}
          onOpen3D={handleOpen3D}
          onOpenMap={handleOpenMap}
          onPurchaseConfirmed={handlePurchaseConfirmed}
        />
      )}

      {/* Sell Car & Upload Images Modal */}
      {showSellModal && (
        <SellCarModal
          onClose={() => setShowSellModal(false)}
          onPublishCar={handlePublishCar}
        />
      )}
    </div>
  );
}
