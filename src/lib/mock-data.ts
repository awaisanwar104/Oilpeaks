/* Sample data for the Oilpeaks dashboard (no backend yet). */

export type ReminderStatus = "whatsapp" | "due-soon" | "overdue";

export type ScheduleRow = {
  id: string;
  customer: string;
  vehicle: string;
  service: string;
  plate: string;
  mobile: string;
  nextVisit: string;
  lastVisit: string;
  mileage: string;
  status: ReminderStatus;
  statusLabel: string;
  group?: "due-soon" | "new";
  isDueSoon?: boolean;
  isNew?: boolean;
};

export type Bay = {
  id: number;
  label: string;
  plate: string | null;
  job?: string;
  since?: string;
};

export type StockItem = {
  id: string;
  name: string;
  pack: string;
  left: number;
  min: number;
};

export const SHOP = {
  name: "Car Geek Auto Spa",
  brand: "Oilpeaks",
};

export const KPIS = {
  todaySales: 184500,
  todaySalesChange: 12.4,
  cash: 156100,
  wash: 28400,
  vehiclesServiced: 67,
  oilChanges: 48,
  washLube: 19,
  baysLive: 3,
  dueReminders: 18,
  lowStockCount: 4,
};

export const BAYS: Bay[] = [
  { id: 1, label: "Bay 1", plate: "LEA-2048", job: "Oil change", since: "14m" },
  { id: 2, label: "Bay 2", plate: "ICT-882", job: "Wash & lube", since: "6m" },
  { id: 3, label: "Bay 3", plate: null },
];

export const SCHEDULE: ScheduleRow[] = [
  {
    id: "s1",
    customer: "Abid Abdullah",
    vehicle: "Toyota Corolla GLi · Shell Helix 5W-30",
    service: "Oil change",
    plate: "LEA-2048",
    mobile: "0320-5630222",
    nextVisit: "Feb 16, 2027",
    lastVisit: "Nov 19, 2026",
    mileage: "—",
    status: "whatsapp",
    statusLabel: "Sent via WhatsApp",
    group: "due-soon",
  },
  {
    id: "s2",
    customer: "Maj Tariq Malik",
    vehicle: "Honda Civic RS · Mobil 1 0W-20",
    service: "Oil change",
    plate: "ICT-882",
    mobile: "0333-6841795",
    nextVisit: "Dec 22, 2026",
    lastVisit: "at 52,000 km",
    mileage: "52,000 km",
    status: "due-soon",
    statusLabel: "Due in 3 days",
    group: "due-soon",
  },
  {
    id: "s3",
    customer: "Sohail Khan",
    vehicle: "Suzuki Alto VXL · ZIC X7 10W-40",
    service: "Wash & lube",
    plate: "KHI-4100",
    mobile: "0305-4335668",
    nextVisit: "Jan 15, 2027",
    lastVisit: "Sep 27, 2026",
    mileage: "—",
    status: "whatsapp",
    statusLabel: "Sent via WhatsApp",
    group: "new",
  },
  {
    id: "s4",
    customer: "Hamza Raza",
    vehicle: "Kia Sportage AWD · Total Quartz 5W-30",
    service: "Oil change",
    plate: "LHR-9812",
    mobile: "0321-4490182",
    nextVisit: "Dec 21, 2026",
    lastVisit: "at 38,500 km",
    mileage: "38,500 km",
    status: "overdue",
    statusLabel: "Due in 2 days",
    group: "new",
  },
];

export const LOW_STOCK: StockItem[] = [
  { id: "p1", name: "Shell Helix Ultra 5W-30", pack: "4L Pack", left: 3, min: 10 },
  { id: "p2", name: "ZIC X7 0W-40", pack: "4L Pack", left: 5, min: 12 },
  { id: "p3", name: "Toyota Genuine Oil Filter", pack: "90915-YZZE1", left: 4, min: 15 },
  { id: "p4", name: "K&N Air Filter 33-2304", pack: "Single", left: 2, min: 8 },
];

export const KHATA = {
  collected: 156100,
  credit: 28400,
  pendingAccounts: 3,
};
