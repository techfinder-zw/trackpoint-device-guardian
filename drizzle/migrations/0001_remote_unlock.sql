-- Allow the owner to queue an "unlock" command, which lifts a remote (anti-theft)
-- lock on the phone. It never lifts the bedtime lock: that still needs a PC code.
alter table public.device_commands drop constraint if exists device_commands_command_check;--> statement-breakpoint
alter table public.device_commands
  add constraint device_commands_command_check check (command in ('ring', 'lock', 'unlock'));
