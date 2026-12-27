export type RoomCategorySlug =
  | "2-in-1-standard"
  | "1-in-1-standard"
  | "2-in-1-standard-kitchen"
  | "1-in-1-standard-kitchen"
  | "2-in-1-big-kitchen";

export type FloorName =
  | "Ground Floor"
  | "1st Floor"
  | "2nd Floor"
  | "3rd Floor"
  | "4th Floor"
  | "5th Floor";

export interface RoomCategorySpec {
  id: string;
  slug: RoomCategorySlug;
  name: string;
  shortLabel: string;
  bedsPerRoom: number;
  hasKitchen: boolean;
  totalRooms: number;
  totalBeds: number;
  pricePesewas: number;
  depositPesewas: number;
  minCheckinPesewas: number;
  description: string;
  amenities: string[];
}

export interface RoomSpec {
  roomNumber: string;
  floor: FloorName;
  floorOrder: number;
  categorySlug: RoomCategorySlug;
  capacity: number;
}

export const ROOM_CATEGORIES: RoomCategorySpec[] = [
  {
    id: "cat-2in1-std",
    slug: "2-in-1-standard",
    name: "2 in 1 Standard",
    shortLabel: "2-in-1 Std",
    bedsPerRoom: 2,
    hasKitchen: false,
    totalRooms: 54,
    totalBeds: 108,
    pricePesewas: 1_000_000, // GH₵ 10,000.00
    depositPesewas: 50_000,
    minCheckinPesewas: 500_000,
    description: "Shared two-bed room with individual study desks, wardrobes, and ensuite bath.",
    amenities: [
      "2 individual beds",
      "Study desks & wardrobes",
      "Ensuite bathroom",
      "Big stand-alone kitchen access",
      "Elevator & conference room",
      "Underground car park",
    ],
  },
  {
    id: "cat-1in1-std",
    slug: "1-in-1-standard",
    name: "1 in 1 Standard",
    shortLabel: "1-in-1 Std",
    bedsPerRoom: 1,
    hasKitchen: false,
    totalRooms: 2,
    totalBeds: 2,
    pricePesewas: 1_500_000, // GH₵ 15,000.00
    depositPesewas: 50_000,
    minCheckinPesewas: 750_000,
    description: "Private single-occupancy room on lower floors with full study setup and ensuite bath.",
    amenities: [
      "Private bed & dedicated desk",
      "Walnut wardrobe & AC",
      "Ensuite bathroom",
      "Big stand-alone kitchen access",
      "Elevator & conference room",
      "Underground car park",
    ],
  },
  {
    id: "cat-2in1-kit",
    slug: "2-in-1-standard-kitchen",
    name: "2 in 1 Standard with Kitchen",
    shortLabel: "2-in-1 + Kitchen",
    bedsPerRoom: 2,
    hasKitchen: true,
    totalRooms: 13,
    totalBeds: 26,
    pricePesewas: 1_500_000, // GH₵ 15,000.00
    depositPesewas: 50_000,
    minCheckinPesewas: 750_000,
    description: "Shared two-bed room on upper floors equipped with a private kitchenette.",
    amenities: [
      "2 individual beds",
      "Private kitchenette",
      "Ensuite bathroom",
      "Elevator & conference room",
      "Big stand-alone kitchen access",
      "Underground car park",
    ],
  },
  {
    id: "cat-1in1-kit",
    slug: "1-in-1-standard-kitchen",
    name: "1 in 1 Standard with Kitchen",
    shortLabel: "1-in-1 + Kitchen",
    bedsPerRoom: 1,
    hasKitchen: true,
    totalRooms: 6,
    totalBeds: 6,
    pricePesewas: 1_700_000, // GH₵ 17,000.00
    depositPesewas: 50_000,
    minCheckinPesewas: 850_000,
    description: "Self-contained private studio room with kitchenette and ensuite bathroom.",
    amenities: [
      "Private bed & dedicated desk",
      "Private kitchenette",
      "Ensuite bathroom",
      "Elevator & conference room",
      "Big stand-alone kitchen access",
      "Underground car park",
    ],
  },
  {
    id: "cat-2in1-big",
    slug: "2-in-1-big-kitchen",
    name: "2 in 1 Big Room with Kitchen",
    shortLabel: "2-in-1 Big + Kitchen",
    bedsPerRoom: 2,
    hasKitchen: true,
    totalRooms: 4,
    totalBeds: 8,
    pricePesewas: 1_700_000, // GH₵ 17,000.00
    depositPesewas: 50_000,
    minCheckinPesewas: 850_000,
    description: "Oversized two-bed suite on the 4th and 5th floors with expanded living space and kitchenette.",
    amenities: [
      "2 individual beds & expanded floor",
      "Private kitchenette",
      "Ensuite bathroom",
      "Elevator & conference room",
      "Big stand-alone kitchen access",
      "Underground car park",
    ],
  },
];

