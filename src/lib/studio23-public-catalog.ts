import type { ServiceRecord } from "./studio23-types";

const PUBLIC_SALON_ID = "salon_studio23";

const STAMP = "2026-01-01T00:00:00.000Z";

export interface VerifiedFreshaReview {
  id: string;
  author: string;
  rating: number;
  dateLabel: string;
  serviceName: string;
  quote: string;
}

export const FRESHA_REVIEWS_SUMMARY = {
  averageRating: 5.0,
  totalVerifiedReviews: 335,
  breakdown: { five: 330, four: 5, three: 0, two: 0, one: 0 },
} as const;

export const verifiedFreshaReviews: VerifiedFreshaReview[] = [
  {
    id: "review_1",
    author: "Carol B",
    rating: 5,
    dateLabel: "Dec 22, 2026",
    serviceName: "Color me Luxe",
    quote: "Always does a super dooper creation!",
  },
  {
    id: "review_2",
    author: "Michael",
    rating: 5,
    dateLabel: "Dec 11, 2026",
    serviceName: "Loc'd N' Luxe",
    quote: "Keeps me looking fresh and very attentive",
  },
  {
    id: "review_3",
    author: "Jennifer N",
    rating: 5,
    dateLabel: "Oct 22, 2026",
    serviceName: "Women neck trim/clean-up",
    quote: "Always a great haircut!!",
  },
  {
    id: "review_4",
    author: "Diane C",
    rating: 4,
    dateLabel: "Jul 16, 2026",
    serviceName: "Clean up/bangs",
    quote: "It was good. On time and I was in and out",
  },
  {
    id: "review_5",
    author: "Fee E",
    rating: 5,
    dateLabel: "Jul 15, 2026",
    serviceName: "Curly cut",
    quote:
      "Wonderful experience! My hair looks and feels fantastic and D'Andra is amazing!! I'll absolutely be back!!",
  },
  {
    id: "review_6",
    author: "Juandamarie G",
    rating: 5,
    dateLabel: "Jun 17, 2026",
    serviceName: "Women neck trim/clean-up",
    quote: "D'Andra always gets my haircuts just right!",
  },
];

