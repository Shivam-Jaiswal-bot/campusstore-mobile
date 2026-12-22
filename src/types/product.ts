// A10 — shared Product model (replaces the local A4 type). Field names follow
// the database: category_id, not categoryId.
export type Product = {
  id: string; // normalized from the numeric database id
  name: string;
  image: string;
  category_id: string; // normalized → compares directly with route params
  quantity: string; // pack size label, e.g. "750 ml"
  price: number; // numeric(10,2) arrives as number or string; always a number here
};

/** Raw row shape returned by the products select. */
export type ProductRow = {
  id: number;
  name: string;
  image: string;
  category_id: number;
  quantity: string;
  price: number | string;
};

export const toProduct = (row: ProductRow): Product => ({
  id: String(row.id),
  name: row.name,
  image: row.image,
  category_id: String(row.category_id),
  quantity: row.quantity,
  price: Number(row.price),
});
