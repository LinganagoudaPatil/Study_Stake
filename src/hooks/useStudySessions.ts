import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export interface DbStudySession {
  id: string;
  subject: string;
  description: string | null;
  date_time: string;
  location: string;
  location_type: string;
  stake_amount: number;
  max_participants: number;
  host_wallet: string;
  host_name: string | null;
  status: string;
  distribution_tx_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbParticipant {
  id: string;
  session_id: string;
  wallet_address: string;
  display_name: string | null;
  status: string;
  tx_id: string | null;
  joined_at: string;
}

// Fetch all sessions
export const useSessions = (status?: string) => {
  return useQuery({
    queryKey: ["sessions", status],
    queryFn: async () => {
      let query = supabase
        .from("study_sessions")
        .select("*")
        .order("date_time", { ascending: true });

      if (status) {
        query = query.eq("status", status);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as DbStudySession[];
    },
  });
};

// Fetch single session with participants (two queries for reliability on mobile)
const SESSION_QUERY_TIMEOUT_MS = 15000;

export const useSession = (id: string | undefined) => {
  return useQuery({
    queryKey: ["session", id],
    enabled: !!id,
    staleTime: 30_000, // 30s
    retry: 1,
    queryFn: async () => {
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Request timed out")), SESSION_QUERY_TIMEOUT_MS)
      );

      const fetchPromise = (async () => {
        const { data: session, error: sessionError } = await supabase
          .from("study_sessions")
          .select("*")
          .eq("id", id!)
          .single();
        if (sessionError) throw sessionError;

        const { data: participants, error: partError } = await supabase
          .from("session_participants")
          .select("*")
          .eq("session_id", id!)
          .order("joined_at", { ascending: true });
        if (partError) throw partError;

        return {
          session: session as DbStudySession,
          participants: (participants || []) as DbParticipant[],
        };
      })();

      return Promise.race([fetchPromise, timeoutPromise]);
    },
  });
};

// Create a session
export const useCreateSession = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      subject: string;
      description?: string;
      date_time: string;
      location: string;
      location_type: string;
      stake_amount: number;
      max_participants: number;
      host_wallet: string;
      host_name?: string;
    }) => {
      const { data, error } = await supabase
        .from("study_sessions")
        .insert(input)
        .select()
        .single();

      if (error) throw error;

      // Also add host as a participant
      await supabase.from("session_participants").insert({
        session_id: data.id,
        wallet_address: input.host_wallet,
        display_name: input.host_name,
        status: "confirmed",
      });

      return data as DbStudySession;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
    },
  });
};

// Join a session
export const useJoinSession = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      session_id: string;
      wallet_address: string;
      display_name?: string;
      tx_id?: string;
    }) => {
      const { data, error } = await supabase
        .from("session_participants")
        .insert({
          session_id: input.session_id,
          wallet_address: input.wallet_address,
          display_name: input.display_name,
          status: "confirmed",
          tx_id: input.tx_id,
        })
        .select()
        .single();

      if (error) throw error;
      return data as DbParticipant;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["session", variables.session_id] });
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
    },
  });
};

// Update participant status (host marks attendance)
export const useUpdateParticipantStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      participant_id: string;
      status: string;
      session_id: string;
    }) => {
      const { error } = await supabase
        .from("session_participants")
        .update({ status: input.status })
        .eq("id", input.participant_id);

      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["session", variables.session_id] });
    },
  });
};

// Update session status
export const useUpdateSessionStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { id: string; status: string }) => {
      const { error } = await supabase
        .from("study_sessions")
        .update({ status: input.status })
        .eq("id", input.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
    },
  });
};

// Record distribution tx so we don't double-pay
export const useSetDistributionTxId = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { sessionId: string; txId: string }) => {
      const { error } = await supabase
        .from("study_sessions")
        .update({ distribution_tx_id: input.txId })
        .eq("id", input.sessionId);

      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["session", variables.sessionId] });
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
    },
  });
};

// Upsert profile
export const useUpsertProfile = () => {
  return useMutation({
    mutationFn: async (input: {
      wallet_address: string;
      display_name?: string;
    }) => {
      const { data, error } = await supabase
        .from("profiles")
        .upsert(input, { onConflict: "wallet_address" })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
  });
};
