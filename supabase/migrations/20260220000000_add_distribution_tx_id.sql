-- Record when host has distributed ALGO to attendees (missed stakes → attended)
ALTER TABLE public.study_sessions
  ADD COLUMN IF NOT EXISTS distribution_tx_id TEXT NULL;

COMMENT ON COLUMN public.study_sessions.distribution_tx_id IS 'Algorand tx id of the group payment that distributed stakes to attendees';
