import { prisma } from "@/server/db";

const products = [
  {
    slug: "ceramic-mug",
    name: "Ceramic Mug",
    description: "Hand-glazed mug that keeps coffee warm. Holds 350 ml.",
    priceCents: 1400,
    stock: 40,
  },
  {
    slug: "hardcover-notebook",
    name: "Hardcover Notebook",
    description: "192 dotted pages that lie flat, with a ribbon marker.",
    priceCents: 950,
    stock: 120,
  },
  {
    slug: "desk-lamp",
    name: "Desk Lamp",
    description: "Adjustable arm, warm LED light and three brightness levels.",
    priceCents: 5000,
    stock: 18,
  },
  {
    slug: "mechanical-keyboard",
    name: "Mechanical Keyboard",
    description: "Compact layout with quiet tactile switches. USB-C.",
    priceCents: 8900,
    stock: 12,
  },
  {
    slug: "wireless-mouse",
    name: "Wireless Mouse",
    description: "Light, silent clicks, and up to 12 months on one battery.",
    priceCents: 3500,
    stock: 30,
  },
  {
    slug: "over-ear-headphones",
    name: "Over-Ear Headphones",
    description: "Noise cancelling, with 30 hours of listening time.",
    priceCents: 12900,
    stock: 8,
  },
  {
    slug: "everyday-backpack",
    name: "Everyday Backpack",
    description: "Water-resistant, 20 litres, with a padded laptop sleeve.",
    priceCents: 7500,
    stock: 15,
  },
  {
    slug: "steel-water-bottle",
    name: "Steel Water Bottle",
    description: "Double-walled steel. Keeps drinks cold for 24 hours.",
    priceCents: 2400,
    stock: 60,
  },
  {
    slug: "desk-plant",
    name: "Desk Plant",
    description: "Easy-care plant in a clay pot. Happy with little light.",
    priceCents: 1850,
    stock: 22,
  },
  {
    // One left: makes the "last item" case easy to try by hand.
    slug: "wall-clock",
    name: "Wall Clock",
    description: "Silent movement in a solid wood frame, 28 cm wide.",
    priceCents: 4200,
    stock: 1,
  },
  {
    slug: "laptop-stand",
    name: "Laptop Stand",
    description: "Aluminium stand that lifts the screen to eye level.",
    priceCents: 3999,
    stock: 25,
  },
  {
    // Sold out: shows the out-of-stock state.
    slug: "gel-pen-set",
    name: "Gel Pen Set",
    description: "Four smooth 0.5 mm pens in blue, red, green and amber.",
    priceCents: 1200,
    stock: 0,
  },
];

async function main() {
  // The seed runs on every `docker compose up`. Skipping products that already
  // exist avoids duplicates and does not refill stock that was already sold.
  const { count } = await prisma.product.createMany({
    data: products.map((product) => ({
      ...product,
      imageUrl: `/products/${product.slug}.svg`,
    })),
    skipDuplicates: true,
  });
  console.log(`Seed finished: ${count} new products added.`);
}

main()
  .catch((error: unknown) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
