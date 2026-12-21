-- Lessons are read in short parts; remember how far the user got, on every device.
alter table concept_progress add column parts_read int not null default 0;
alter table concept_progress add column last_part_at timestamp with time zone;
