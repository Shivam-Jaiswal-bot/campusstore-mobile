// A2 — local, typed category data. The Home grid is rendered from this array,
// so adding a category here adds a card without touching any JSX.

export type Category = {
  id: string;
  name: string;
  image: string;
};

// Images are temporary raster placeholders (placehold.co) in the campus palette.
const placeholder = (label: string) =>
  `https://placehold.co/400x300/1B2A4A/F5B700/png?text=${encodeURIComponent(label)}`;

export const categories: Category[] = [
  { id: 'stationery', name: 'Stationery', image: placeholder('Stationery') },
  { id: 'snacks', name: 'Snacks & Drinks', image: placeholder('Snacks') },
  { id: 'study-gear', name: 'Study Gear', image: placeholder('Study Gear') },
  { id: 'bottles', name: 'Bottles & Flasks', image: placeholder('Bottles') },
  { id: 'room-essentials', name: 'Room Essentials', image: placeholder('Room Essentials') },
];