/** Bookable Fresha options (regular / list prices, not the 5% online promo). */
const CATALOG: {
  category: string;
  serviceName: string;
  optionLabel?: string;
  durationMinutes: number;
  durationLabel: string;
  price: number;
  description: string;
}[] = [
  // Natural hair
  {
    category: "Natural hair",
    serviceName: "Natural styles",
    optionLabel: "Short hair coils",
    durationMinutes: 60,
    durationLabel: "1 hour",
    price: 80,
    description: "Flat twists and natural hair styling.",
  },
  {
    category: "Natural hair",
    serviceName: "Natural styles",
    optionLabel: "Thicker",
    durationMinutes: 40,
    durationLabel: "40 min",
    price: 90,
    description: "Flat twists and natural hair styling for thicker textures.",
  },
  {
    category: "Natural hair",
    serviceName: "Two strand twists",
    durationMinutes: 70,
    durationLabel: "1h 10min",
    price: 85,
    description: "Two strand twist on natural hair.",
  },
  // Deep conditioning
  {
    category: "Deep conditioning",
    serviceName: "Luxurious treats",
    optionLabel: "Deep condition",
    durationMinutes: 20,
    durationLabel: "20 min",
    price: 30,
    description:
      "Rebuild damaged bonds from chemical services or dry, malnourished hair — includes massage.",
  },
  {
    category: "Deep conditioning",
    serviceName: "Luxurious treats",
    optionLabel: "Steam mask",
    durationMinutes: 35,
    durationLabel: "35 min",
    price: 40,
    description: "Deep conditioning with steam treatment and massage.",
  },
  // Luxury styles
  {
    category: "Luxury styles",
    serviceName: "Luxe Elegance",
    optionLabel: "Updos",
    durationMinutes: 60,
    durationLabel: "1 hour",
    price: 100,
    description: "Updos, weddings, and proms.",
  },
  {
    category: "Luxury styles",
    serviceName: "Luxe Elegance",
    optionLabel: "Wedding Luxe",
    durationMinutes: 60,
    durationLabel: "1 hour",
    price: 135,
    description: "Bridal and special-occasion styling.",
  },
  {
    category: "Luxury styles",
    serviceName: "Luxe Elegance",
    optionLabel: "Luxe Elegance styling",
    durationMinutes: 90,
    durationLabel: "1h 30min",
    price: 155,
    description: "Full luxury elegance styling for formal occasions.",
  },
  // Extension
  {
    category: "Extension",
    serviceName: "Clip ins",
    optionLabel: "Partial",
    durationMinutes: 40,
    durationLabel: "40 min",
    price: 55,
    description: "High-quality clip-in extensions for volume and length.",
  },
  {
    category: "Extension",
    serviceName: "Clip ins",
    optionLabel: "Full head",
    durationMinutes: 60,
    durationLabel: "1 hour",
    price: 75,
    description: "Full-head clip-in install and styling.",
  },
  {
    category: "Extension",
    serviceName: "Wig styling",
    optionLabel: "Wig styling",
    durationMinutes: 45,
    durationLabel: "45 min",
    price: 50,
    description: "Cutting and styling wigs.",
  },
  {
    category: "Extension",
    serviceName: "Wig styling",
    optionLabel: "Curling",
    durationMinutes: 60,
    durationLabel: "1 hour",
    price: 65,
    description: "Curling and finish for wigs.",
  },
  {
    category: "Extension",
    serviceName: "Wig styling",
    optionLabel: "Color and curling",
    durationMinutes: 75,
    durationLabel: "1h 15min",
    price: 130,
    description: "Color service with curling for wigs.",
  },
  {
    category: "Extension",
    serviceName: "Crochet",
    optionLabel: "Braids and faux loc installs",
    durationMinutes: 85,
    durationLabel: "1h 25min",
    price: 140,
    description: "Latch hook hair install — individual curls.",
  },
  {
    category: "Extension",
    serviceName: "Crochet",
    optionLabel: "Curls and cut installs",
    durationMinutes: 95,
    durationLabel: "1h 35min",
    price: 150,
    description: "Crochet install with curls and cut.",
  },
  {
    category: "Extension",
    serviceName: "Crochet",
    optionLabel: "Thicker hair",
    durationMinutes: 120,
    durationLabel: "2 hours",
    price: 165,
    description: "Crochet install for thicker hair densities.",
  },
  {
    category: "Extension",
    serviceName: "Sew-in",
    optionLabel: "Wefts 3–4 pieces",
    durationMinutes: 60,
    durationLabel: "1 hour",
    price: 124,
    description: "Sew-in with 3–4 wefts for a fuller look.",
  },
  {
    category: "Extension",
    serviceName: "Sew-in",
    optionLabel: "Partial sewn",
    durationMinutes: 115,
    durationLabel: "1h 55min",
    price: 200,
    description: "Partial sew-in weave with professional styling.",
  },
  {
    category: "Extension",
    serviceName: "Sew-in",
    optionLabel: "Full install with style",
    durationMinutes: 165,
    durationLabel: "2h 45min",
    price: 300,
    description: "Full sew-in install with finish styling.",
  },
  // Press and Blowout
  {
    category: "Press and Blowout",
    serviceName: "Curly hair styling",
    durationMinutes: 60,
    durationLabel: "1 hour",
    price: 75,
    description: "Curly blow dry — defined, bouncy curls with lasting shape and shine.",
  },
  {
    category: "Press and Blowout",
    serviceName: "Blown away (Blowout and or Press)",
    optionLabel: "Blowout",
    durationMinutes: 50,
    durationLabel: "50 min",
    price: 60,
    description: "Luxurious wash and blowout — flawless finish without press.",
  },
  {
    category: "Press and Blowout",
    serviceName: "Blown away (Blowout and or Press)",
    optionLabel: "Thicker hair blowout (no press)",
    durationMinutes: 105,
    durationLabel: "1h 45min",
    price: 80,
    description: "Blowout tailored for thicker hair — no press.",
  },
  {
    category: "Press and Blowout",
    serviceName: "Blown away (Blowout and or Press)",
    optionLabel: "Silk press",
    durationMinutes: 115,
    durationLabel: "1h 55min",
    price: 95,
    description: "Silk press for smooth, polished movement.",
  },
  {
    category: "Press and Blowout",
    serviceName: "Kids silk press",
    durationMinutes: 60,
    durationLabel: "1 hour",
    price: 70,
    description: "Gentle silk press for children ages 4–9.",
  },
  // Loc Maintenance
  {
    category: "Loc Maintenance",
    serviceName: "Loc detox",
    durationMinutes: 25,
    durationLabel: "25 min",
    price: 35,
    description: "Deep cleaning with ACV or citric rinse.",
  },
  {
    category: "Loc Maintenance",
    serviceName: "Loc'd N' Luxe",
    optionLabel: "Retwist",
    durationMinutes: 60,
    durationLabel: "1 hour",
    price: 85,
    description: "Loc retwist — pricing may vary with hair type and time.",
  },
  {
    category: "Loc Maintenance",
    serviceName: "Loc'd N' Luxe",
    optionLabel: "Loc tightening with style",
    durationMinutes: 90,
    durationLabel: "1h 30min",
    price: 125,
    description: "Tightening with finished style.",
  },
  {
    category: "Loc Maintenance",
    serviceName: "Loc'd N' Luxe",
    optionLabel: "InterLocks",
    durationMinutes: 80,
    durationLabel: "1h 20min",
    price: 140,
    description: "Interlocking maintenance for locs.",
  },
  {
    category: "Loc Maintenance",
    serviceName: "Loc'd N' Luxe",
    optionLabel: "Micro retie",
    durationMinutes: 165,
    durationLabel: "2h 45min",
    price: 350,
    description: "Micro loc tightening — pricing may vary with hair type and time.",
  },
  // Straighten it up
  {
    category: "Straighten it up",
    serviceName: "Chemically straight",
    optionLabel: "Express keratin",
    durationMinutes: 120,
    durationLabel: "2 hours",
    price: 175,
    description: "Express keratin smoothing treatment.",
  },
  {
    category: "Straighten it up",
    serviceName: "Chemically straight",
    optionLabel: "Brazilian blow-out",
    durationMinutes: 165,
    durationLabel: "2h 45min",
    price: 300,
    description: "Brazilian blow-out for long-lasting smoothness.",
  },
  // Color
  {
    category: "Color",
    serviceName: "Color rinse / pop color",
    durationMinutes: 30,
    durationLabel: "30 min",
    price: 55,
    description: "Two to five foils or edge touch-up only.",
  },
  {
    category: "Color",
    serviceName: "Color me Luxe",
    optionLabel: "Root touch-up",
    durationMinutes: 60,
    durationLabel: "1 hour",
    price: 85,
    description: "Luxury root color refresh.",
  },
  {
    category: "Color",
    serviceName: "Color me Luxe",
    optionLabel: "Color with blowout",
    durationMinutes: 60,
    durationLabel: "1 hour",
    price: 100,
    description: "Color service finished with blowout.",
  },
  {
    category: "Color",
    serviceName: "Color me Luxe",
    optionLabel: "Partial foils",
    durationMinutes: 60,
    durationLabel: "1 hour",
    price: 150,
    description: "Partial foil highlights.",
  },
  {
    category: "Color",
    serviceName: "Color me Luxe",
    optionLabel: "Partial balayage",
    durationMinutes: 60,
    durationLabel: "1 hour",
    price: 175,
    description: "Partial balayage painting.",
  },
  {
    category: "Color",
    serviceName: "Color me Luxe",
    optionLabel: "Full highlights",
    durationMinutes: 120,
    durationLabel: "2 hours",
    price: 225,
    description: "Full highlight application.",
  },
  {
    category: "Color",
    serviceName: "Color me Luxe",
    optionLabel: "Full balayage",
    durationMinutes: 120,
    durationLabel: "2 hours",
    price: 240,
    description: "Full balayage color.",
  },
  // Braids
  {
    category: "Braids",
    serviceName: "Hair take down",
    optionLabel: "Weave / sew-in",
    durationMinutes: 60,
    durationLabel: "1 hour",
    price: 45,
    description: "Weave removal.",
  },
  {
    category: "Braids",
    serviceName: "Hair take down",
    optionLabel: "Crochet take down",
    durationMinutes: 60,
    durationLabel: "1 hour",
    price: 30,
    description: "Crochet install removal.",
  },
  {
    category: "Braids",
    serviceName: "Luxe kids braids",
    optionLabel: "Braids",
    durationMinutes: 60,
    durationLabel: "1 hour",
    price: 70,
    description: "Cornrow-style braids for ages 9 and under.",
  },
  {
    category: "Braids",
    serviceName: "Luxe kids braids",
    optionLabel: "Braids with added hair",
    durationMinutes: 75,
    durationLabel: "1h 15min",
    price: 90,
    description: "Kids braids with added hair — ages 9 and under.",
  },
  {
    category: "Braids",
    serviceName: "Two to five braids",
    durationMinutes: 60,
    durationLabel: "1 hour",
    price: 50,
    description: "French braids or under-weave braids.",
  },
  {
    category: "Braids",
    serviceName: "Cornrows",
    optionLabel: "Standard (1 hr)",
    durationMinutes: 60,
    durationLabel: "1 hour",
    price: 90,
    description: "4–8 intricate cornrows with extensions for length and volume.",
  },
  {
    category: "Braids",
    serviceName: "Cornrows",
    optionLabel: "Detailed / extended (1 hr 40 min)",
    durationMinutes: 100,
    durationLabel: "1h 40min",
    price: 125,
    description: "Extended cornrow pattern with added length and detail.",
  },
  // Haircuts
  {
    category: "Haircuts",
    serviceName: "Curly cut",
    durationMinutes: 60,
    durationLabel: "1 hour",
    price: 65,
    description: "Cuts designed for curls.",
  },
  {
    category: "Haircuts",
    serviceName: "Kids cuts",
    durationMinutes: 60,
    durationLabel: "1 hour",
    price: 25,
    description: "Haircut for ages 9 and under.",
  },
  {
    category: "Haircuts",
    serviceName: "Men's cut",
    durationMinutes: 35,
    durationLabel: "35 min",
    price: 40,
    description: "Men's cut and style.",
  },
  {
    category: "Haircuts",
    serviceName: "Women neck trim / clean-up",
    durationMinutes: 30,
    durationLabel: "30 min",
    price: 25,
    description: "Neck trim and fade around the edges.",
  },
  {
    category: "Haircuts",
    serviceName: "Clean up / bangs",
    optionLabel: "Bang trim",
    durationMinutes: 15,
    durationLabel: "15 min",
    price: 15,
    description: "Bang trim or men's neck shave.",
  },
  {
    category: "Haircuts",
    serviceName: "Consultation",
    durationMinutes: 30,
    durationLabel: "30 min",
    price: 0,
    description: "Personalized assessment of your hair goals and next steps.",
  },
  {
    category: "Haircuts",
    serviceName: "Women wash and cut",
    durationMinutes: 60,
    durationLabel: "1 hour",
    price: 75,
    description: "Shampoo, cut, and finish.",
  },
];

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