export const FLOORS: { name: FloorName; order: number }[] = [
  { name: "Ground Floor", order: 0 },
  { name: "1st Floor", order: 1 },
  { name: "2nd Floor", order: 2 },
  { name: "3rd Floor", order: 3 },
  { name: "4th Floor", order: 4 },
  { name: "5th Floor", order: 5 },
];

// Exact 79-room inventory extracted verbatim from TEWU ROOMS.xlsx (Sheet 1: "ALL")
const RAW_ROOMS: [string, FloorName, RoomCategorySlug][] = [
  ["001", "Ground Floor", "2-in-1-standard"],
  ["002", "Ground Floor", "2-in-1-standard"],
  ["003", "Ground Floor", "2-in-1-standard"],
  ["004", "Ground Floor", "1-in-1-standard"],
  ["005", "Ground Floor", "2-in-1-standard"],
  ["006", "Ground Floor", "2-in-1-standard"],
  ["007", "Ground Floor", "2-in-1-standard"],
  ["008", "Ground Floor", "2-in-1-standard"],
  ["009", "Ground Floor", "2-in-1-standard"],
  ["010", "1st Floor", "2-in-1-standard"],
  ["011", "1st Floor", "2-in-1-standard"],
  ["012", "1st Floor", "2-in-1-standard"],
  ["013", "1st Floor", "1-in-1-standard"],
  ["014", "1st Floor", "2-in-1-standard"],
  ["015", "1st Floor", "2-in-1-standard"],
  ["016", "1st Floor", "2-in-1-standard"],
  ["017", "1st Floor", "2-in-1-standard"],
  ["018", "1st Floor", "2-in-1-standard"],
  ["019", "1st Floor", "2-in-1-standard"],
  ["020", "2nd Floor", "2-in-1-standard"],
  ["021", "2nd Floor", "2-in-1-standard"],
  ["022", "2nd Floor", "2-in-1-standard"],
  ["023", "2nd Floor", "2-in-1-standard"],
  ["024", "2nd Floor", "2-in-1-standard"],
  ["025", "2nd Floor", "2-in-1-standard"],
  ["026", "2nd Floor", "2-in-1-standard"],
  ["027", "2nd Floor", "2-in-1-standard"],
  ["028", "2nd Floor", "2-in-1-standard"],
  ["029", "2nd Floor", "2-in-1-standard"],
  ["030", "3rd Floor", "2-in-1-standard"],
  ["031", "3rd Floor", "2-in-1-standard"],
  ["032", "3rd Floor", "2-in-1-standard"],
  ["033", "3rd Floor", "2-in-1-standard"],
  ["034", "3rd Floor", "1-in-1-standard-kitchen"],
  ["035", "3rd Floor", "1-in-1-standard-kitchen"],
  ["036", "3rd Floor", "2-in-1-standard-kitchen"],
  ["037", "3rd Floor", "2-in-1-standard-kitchen"],
  ["038", "3rd Floor", "2-in-1-standard-kitchen"],
  ["039", "3rd Floor", "2-in-1-standard-kitchen"],
  ["040", "3rd Floor", "2-in-1-standard-kitchen"],
  ["041", "3rd Floor", "1-in-1-standard-kitchen"],
  ["042", "3rd Floor", "1-in-1-standard-kitchen"],
  ["043", "3rd Floor", "2-in-1-standard"],
  ["044", "3rd Floor", "2-in-1-standard"],
  ["045", "3rd Floor", "2-in-1-standard"],
  ["046", "3rd Floor", "2-in-1-standard"],
  ["047", "3rd Floor", "2-in-1-standard"],
  ["048", "4th Floor", "2-in-1-standard"],
  ["049", "4th Floor", "2-in-1-standard"],
  ["050", "4th Floor", "2-in-1-standard"],
  ["051", "4th Floor", "2-in-1-standard"],
  ["052", "4th Floor", "1-in-1-standard-kitchen"],
  ["053", "4th Floor", "2-in-1-big-kitchen"],
  ["054", "4th Floor", "2-in-1-standard-kitchen"],
  ["055", "4th Floor", "2-in-1-standard-kitchen"],
  ["056", "4th Floor", "2-in-1-big-kitchen"],
  ["057", "4th Floor", "2-in-1-standard-kitchen"],
  ["058", "4th Floor", "2-in-1-standard-kitchen"],
  ["059", "4th Floor", "2-in-1-standard"],
  ["060", "4th Floor", "2-in-1-standard"],
  ["061", "4th Floor", "2-in-1-standard"],
  ["062", "4th Floor", "2-in-1-standard"],
  ["063", "4th Floor", "2-in-1-standard"],
  ["064", "5th Floor", "2-in-1-standard"],
  ["065", "5th Floor", "2-in-1-standard"],
  ["066", "5th Floor", "2-in-1-standard"],
  ["067", "5th Floor", "2-in-1-standard"],
  ["068", "5th Floor", "2-in-1-standard-kitchen"],
  ["069", "5th Floor", "2-in-1-big-kitchen"],
  ["070", "5th Floor", "2-in-1-standard-kitchen"],
  ["071", "5th Floor", "2-in-1-standard-kitchen"],
  ["072", "5th Floor", "2-in-1-big-kitchen"],
  ["073", "5th Floor", "2-in-1-standard-kitchen"],
  ["074", "5th Floor", "1-in-1-standard-kitchen"],
  ["075", "5th Floor", "2-in-1-standard"],
  ["076", "5th Floor", "2-in-1-standard"],
  ["077", "5th Floor", "2-in-1-standard"],
  ["078", "5th Floor", "2-in-1-standard"],
  ["079", "5th Floor", "2-in-1-standard"],
];

const FLOOR_ORDER_MAP: Record<FloorName, number> = {
  "Ground Floor": 0,
  "1st Floor": 1,
  "2nd Floor": 2,
  "3rd Floor": 3,
  "4th Floor": 4,
  "5th Floor": 5,
};

const CATEGORY_MAP = new Map(ROOM_CATEGORIES.map((c) => [c.slug, c]));

export const TEWU_ROOMS: RoomSpec[] = RAW_ROOMS.map(([roomNumber, floor, categorySlug]) => {
  const cat = CATEGORY_MAP.get(categorySlug);
  if (!cat) {
    throw new Error(`Unknown room category slug: ${categorySlug}`);
  }
  return {
    roomNumber,
    floor,
    floorOrder: FLOOR_ORDER_MAP[floor],
    categorySlug,
    capacity: cat.bedsPerRoom,
  };
});

export function getCategoryBySlug(slug: RoomCategorySlug): RoomCategorySpec {
  const cat = CATEGORY_MAP.get(slug);
  if (!cat) {
    throw new Error(`Unknown category: ${slug}`);
  }
  return cat;
}
