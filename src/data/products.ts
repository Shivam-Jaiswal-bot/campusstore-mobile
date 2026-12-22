// A4 — typed product data. `categoryId` points at a real `Category.id`
// (a one-to-many relationship: one category, many products).

export type Product = {
  id: string;
  categoryId: string;
  name: string;
  price: number; // numeric in data; the ₹ symbol is added only in the UI
  quantity: string; // pack size, e.g. "200 pages" or "750 ml"
  image: string;
};

// Temporary raster placeholders (placehold.co) until real product photos exist.
const placeholder = (label: string) =>
  `https://placehold.co/400x400/F4F6FA/1B2A4A/png?text=${encodeURIComponent(label)}`;

export const products: Product[] = [
  // Stationery
  { id: 'p-101', categoryId: 'stationery', name: 'Spiral Notebook (Ruled)', price: 60, quantity: '200 pages', image: placeholder('Notebook') },
  { id: 'p-102', categoryId: 'stationery', name: 'Gel Pen Set', price: 90, quantity: '5 pens', image: placeholder('Gel Pens') },
  { id: 'p-103', categoryId: 'stationery', name: 'Highlighter Pack', price: 120, quantity: '4 colours', image: placeholder('Highlighters') },
  // Snacks & Drinks
  { id: 'p-201', categoryId: 'snacks', name: 'Roasted Peanuts', price: 40, quantity: '150 g', image: placeholder('Peanuts') },
  { id: 'p-202', categoryId: 'snacks', name: 'Cold Coffee Can', price: 70, quantity: '200 ml', image: placeholder('Cold Coffee') },
  { id: 'p-203', categoryId: 'snacks', name: 'Oat Energy Bar', price: 35, quantity: '1 bar', image: placeholder('Energy Bar') },
  // Study Gear
  { id: 'p-301', categoryId: 'study-gear', name: 'Scientific Calculator', price: 950, quantity: '1 unit', image: placeholder('Calculator') },
  { id: 'p-302', categoryId: 'study-gear', name: 'A4 Clip Folder', price: 80, quantity: '1 folder', image: placeholder('Clip Folder') },
  // Bottles & Flasks
  { id: 'p-401', categoryId: 'bottles', name: 'Steel Water Bottle', price: 450, quantity: '750 ml', image: placeholder('Steel Bottle') },
  { id: 'p-402', categoryId: 'bottles', name: 'Insulated Coffee Flask', price: 650, quantity: '500 ml', image: placeholder('Flask') },
  // Room Essentials
  { id: 'p-501', categoryId: 'room-essentials', name: 'LED Desk Lamp', price: 799, quantity: '1 lamp', image: placeholder('Desk Lamp') },
  { id: 'p-502', categoryId: 'room-essentials', name: 'Extension Board (4 sockets)', price: 399, quantity: '1.5 m cable', image: placeholder('Ext Board') },
];
