-- =============================================================================
-- CampusStore — A7 seed data (run after schema.sql)
-- =============================================================================
-- Safe to re-run: ON CONFLICT DO NOTHING skips rows that already exist, so the
-- same categories/products are never inserted twice.
-- Category IDs are NEVER hard-coded: products resolve their category_id by
-- joining on the category name.
-- Images are TEMPORARY raster placeholders (placehold.co) until real photos exist.

-- 5 campus categories ---------------------------------------------------------
insert into public.category (name, image) values
  ('Stationery',       'https://placehold.co/400x300/1B2A4A/F5B700/png?text=Stationery'),
  ('Snacks & Drinks',  'https://placehold.co/400x300/1B2A4A/F5B700/png?text=Snacks'),
  ('Study Gear',       'https://placehold.co/400x300/1B2A4A/F5B700/png?text=Study+Gear'),
  ('Bottles & Flasks', 'https://placehold.co/400x300/1B2A4A/F5B700/png?text=Bottles'),
  ('Room Essentials',  'https://placehold.co/400x300/1B2A4A/F5B700/png?text=Room+Essentials')
on conflict (name) do nothing;

-- 16 products (batch insert) ------------------------------------------------------
-- Counts: Stationery 4 (+1 manual Table Editor row = 5), Snacks 3 (odd),
-- Study Gear 3 (odd), Bottles 2, Room Essentials 4.
insert into public.products (name, image, quantity, price, stock, category_id)
select v.name, v.image, v.quantity, v.price, v.stock, c.id
from (values
  ('Spiral Notebook (Ruled)',     'https://placehold.co/400x400/F4F6FA/1B2A4A/png?text=Notebook',     '200 pages',    60.00, 120, 'Stationery'),
  ('Gel Pen Set',                 'https://placehold.co/400x400/F4F6FA/1B2A4A/png?text=Gel+Pens',     '5 pens',       90.00,  80, 'Stationery'),
  ('Highlighter Pack',            'https://placehold.co/400x400/F4F6FA/1B2A4A/png?text=Highlighters', '4 colours',   120.00,  45, 'Stationery'),
  ('Geometry Box',                'https://placehold.co/400x400/F4F6FA/1B2A4A/png?text=Geometry+Box', '9 pieces',    150.00,  30, 'Stationery'),
  ('Roasted Peanuts',             'https://placehold.co/400x400/F4F6FA/1B2A4A/png?text=Peanuts',      '150 g',        40.00, 200, 'Snacks & Drinks'),
  ('Cold Coffee Can',             'https://placehold.co/400x400/F4F6FA/1B2A4A/png?text=Cold+Coffee',  '200 ml',       70.00,  90, 'Snacks & Drinks'),
  ('Oat Energy Bar',              'https://placehold.co/400x400/F4F6FA/1B2A4A/png?text=Energy+Bar',   '1 bar',        35.00, 150, 'Snacks & Drinks'),
  ('Scientific Calculator',       'https://placehold.co/400x400/F4F6FA/1B2A4A/png?text=Calculator',   '1 unit',      950.00,  15, 'Study Gear'),
  ('A4 Clip Folder',              'https://placehold.co/400x400/F4F6FA/1B2A4A/png?text=Clip+Folder',  '1 folder',     80.00,  60, 'Study Gear'),
  ('Lab Coat (Unisex)',           'https://placehold.co/400x400/F4F6FA/1B2A4A/png?text=Lab+Coat',     'Size M',      420.00,  25, 'Study Gear'),
  ('Steel Water Bottle',          'https://placehold.co/400x400/F4F6FA/1B2A4A/png?text=Steel+Bottle', '750 ml',      450.00,  40, 'Bottles & Flasks'),
  ('Insulated Coffee Flask',      'https://placehold.co/400x400/F4F6FA/1B2A4A/png?text=Flask',        '500 ml',      650.00,  20, 'Bottles & Flasks'),
  ('LED Desk Lamp',               'https://placehold.co/400x400/F4F6FA/1B2A4A/png?text=Desk+Lamp',    '1 lamp',      799.00,  18, 'Room Essentials'),
  ('Extension Board (4 sockets)', 'https://placehold.co/400x400/F4F6FA/1B2A4A/png?text=Ext+Board',    '1.5 m cable', 399.00,  35, 'Room Essentials'),
  ('Cotton Pillow Cover',         'https://placehold.co/400x400/F4F6FA/1B2A4A/png?text=Pillow+Cover', 'Pack of 2',   249.00,  50, 'Room Essentials'),
  ('Mini Dustbin',                'https://placehold.co/400x400/F4F6FA/1B2A4A/png?text=Dustbin',      '5 litres',     99.00,  40, 'Room Essentials')
) as v(name, image, quantity, price, stock, category_name)
join public.category c on c.name = v.category_name
on conflict (category_id, name) do nothing;

-- -----------------------------------------------------------------------------
-- MANUAL Table Editor insertion (do this by hand in Supabase → Table Editor →
-- products → Insert row; it is intentionally NOT in the batch above):
--   name: Sticky Notes Pad   image: https://placehold.co/400x400/F4F6FA/1B2A4A/png?text=Sticky+Notes
--   quantity: 100 sheets     price: 45      stock: 70
--   category_id: <the id of 'Stationery' — look it up with query 1 in queries.sql>
-- Equivalent SQL, for local verification only (skip it if you inserted the row by hand):
--   insert into public.products (name, image, quantity, price, stock, category_id)
--   select 'Sticky Notes Pad', 'https://placehold.co/400x400/F4F6FA/1B2A4A/png?text=Sticky+Notes',
--          '100 sheets', 45, 70, id from public.category where name = 'Stationery'
--   on conflict (category_id, name) do nothing;
-- -----------------------------------------------------------------------------
