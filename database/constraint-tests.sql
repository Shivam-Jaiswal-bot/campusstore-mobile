-- =============================================================================
-- CampusStore — A6 controlled constraint tests (safe to run; changes nothing)
-- =============================================================================
-- Each block attempts an invalid write and catches the expected error.
-- Run after schema.sql; works on an empty or seeded database. Read the NOTICE lines in the
-- SQL Editor output: every test should print "PASS".

-- 1. Negative price is rejected (CHECK price >= 0)
--    A throwaway category is created inside the block; when the expected error
--    is caught, PostgreSQL rolls the whole block back, so nothing is kept.
do $$
declare tmp_cat bigint;
begin
  insert into public.category (name, image)
  values ('Constraint Test Category 1', 'https://placehold.co/1.png') returning id into tmp_cat;
  insert into public.products (name, image, quantity, price, category_id)
  values ('Negative Price Test', 'https://placehold.co/1.png', '1 unit', -5, tmp_cat);
  raise exception 'FAIL: negative price was accepted';
exception
  when check_violation then raise notice 'PASS 1: negative price rejected (%).', sqlerrm;
end $$;

-- 2. Invalid category reference is rejected (FOREIGN KEY)
do $$
begin
  insert into public.products (name, image, quantity, price, category_id)
  values ('Orphan Test', 'https://placehold.co/1.png', '1 unit', 10, -1);
  raise exception 'FAIL: orphan product was accepted';
exception
  when foreign_key_violation then raise notice 'PASS 2: invalid category_id rejected (%).', sqlerrm;
end $$;

-- 3. Required fields cannot be null (NOT NULL)
do $$
begin
  insert into public.category (name, image) values (null, 'https://placehold.co/1.png');
  raise exception 'FAIL: null category name was accepted';
exception
  when not_null_violation then raise notice 'PASS 3: null name rejected (%).', sqlerrm;
end $$;

-- 4. Duplicate category name is rejected (UNIQUE)
do $$
begin
  insert into public.category (name, image) values ('Constraint Test Category 4', 'https://placehold.co/1.png');
  insert into public.category (name, image) values ('Constraint Test Category 4', 'https://placehold.co/2.png');
  raise exception 'FAIL: duplicate category name was accepted';
exception
  when unique_violation then raise notice 'PASS 4: duplicate name rejected (%).', sqlerrm;
end $$;

-- 5. A referenced category cannot be deleted (ON DELETE RESTRICT)
do $$
declare tmp_cat bigint;
begin
  insert into public.category (name, image)
  values ('Constraint Test Category 5', 'https://placehold.co/1.png') returning id into tmp_cat;
  insert into public.products (name, image, quantity, price, category_id)
  values ('Restrict Test Product', 'https://placehold.co/1.png', '1 unit', 10, tmp_cat);
  delete from public.category where id = tmp_cat;
  raise exception 'FAIL: referenced category was deleted';
exception
  when restrict_violation or foreign_key_violation then raise notice 'PASS 5: referenced category delete rejected (%).', sqlerrm;
end $$;

-- 6. Generated IDs: a new row receives an id without supplying one.
--    (Inserted and then rolled back by raising, so nothing is kept.)
do $$
declare new_id bigint;
begin
  insert into public.category (name, image)
  values ('Generated Id Test', 'https://placehold.co/1.png') returning id into new_id;
  raise exception 'rollback-marker %', new_id;
exception
  when raise_exception then
    if sqlerrm like 'rollback-marker %' then
      raise notice 'PASS 6: generated id % assigned (row rolled back).', split_part(sqlerrm, ' ', 2);
    else
      raise;
    end if;
end $$;
