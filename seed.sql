-- =====================================
-- 1️⃣ CREACIÓN DE TABLAS
-- =====================================

-- Tabla de perfiles (usuarios)
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text check (role in ('admin', 'user')) default 'user',
  created_at timestamp default now()
);

-- Tabla de categorías
create table categories (
  id bigserial primary key,
  name text not null,
  description text
);

-- Tabla de productos
create table products (
  id bigserial primary key,
  name text not null,
  description text,
  price numeric(10,2) not null,
  stock int check (stock >= 0),
  category_id bigint references categories(id),
  is_active boolean default true
);

-- Carrito y items
create table carts (
  id bigserial primary key,
  user_id uuid references profiles(id) on delete cascade,
  created_at timestamp default now()
);

create table cart_items (
  id bigserial primary key,
  cart_id bigint references carts(id) on delete cascade,
  product_id bigint references products(id),
  quantity int check (quantity > 0)
);

-- Pedidos y items
create table orders (
  id bigserial primary key,
  user_id uuid references profiles(id) on delete cascade,
  total numeric(10,2),
  status text default 'pending',
  created_at timestamp default now()
);

create table order_items (
  id bigserial primary key,
  order_id bigint references orders(id) on delete cascade,
  product_id bigint references products(id),
  quantity int check (quantity > 0),
  price numeric(10,2)
);

-- =====================================
-- 2️⃣ ACTIVAR RLS
-- =====================================
alter table profiles enable row level security;
alter table carts enable row level security;
alter table cart_items enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;

-- =====================================
-- 3️⃣ POLÍTICAS DE SEGURIDAD
-- =====================================

-- PERFIL: cada usuario solo ve su perfil
create policy "select_own_profile"
on profiles
for select
using (auth.uid() = id);

create policy "update_own_profile"
on profiles
for update
using (auth.uid() = id)
with check (auth.uid() = id);

-- CARRITOS: solo el dueño puede ver o modificar
create policy "select_own_cart"
on carts
for select
using (user_id = auth.uid());

create policy "insert_own_cart"
on carts
for insert
with check (user_id = auth.uid());

-- CART ITEMS
create policy "select_cart_items"
on cart_items
for select
using (
  exists (select 1 from carts c where c.id = cart_items.cart_id and c.user_id = auth.uid())
);

create policy "insert_cart_items"
on cart_items
for insert
with check (
  exists (select 1 from carts c where c.id = cart_items.cart_id and c.user_id = auth.uid())
);

create policy "update_cart_items"
on cart_items
for update
using (
  exists (select 1 from carts c where c.id = cart_items.cart_id and c.user_id = auth.uid())
)
with check (
  exists (select 1 from carts c where c.id = cart_items.cart_id and c.user_id = auth.uid())
);

create policy "delete_cart_items"
on cart_items
for delete
using (
  exists (select 1 from carts c where c.id = cart_items.cart_id and c.user_id = auth.uid())
);

-- PEDIDOS: solo los del usuario
create policy "select_own_orders"
on orders
for select
using (user_id = auth.uid());

create policy "insert_own_orders"
on orders
for insert
with check (user_id = auth.uid());

-- ADMIN puede ver todo (rol dentro del JWT)
create policy "admin_full_access"
on products
for all
using (auth.jwt() ->> 'role' = 'admin')
with check (auth.jwt() ->> 'role' = 'admin');

-- Público solo puede ver productos activos
create policy "public_view_active_products"
on products
for select
using (is_active = true);

-- =====================================
-- 4️⃣ DATOS DE PRUEBA (opcional)
-- =====================================
insert into categories (name, description) values
('Acción', 'Juegos de acción y aventura'),
('Deportes', 'Juegos deportivos'),
('Estrategia', 'Juegos de estrategia y simulación');

insert into products (name, description, price, stock, category_id, is_active)
values
('Call of Duty: MW3', 'Juego de disparos.', 59.99, 20, 1, true),
('FIFA 25', 'Simulador de fútbol.', 69.99, 15, 2, true),
('Age of Empires IV', 'Estrategia en tiempo real.', 49.99, 10, 3, true);
