export type BodyType = 'Sedan' | 'Krossover' | 'SUV' | 'Elektromobil' | 'Kupe';

export type FuelType = 'Benzin' | 'Elektr' | 'Gibrid' | 'Gaz-Benzin';

export type TransmissionType = 'Avtomat' | 'Mexanika' | 'Variator';

export type SellerType = 'Diler' | 'Shaxsiy';

export type ActiveTab = 'catalog' | 'map' | '3d' | 'compare';

export interface CarListing {
  id: string;
  brand: string;
  model: string;
  title: string;
  year: number;
  price: number;
  marketAvgPrice: number;
  mileage: number;
  bodyType: BodyType;
  fuelType: FuelType;
  transmission: TransmissionType;
  powerHp: number;
  engineSpec: string;
  colorName: string;
  colorHex: string;
  city: string;
  district: string;
  lat: number;
  lng: number;
  images: string[];
  description: string;
  features: string[];
  sellerName: string;
  sellerPhone: string;
  sellerType: SellerType;
  postedDate: string;
  condition: 'Yangi' | 'Ideal' | 'Yaxshi';
  isUserAdded?: boolean;
}

export interface CityHub {
  name: string;
  region: string;
  lat: number;
  lng: number;
  districts: string[];
}

export interface PurchaseOrder {
  orderId: string;
  carId: string;
  carTitle: string;
  price: number;
  buyerName: string;
  buyerPhone: string;
  paymentMethod: string;
  createdAt: string;
}

export interface PaintFinish {
  name: string;
  hex: string;
}
