export const PRIMARY_TAGS = ['produce', 'food', 'crafts'] as const;
export type PrimaryTag = typeof PRIMARY_TAGS[number];

export const PRIMARY_TAG_LABELS: Record<PrimaryTag, string> = {
  produce: 'Produce',
  food: 'Street Food',
  crafts: 'Crafts',
};

export interface SubTagCategory {
  key: string;
  label: string;
  options: string[];
}

export const PRODUCE_SUB_CATEGORIES: SubTagCategory[] = [
  {
    key: 'category',
    label: 'Category',
    options: [
      'Fruit & Veg',
      'Meat & Poultry',
      'Seafood',
      'Dairy & Eggs',
      'Bakery & Grains',
      'Alcoholic Drinks',
      'Drinks & Juices',
      'Pantry Goods (honey, jam, sauces, spices)',
      'Coffee',
      'Sweets & Desserts',
      'Specialty / Artisan Products',
    ],
  },
  {
    key: 'sourcing',
    label: 'Sourcing / Farming Method',
    options: ['Organic', 'Conventional', 'Regenerative'],
  },
  {
    key: 'certification',
    label: 'Certification',
    options: [
      'Organic',
      'Free-Range',
      'RSPCA Freedom Food',
      'Red Tractor',
      'Fair Trade',
      'MSC / GAP / BAP (Fish & Seafood)',
      'SALSA',
      'Rainforest Alliance',
      'Other (specify)',
    ],
  },
  {
    key: 'businessModel',
    label: 'Business Model',
    options: [
      'Grower (Primary Producer)',
      'Producer (Secondary Producer)',
      'Wholesaler',
      'Distributor',
      'Retailer',
      'Stallholder',
    ],
  },
];

export const FOOD_SUB_CATEGORIES: SubTagCategory[] = [
  {
    key: 'foodType',
    label: 'Food Type / Main Offering',
    options: [
      'Burgers & Sandwiches',
      'BBQ & Grilled',
      'Pizza & Flatbreads',
      'Tacos, Wraps & Burritos',
      'Noodles & Pasta',
      'Rice Bowls & Curries',
      'Seafood & Fish',
      'Salads & Healthy',
      'Plant-Based / Vegan',
      'Desserts & Sweets',
      'Coffee & Hot Drinks',
      'Juices, Smoothies & Cold Drinks',
      'Alcoholic Beverages (Craft Beer, Cocktails, Wine)',
    ],
  },
  {
    key: 'cuisine',
    label: 'Cuisine / Origin',
    options: [
      'American',
      'Mexican',
      'Italian',
      'Indian',
      'Thai',
      'Chinese',
      'Japanese',
      'Korean',
      'Mediterranean',
      'Middle Eastern',
      'African (e.g. Nigerian, Moroccan, South African)',
      'Caribbean',
      'Latin American',
      'British / European Street Food',
      'Fusion / Modern',
    ],
  },
  {
    key: 'concept',
    label: 'Concept / Style',
    options: [
      'Gourmet Street Food',
      'Classic Comfort Food',
      'Health-Focused / Organic',
      'Fast & Grab-and-Go',
      'Artisan / Handmade',
      'Sustainable / Eco-Friendly',
      'Experimental / Fusion',
      'Local Produce Focused',
      'Seasonal Specials',
    ],
  },
  {
    key: 'vendorType',
    label: 'Vendor Type',
    options: [
      'Food Truck / Mobile Unit',
      'Pop-Up Stall (3x3m gazebo)',
      'Permanent Market Stall',
      'Drinks Stand',
      'Dessert Stall',
      'Brand Activation / Sponsor',
    ],
  },
  {
    key: 'dietary',
    label: 'Dietary',
    options: ['Vegan', 'Vegetarian', 'Gluten-Free', 'Halal', 'Kosher'],
  },
];

export const CRAFTS_SUB_CATEGORIES: SubTagCategory[] = [
  {
    key: 'fineArt',
    label: 'Fine Art',
    options: ['Painting', 'Illustration', 'Photography', 'Sculpture', 'Mixed Media'],
  },
  {
    key: 'jewelry',
    label: 'Jewelry',
    options: ['Fine Jewelry', 'Resin', 'Beaded', 'Metalwork', 'Polymer Clay'],
  },
  {
    key: 'textiles',
    label: 'Textiles & Fiber',
    options: ['Handwoven', 'Knitted', 'Crochet', 'Embroidery', 'Quilting'],
  },
  {
    key: 'homeGoods',
    label: 'Home Goods',
    options: ['Ceramics', 'Woodwork', 'Glass', 'Candles', 'Decorative Objects'],
  },
  {
    key: 'wearables',
    label: 'Wearables',
    options: ['Apparel', 'Accessories', 'Leather Goods', 'Hats', 'Bags'],
  },
  {
    key: 'specialty',
    label: 'Specialty',
    options: ['Bath & Body', 'Gourmet Food', 'Pet Products', 'Plants', 'Vintage'],
  },
  {
    key: 'additional',
    label: 'Additional Tags',
    options: ['Handmade', 'Designed', 'Resale', 'Sustainability'],
  },
];

export const SUB_CATEGORIES_BY_PRIMARY: Record<PrimaryTag, SubTagCategory[]> = {
  produce: PRODUCE_SUB_CATEGORIES,
  food: FOOD_SUB_CATEGORIES,
  crafts: CRAFTS_SUB_CATEGORIES,
};

export interface TraderSubTags {
  [categoryKey: string]: string[];
}
