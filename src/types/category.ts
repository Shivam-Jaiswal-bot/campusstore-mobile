// A9 — shared Category model. Database ids are numbers; they are normalized to
// strings when stored so route params (always strings) compare directly.
export type Category = {
  id: string;
  name: string;
  image: string;
};

/** Raw row shape returned by `select('id, name, image')` on public.category. */
export type CategoryRow = {
  id: number;
  name: string;
  image: string;
};

export const toCategory = (row: CategoryRow): Category => ({
  id: String(row.id),
  name: row.name,
  image: row.image,
});
