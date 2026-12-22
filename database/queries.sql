-- =============================================================================
-- CampusStore — A7 SQL query exercises (read-only except Q7, a targeted UPDATE)
-- =============================================================================

-- Q1. List all categories, and all products
select id, name, image, created_at from public.category order by id;
select id, name, quantity, price, stock, is_available, category_id from public.products order by id;

-- Q2. Products belonging to one selected category (resolved by name, not a guessed id)
select p.id, p.name, p.quantity, p.price
from public.products p
where p.category_id = (select id from public.category where name = 'Snacks & Drinks')
order by p.name;

-- Q3. Case-insensitive partial name search (ILIKE): 'BOTTLE' matches 'Steel Water Bottle'
select id, name, price from public.products where name ilike '%bottle%' order by name;

-- Q4a. Products priced below ₹100
select id, name, price from public.products where price < 100 order by price;
-- Q4b. All products sorted by ascending price (name breaks ties deterministically)
select id, name, price from public.products order by price asc, name asc;

-- Q5. Join products to their category names
select p.id, p.name as product, c.name as category, p.price
from public.products p
join public.category c on c.id = p.category_id
order by c.name, p.name;

-- Q6. Count products per category, INCLUDING categories with no products
--     (LEFT JOIN keeps empty categories; count(p.id) counts 0 for them)
select c.id, c.name, count(p.id) as product_count
from public.category c
left join public.products p on p.category_id = c.id
group by c.id, c.name
order by c.name;

-- Q7. Targeted UPDATE of ONE product's image, then verify.
--     The WHERE clause names a single product inside a single category, so no
--     other row can change. RETURNING shows exactly what was updated.
update public.products
set image = 'https://placehold.co/400x400/FFF8E1/1B2A4A/png?text=Peanuts+v2'
where name = 'Roasted Peanuts'
  and category_id = (select id from public.category where name = 'Snacks & Drinks')
returning id, name, image;

-- Verify: only that row has the new image
select id, name, image from public.products where image like '%Peanuts+v2%';
