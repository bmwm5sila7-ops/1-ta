import { useState } from 'react';
import { ImagePlus, MapPin, Trash2, Upload, X } from 'lucide-react';
import {
  BodyType,
  CarListing,
  FuelType,
  TransmissionType,
} from '../types/car';
import { PAINT_FINISHES, UZ_CITIES } from '../data/cars';
import { compressImageFile } from '../utils/imageHelper';

interface SellCarModalProps {
  onClose: () => void;
  onPublishCar: (newCar: CarListing) => void;
}

const LNG_MIN = 55.8;
const LNG_MAX = 73.6;
const LAT_MIN = 37.0;
const LAT_MAX = 45.7;

export function SellCarModal({ onClose, onPublishCar }: SellCarModalProps) {
  const [brand, setBrand] = useState('Chevrolet');
  const [model, setModel] = useState('');
  const [year, setYear] = useState(2024);
  const [price, setPrice] = useState('');
  const [mileage, setMileage] = useState('0');
  const [bodyType, setBodyType] = useState<BodyType>('Sedan');
  const [fuelType, setFuelType] = useState<FuelType>('Benzin');
  const [transmission, setTransmission] = useState<TransmissionType>('Avtomat');
  const [powerHp, setPowerHp] = useState('180');
  const [engineSpec, setEngineSpec] = useState('1.5L Turbo');
  const [colorHex, setColorHex] = useState(PAINT_FINISHES[0].hex);
  const [city, setCity] = useState(UZ_CITIES[0].name);
  const [district, setDistrict] = useState(UZ_CITIES[0].districts[0]);
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: UZ_CITIES[0].lat,
    lng: UZ_CITIES[0].lng,
  });
  const [sellerName, setSellerName] = useState('');
  const [sellerPhone, setSellerPhone] = useState('+998 ');
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const selectedCityObj = UZ_CITIES.find((c) => c.name === city) || UZ_CITIES[0];

  const handleCityChange = (newCity: string) => {
    setCity(newCity);
    const found = UZ_CITIES.find((c) => c.name === newCity);
    if (found) {
      setDistrict(found.districts[0] || 'Markaz');
      setCoords({ lat: found.lat, lng: found.lng });
    }
  };

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setErrorMsg('');
    try {
      const remaining = 6 - images.length;
      const toProcess = Array.from(files).slice(0, remaining);
      const compressed = await Promise.all(toProcess.map((f) => compressImageFile(f)));
      setImages((prev) => [...prev, ...compressed]);
    } catch {
      setErrorMsg('Ayrim rasmlarni yuklashda xatolik yuz berdi. JPG yoki PNG tanlang.');
    } finally {
      setUploading(false);
    }
  };

  const handleMiniMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;
    const lng = LNG_MIN + relX * (LNG_MAX - LNG_MIN);
    const lat = LAT_MAX - relY * (LAT_MAX - LAT_MIN);
    setCoords({
      lat: Number(lat.toFixed(4)),
      lng: Number(lng.toFixed(4)),
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(price);
    if (!brand.trim() || !model.trim() || !numericPrice || numericPrice <= 0) {
      setErrorMsg("Iltimos, marka, model va to'g'ri narxni kiriting.");
      return;
    }

    const paintObj = PAINT_FINISHES.find((p) => p.hex === colorHex) || PAINT_FINISHES[0];
    const fallbackImg =
      bodyType === 'Elektromobil'
        ? '/src/assets/images/car_byd_ev_suv_1796038065954.jpg'
        : bodyType === 'SUV' || bodyType === 'Krossover'
        ? '/src/assets/images/car_luxury_suv_1796038066573.jpg'
        : bodyType === 'Kupe'
        ? '/src/assets/images/car_sport_coupe_1796038066785.jpg'
        : '/src/assets/images/car_malibu_pearl_1796038065409.jpg';

    const newCar: CarListing = {
      id: 'user-' + Date.now(),
      brand: brand.trim(),
      model: model.trim(),
      title: `${brand.trim()} ${model.trim()}`,
      year: Number(year) || 2024,
      price: numericPrice,
      marketAvgPrice: Math.round(numericPrice * 1.04),
      mileage: Math.max(0, Number(mileage) || 0),
      bodyType,
      fuelType,
      transmission,
      powerHp: Math.max(60, Number(powerHp) || 150),
      engineSpec: engineSpec.trim() || '1.5L',
      colorName: paintObj.name,
      colorHex: paintObj.hex,
      city,
      district,
      lat: coords.lat,
      lng: coords.lng,
      images: images.length > 0 ? images : [fallbackImg],
      description:
        description.trim() ||
        `${year}-yilgi ${brand} ${model}. Yaxshi holatda, ko'rikdan o'tishga tayyor.`,
      features: [transmission, fuelType, `${city} ro'yxatida`],
      sellerName: sellerName.trim() || 'Shaxsiy sotuvchi',
      sellerPhone: sellerPhone.trim() || '+998 90 000 00 00',
      sellerType: 'Shaxsiy',
      postedDate: 'Hozirgina',
      condition: Number(mileage) === 0 ? 'Yangi' : 'Ideal',
      isUserAdded: true,
    };

    onPublishCar(newCar);
  };

  const pinX = ((coords.lng - LNG_MIN) / (LNG_MAX - LNG_MIN)) * 400;
  const pinY = ((LAT_MAX - coords.lat) / (LAT_MAX - LAT_MIN)) * 180;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Avtomobil sotish e'lonini joylash"
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full max-w-3xl rounded-2xl border border-zinc-200 overflow-hidden shadow-2xl my-auto max-h-[92vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-lg font-bold text-[#111315]">Avtomobil sotish — E'lon joylash</h2>
            <p className="text-xs text-[#5A616A] mt-0.5">
              Rasmlar yuklang, narxni kiriting va xaritada joylashuvni belgilang.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Yopish"
            className="p-2 text-[#5A616A] hover:text-[#111315] hover:bg-zinc-100 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-6">
          {/* 1. Multi-Image Upload Zone */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-semibold text-[#111315]">
                Avtomobil rasmlari (6 tagacha)
              </label>
              <span className="font-mono text-xs tabular-nums text-[#5A616A]">
                {images.length}/6 rasm
              </span>
            </div>

            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFilesSelected(e.dataTransfer.files);
              }}
              className="flex flex-col items-center justify-center border-2 border-dashed border-zinc-300 hover:border-[#1D4ED8] bg-zinc-50/70 hover:bg-[#1D4ED8]/5 rounded-xl p-5 text-center transition-colors cursor-pointer"
            >
              <Upload className="w-6 h-6 text-[#1D4ED8] mb-2" />
              <span className="text-sm font-medium text-[#111315]">
                {uploading ? 'Rasmlar tayyorlanmoqda...' : 'Rasmlarni tanlang yoki shu yerga tashlang'}
              </span>
              <span className="text-xs text-[#5A616A] mt-1">
                JPG, PNG, WEBP formatlari qo'llab-quvvatlanadi
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => handleFilesSelected(e.target.files)}
                className="hidden"
              />
            </label>

            {images.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 mt-3">
                {images.map((src, idx) => (
                  <div
                    key={idx}
                    className="relative aspect-[4/3] rounded-lg overflow-hidden border border-zinc-200 bg-zinc-100 group"
                  >
                    <img src={src} alt={`Yuklangan ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Rasmni o'chirish"
                      className="absolute top-1 right-1 p-1 bg-black/70 text-white rounded-md opacity-90 hover:bg-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                    {idx === 0 && (
                      <span className="absolute bottom-1 left-1 text-[10px] font-medium bg-black/70 text-white px-1.5 py-0.5 rounded">
                        Asosiy
                      </span>
                    )}
                  </div>
                ))}
                {images.length < 6 && (
                  <label className="aspect-[4/3] rounded-lg border border-dashed border-zinc-300 flex flex-col items-center justify-center text-zinc-500 hover:border-[#1D4ED8] hover:text-[#1D4ED8] cursor-pointer">
                    <ImagePlus className="w-5 h-5" />
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => handleFilesSelected(e.target.files)}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            )}
          </div>

          {/* 2. Core Vehicle Information */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5A616A] mb-1">Marka</label>
              <input
                type="text"
                required
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Chevrolet, BYD, Kia..."
                className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-2 focus:outline-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A616A] mb-1">Model</label>
              <input
                type="text"
                required
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="Malibu 2, Tracker, Song Plus..."
                className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-2 focus:outline-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A616A] mb-1">Narx (USD $)</label>
              <input
                type="number"
                required
                min={500}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="26500"
                className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg focus:outline-2 focus:outline-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A616A] mb-1">Yili va Masofa (km)</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={1990}
                  max={2027}
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg focus:outline-2 focus:outline-[#1D4ED8]"
                />
                <input
                  type="number"
                  min={0}
                  value={mileage}
                  onChange={(e) => setMileage(e.target.value)}
                  placeholder="km"
                  className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg focus:outline-2 focus:outline-[#1D4ED8]"
                />
              </div>
            </div>
          </div>

          {/* 3. Specs & 3D Body/Color */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#5A616A] mb-1">Kuzov turi (3D)</label>
              <select
                value={bodyType}
                onChange={(e) => setBodyType(e.target.value as BodyType)}
                className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-2 focus:outline-[#1D4ED8]"
              >
                <option value="Sedan">Sedan</option>
                <option value="Krossover">Krossover</option>
                <option value="SUV">SUV</option>
                <option value="Elektromobil">Elektromobil</option>
                <option value="Kupe">Kupe</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A616A] mb-1">Yoqilg'i</label>
              <select
                value={fuelType}
                onChange={(e) => setFuelType(e.target.value as FuelType)}
                className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-2 focus:outline-[#1D4ED8]"
              >
                <option value="Benzin">Benzin</option>
                <option value="Elektr">Elektr</option>
                <option value="Gibrid">Gibrid</option>
                <option value="Gaz-Benzin">Gaz-Benzin</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A616A] mb-1">Uzatmalar qutisi</label>
              <select
                value={transmission}
                onChange={(e) => setTransmission(e.target.value as TransmissionType)}
                className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-2 focus:outline-[#1D4ED8]"
              >
                <option value="Avtomat">Avtomat</option>
                <option value="Mexanika">Mexanika</option>
                <option value="Variator">Variator</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A616A] mb-1">Quvvat (o.k.)</label>
              <input
                type="number"
                min={50}
                value={powerHp}
                onChange={(e) => setPowerHp(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg focus:outline-2 focus:outline-[#1D4ED8]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <label className="block text-xs font-medium text-[#5A616A] mb-1">Dvigatel hajmi</label>
              <input
                type="text"
                value={engineSpec}
                onChange={(e) => setEngineSpec(e.target.value)}
                placeholder="2.0L Turbo yoki 75 kWh"
                className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-2 focus:outline-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A616A] mb-1.5">Kuzov rangi (3D model uchun)</label>
              <div className="flex items-center gap-2 flex-wrap">
                {PAINT_FINISHES.map((finish) => (
                  <button
                    key={finish.hex}
                    type="button"
                    title={finish.name}
                    onClick={() => setColorHex(finish.hex)}
                    className={`w-7 h-7 rounded-full border cursor-pointer transition-transform ${
                      colorHex === finish.hex
                        ? 'ring-2 ring-[#1D4ED8] ring-offset-2 scale-110 border-zinc-400'
                        : 'border-zinc-300'
                    }`}
                    style={{ backgroundColor: finish.hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* 4. Interactive Location Picker */}
          <div className="border-t border-zinc-200 pt-5 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-[#111315] flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#1D4ED8]" />
                Joylashuv (shahar tanlang yoki xaritadan belgilang)
              </label>
              <span className="font-mono text-xs tabular-nums text-[#5A616A]">
                {coords.lat.toFixed(3)}, {coords.lng.toFixed(3)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={city}
                onChange={(e) => handleCityChange(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-2 focus:outline-[#1D4ED8]"
              >
                {UZ_CITIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-2 focus:outline-[#1D4ED8]"
              >
                {selectedCityObj.districts.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-[#EEF2F6] overflow-hidden">
              <svg
                viewBox="0 0 400 180"
                onClick={handleMiniMapClick}
                className="w-full h-36 cursor-crosshair"
              >
                <rect width="400" height="180" fill="#EEF2F6" />
                {UZ_CITIES.map((c) => {
                  const cx = ((c.lng - LNG_MIN) / (LNG_MAX - LNG_MIN)) * 400;
                  const cy = ((LAT_MAX - c.lat) / (LAT_MAX - LAT_MIN)) * 180;
                  return (
                    <g key={c.name}>
                      <circle cx={cx} cy={cy} r={2.5} fill="#64748B" />
                      <text
                        x={cx}
                        y={cy - 5}
                        textAnchor="middle"
                        fontSize={8}
                        fill="#475569"
                        style={{ pointerEvents: 'none' }}
                      >
                        {c.name}
                      </text>
                    </g>
                  );
                })}
                <circle cx={pinX} cy={pinY} r={10} fill="#1D4ED8" fillOpacity={0.18} />
                <circle cx={pinX} cy={pinY} r={5} fill="#1D4ED8" stroke="#FFFFFF" strokeWidth={1.5} />
              </svg>
            </div>
          </div>

          {/* 5. Seller Contact & Description */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5A616A] mb-1">Sotuvchi ismi</label>
              <input
                type="text"
                value={sellerName}
                onChange={(e) => setSellerName(e.target.value)}
                placeholder="Ismingiz"
                className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-2 focus:outline-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A616A] mb-1">Telefon raqam</label>
              <input
                type="tel"
                required
                value={sellerPhone}
                onChange={(e) => setSellerPhone(e.target.value)}
                placeholder="+998 90 123 45 67"
                className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg focus:outline-2 focus:outline-[#1D4ED8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5A616A] mb-1">Qo'shimcha ma'lumot</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Avtomobil holati, kraskasi, qo'shimcha jihozlari haqida yozing..."
              className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-2 focus:outline-[#1D4ED8]"
            />
          </div>

          {errorMsg && (
            <div className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {errorMsg}
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-zinc-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-[#5A616A] hover:text-[#111315] rounded-lg cursor-pointer"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
            >
              E'lonni joylash
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
