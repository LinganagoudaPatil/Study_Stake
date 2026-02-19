
-- Profiles table for wallet-based users
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  wallet_address TEXT NOT NULL UNIQUE,
  display_name TEXT,
  total_earned NUMERIC DEFAULT 0,
  sessions_attended INTEGER DEFAULT 0,
  sessions_created INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Everyone can read profiles
CREATE POLICY "Profiles are publicly readable"
  ON public.profiles FOR SELECT USING (true);

-- Anyone can insert (wallet-based auth, no Supabase Auth)
CREATE POLICY "Anyone can create a profile"
  ON public.profiles FOR INSERT WITH CHECK (true);

-- Only the profile owner can update (matched by wallet in app logic)
CREATE POLICY "Anyone can update profiles"
  ON public.profiles FOR UPDATE USING (true);

-- Study sessions table
CREATE TABLE public.study_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  subject TEXT NOT NULL,
  description TEXT,
  date_time TIMESTAMPTZ NOT NULL,
  location TEXT NOT NULL,
  location_type TEXT NOT NULL DEFAULT 'physical' CHECK (location_type IN ('physical', 'virtual')),
  stake_amount NUMERIC NOT NULL DEFAULT 0.1,
  max_participants INTEGER NOT NULL DEFAULT 8,
  host_wallet TEXT NOT NULL,
  host_name TEXT,
  status TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'active', 'completed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Sessions are publicly readable"
  ON public.study_sessions FOR SELECT USING (true);

CREATE POLICY "Anyone can create sessions"
  ON public.study_sessions FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can update sessions"
  ON public.study_sessions FOR UPDATE USING (true);

-- Session participants table
CREATE TABLE public.session_participants (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES public.study_sessions(id) ON DELETE CASCADE,
  wallet_address TEXT NOT NULL,
  display_name TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'attended', 'missed')),
  tx_id TEXT,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.session_participants ENABLE ROW LEVEL SECURITY;

-- Add unique constraint to prevent duplicate joins
ALTER TABLE public.session_participants 
  ADD CONSTRAINT unique_session_participant UNIQUE (session_id, wallet_address);

CREATE POLICY "Participants are publicly readable"
  ON public.session_participants FOR SELECT USING (true);

CREATE POLICY "Anyone can join sessions"
  ON public.session_participants FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can update participants"
  ON public.session_participants FOR UPDATE USING (true);

CREATE POLICY "Anyone can leave sessions"
  ON public.session_participants FOR DELETE USING (true);

-- Updated_at trigger
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_sessions_updated_at
  BEFORE UPDATE ON public.study_sessions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Enable realtime for sessions and participants
ALTER PUBLICATION supabase_realtime ADD TABLE public.study_sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.session_participants;
