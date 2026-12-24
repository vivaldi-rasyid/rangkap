// Each step runs once, in order. Add new steps at the end and never change one that has run.
export const steps: string[] = [
	/* sql */ `
	create table house (
		id uuid primary key default gen_random_uuid(),
		name text not null check (length(name) between 1 and 60),
		time_zone text not null,
		next_no int not null default 1,
		created_at timestamptz not null default now(),
		expires_at timestamptz not null
	);
	create index on house (expires_at);

	create table member (
		id uuid primary key default gen_random_uuid(),
		house_id uuid not null references house on delete cascade,
		position int not null,
		name text not null check (length(name) between 1 and 30),
		payday smallint not null default 28 check (payday between 1 and 31),
		left_on date,
		unique (house_id, id)
	);
	create unique index on member (house_id, lower(name)) where left_on is null;

	create table session (
		token_hash text primary key,
		house_id uuid not null,
		member_id uuid not null,
		foreign key (house_id, member_id) references member (house_id, id) on delete cascade
	);

	-- One line on the pad: a job, what it cost, and who shares it. A payback is a line too: the person who owed money
	-- paid, and all of it was for the person who gets it. That way one sum gives every balance.
	-- References to people include the house, so a line can never point at someone in another house.
	create table line (
		id uuid primary key default gen_random_uuid(),
		house_id uuid not null references house on delete cascade,
		no int not null,
		kind text not null default 'job' check (kind in ('job', 'payback')),
		title text not null check (length(title) between 1 and 80),
		category text not null default 'home' check (category in ('home', 'food', 'bills', 'transport', 'fun', 'other')),
		due_on date,
		repeats text not null default 'none' check (repeats in ('none', 'weekly', 'monthly')),
		repeat_day smallint check (repeat_day between 1 and 31),
		doer uuid,
		split_mode text not null default 'even' check (split_mode in ('even', 'parts', 'exact')),
		estimate bigint check (estimate between 1 and 1000000000000),
		amount bigint check (amount between 1 and 1000000000000),
		paid_by uuid,
		done_on date,
		done_by uuid,
		follows uuid references line on delete set null,
		version int not null default 1,
		changed_by uuid not null,
		changed_at timestamptz not null default now(),
		unique (house_id, id),
		unique (house_id, no),
		foreign key (house_id, doer) references member (house_id, id),
		foreign key (house_id, paid_by) references member (house_id, id),
		foreign key (house_id, done_by) references member (house_id, id),
		foreign key (house_id, changed_by) references member (house_id, id),
		check ((amount is null) = (paid_by is null)),
		check ((done_on is null) = (done_by is null)),
		check (amount is null or done_on is not null),
		check (repeats = 'none' or (due_on is not null and repeat_day is not null)),
		check (kind = 'job' or amount is not null)
	);
	create index on line (house_id, done_on);

	-- "value" is what someone typed (a number of parts, or an exact amount). "amount" is what it comes to in rupiah.
	create table share (
		line_id uuid not null,
		house_id uuid not null,
		member_id uuid not null,
		value bigint not null check (value between 1 and 1000000000000),
		amount bigint not null check (amount >= 0),
		primary key (line_id, member_id),
		foreign key (house_id, line_id) references line (house_id, id) on delete cascade,
		foreign key (house_id, member_id) references member (house_id, id)
	);
	create index on share (house_id, member_id);

	-- The last guard on the money: a transaction that leaves shares not adding up to the line's cost can't be saved.
	create function check_shares() returns trigger language plpgsql as $$
	declare target uuid; cost bigint; shared bigint;
	begin
		if tg_table_name = 'line' then target := new.id;
		elsif tg_op = 'DELETE' then target := old.line_id;
		else target := new.line_id;
		end if;
		select coalesce(amount, estimate, 0) into cost from line where id = target;
		if not found then return null; end if;
		select coalesce(sum(amount), 0) into shared from share where line_id = target;
		if shared <> cost then
			raise exception 'the shares add up to %, but the line costs %', shared, cost using errcode = 'check_violation';
		end if;
		return null;
	end $$;
	create constraint trigger line_shares after insert or update on line deferrable initially deferred for each row execute function check_shares();
	create constraint trigger share_shares after insert or update or delete on share deferrable initially deferred for each row execute function check_shares();

	-- Money only its owner can see: pay coming in, and things bought for themselves.
	create table pocket (
		id uuid primary key default gen_random_uuid(),
		house_id uuid not null,
		member_id uuid not null,
		title text not null check (length(title) between 1 and 80),
		category text not null default 'other' check (category in ('home', 'food', 'bills', 'transport', 'fun', 'other')),
		amount bigint not null check (amount <> 0 and abs(amount) <= 1000000000000),
		on_day date not null,
		foreign key (house_id, member_id) references member (house_id, id) on delete cascade
	);
	create index on pocket (member_id, on_day);

	create table demo_visit (visitor text not null, at timestamptz not null default now());
	create index on demo_visit (visitor, at);
	`
];
