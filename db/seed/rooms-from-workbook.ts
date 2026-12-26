import { ROOM_CATEGORIES, TEWU_ROOMS } from "../../src/lib/data/tewu-rooms";

function runImportCheck(): void {
  const isDryRun = process.argv.includes("--dry-run");
  const totalRooms = TEWU_ROOMS.length;
  const totalBeds = TEWU_ROOMS.reduce((sum, r) => sum + r.capacity, 0);

  const byCategory = new Map<string, { rooms: number; beds: number }>();
  for (const r of TEWU_ROOMS) {
    const prev = byCategory.get(r.categorySlug) ?? { rooms: 0, beds: 0 };
    byCategory.set(r.categorySlug, {
      rooms: prev.rooms + 1,
      beds: prev.beds + r.capacity,
    });
  }

  for (const cat of ROOM_CATEGORIES) {
    const actual = byCategory.get(cat.slug) ?? { rooms: 0, beds: 0 };
    if (actual.rooms !== cat.totalRooms || actual.beds !== cat.totalBeds) {
      throw new Error(
        `Inventory mismatch for ${cat.name}: expected ${cat.totalRooms} rooms / ${cat.totalBeds} beds, got ${actual.rooms} / ${actual.beds}`
      );
    }
  }

  console.log(
    JSON.stringify(
      {
        mode: isDryRun ? "dry-run" : "verified",
        totalRooms,
        totalBeds,
        categories: ROOM_CATEGORIES.map((c) => ({
          name: c.name,
          rooms: c.totalRooms,
          beds: c.totalBeds,
          priceGhs: (c.pricePesewas / 100).toFixed(2),
        })),
      },
      null,
      2
    )
  );
}

runImportCheck();
