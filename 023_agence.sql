create table agency(id int primary key default 1 check(id = 1), is_open boolean not null default false, changed_by uuid references users(id), changed_at timestamptz not null default 'epoch');
insert into agency(id) values(1);
alter table agency enable row level security;
