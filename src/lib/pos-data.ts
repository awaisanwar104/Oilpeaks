/* Catalog + customers for the Quick POS terminal (mock). */

export type CatalogKind = "oil" | "filter" | "service" | "wash" | "accessory";

export type CatalogItem = {
  id: string;
  name: string;
  pack?: string;
  price: number;
  // Free-form since categories are user-defined now (e.g. "engine-oil",
  // "battery", "tyre"); the known CatalogKind values are just the ones with
  // a dedicated icon.
  kind: string;
  isService?: boolean;
  stock?: number;
};

export const CATEGORIES: { key: CatalogKind | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "oil", label: "Engine Oil" },
  { key: "filter", label: "Filters" },
  { key: "service", label: "Services" },
  { key: "wash", label: "Wash" },
  { key: "accessory", label: "Accessories" },
];

export const CATALOG: CatalogItem[] = [
  { id: "o1", name: "Shell Helix Ultra 5W-30", pack: "4L", price: 8500, kind: "oil" },
  { id: "o2", name: "ZIC X7 0W-40", pack: "4L", price: 7200, kind: "oil" },
  { id: "o3", name: "Total Quartz 5W-30", pack: "4L", price: 6800, kind: "oil" },
  { id: "o4", name: "Mobil 1 0W-20", pack: "4L", price: 9500, kind: "oil" },
  { id: "o5", name: "Caltex Havoline 10W-40", pack: "3L", price: 4200, kind: "oil" },
  { id: "f1", name: "Toyota Genuine Oil Filter", pack: "90915-YZZE1", price: 1200, kind: "filter" },
  { id: "f2", name: "K&N Air Filter 33-2304", pack: "Single", price: 3500, kind: "filter" },
  { id: "f3", name: "Honda Cabin Filter", pack: "Single", price: 1800, kind: "filter" },
  { id: "s1", name: "Oil Change Labour", price: 500, kind: "service", isService: true },
  { id: "s2", name: "Engine Flush", price: 900, kind: "service", isService: true },
  { id: "s3", name: "AC Gas Refill", price: 2500, kind: "service", isService: true },
  { id: "s4", name: "Tyre Rotation", price: 800, kind: "service", isService: true },
  { id: "s5", name: "Wheel Balancing", price: 1200, kind: "service", isService: true },
  { id: "w1", name: "Full Wash & Lube", price: 1500, kind: "wash", isService: true },
  { id: "w2", name: "Interior Detailing", price: 3500, kind: "wash", isService: true },
  { id: "w3", name: "Underbody Wash", price: 1000, kind: "wash", isService: true },
  { id: "a1", name: "Bosch Wiper Blade", pack: "Pair", price: 1500, kind: "accessory" },
  { id: "a2", name: "Coolant Top-up", pack: "1L", price: 700, kind: "accessory" },
];

export type PosCustomer = {
  id: string;
  name: string;
  mobile: string;
  plate: string;
  vehicle: string;
  lastService: string;
  khataBalance: number;
};

export const POS_CUSTOMERS: PosCustomer[] = [
  { id: "c1", name: "Abid Abdullah", mobile: "0320-5630222", plate: "LEA-2048", vehicle: "Toyota Corolla GLi", lastService: "Nov 19, 2026", khataBalance: 0 },
  { id: "c2", name: "Maj Tariq Malik", mobile: "0333-6841795", plate: "ICT-882", vehicle: "Honda Civic RS", lastService: "Sep 02, 2026", khataBalance: 8500 },
  { id: "c3", name: "Sohail Khan", mobile: "0305-4335668", plate: "KHI-4100", vehicle: "Suzuki Alto VXL", lastService: "Sep 27, 2026", khataBalance: 0 },
  { id: "c4", name: "Hamza Raza", mobile: "0321-4490182", plate: "LHR-9812", vehicle: "Kia Sportage AWD", lastService: "Jun 10, 2026", khataBalance: 19900 },
];
