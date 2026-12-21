-- How many days a week the owner promised to train.
alter table app_user add column weekly_goal integer not null default 5 check (weekly_goal between 1 and 7);