function displayName(entry: (typeof CATALOG)[number]) {
  if (entry.optionLabel) {
    return `${entry.serviceName} — ${entry.optionLabel}`;
  }
  return entry.serviceName;
}

export const PUBLIC_SERVICE_CATEGORIES = [
  "Natural hair",
  "Deep conditioning",
  "Luxury styles",
  "Extension",
  "Press and Blowout",
  "Loc Maintenance",
  "Straighten it up",
  "Color",
  "Braids",
  "Haircuts",
] as const;

export function formatPublicServicePrice(price: number) {
  if (price === 0) return "Free";
  return `from $${price}`;
}

export const publicCatalogServices: ServiceRecord[] = CATALOG.map((entry, index) => {
  const name = displayName(entry);
  const id = `pub_svc_${slugify(entry.category)}_${slugify(name)}_${index}`;
  return {
    id,
    salonId: PUBLIC_SALON_ID,
    name,
    category: entry.category,
    description: `${entry.description} (${entry.durationLabel}).`,
    price: entry.price,
    depositAmount: 0,
    durationMinutes: entry.durationMinutes,
    bufferMinutes: 15,
    prepInstructions: "",
    consultationRequired: false,
    onlineBookingEnabled: true,
    active: true,
    createdAt: STAMP,
    updatedAt: STAMP,
  };
});