import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSession, useUpdateParticipantStatus, useJoinSession } from "@/hooks/useStudySessions";
import { useWallet } from "@/contexts/WalletContext";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Loader2, AlertCircle, RefreshCw, Users, Coins } from "lucide-react";
import { toast } from "sonner";
import { truncateAddress } from "@/lib/algorand";

const LOADING_TIMEOUT_MS = 5000;

const CheckIn = () => {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { address, connected, connect, peraWallet, displayAddress } = useWallet();
  const [checkedIn, setCheckedIn] = useState(false);
  const [showRetry, setShowRetry] = useState(false);
  const [joining, setJoining] = useState(false);

  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch, isFetching } = useSession(sessionId);
  const updateStatus = useUpdateParticipantStatus();
  const joinSession = useJoinSession();

  // After a short timeout, show retry so user isn't stuck on spinner
  useEffect(() => {
    if (!isLoading) {
      setShowRetry(false);
      return;
    }
    const t = setTimeout(() => setShowRetry(true), LOADING_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, [isLoading]);

  const handleRetry = () => {
    setShowRetry(false);
    refetch();
  };

  if (isLoading && !data) {
    return (
      <div className="min-h-screen pt-24 flex flex-col items-center justify-center gap-6 px-4">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
        <p className="text-sm text-muted-foreground text-center">Loading check-in…</p>
        {showRetry && (
          <div className="flex flex-col items-center gap-2">
            <p className="text-xs text-muted-foreground text-center">
              Taking longer than usual?
            </p>
            <Button variant="outline" size="sm" onClick={handleRetry} disabled={isFetching}>
              <RefreshCw className={`w-4 h-4 mr-2 ${isFetching ? "animate-spin" : ""}`} />
              Retry
            </Button>
          </div>
        )}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="min-h-screen pt-24 flex flex-col items-center justify-center gap-6 px-4">
        <AlertCircle className="w-12 h-12 text-destructive" />
        <p className="text-muted-foreground text-center">Could not load session.</p>
        <Button variant="outline" onClick={() => refetch()}>
          Try again
        </Button>
        <Button variant="ghost" onClick={() => navigate("/dashboard")}>
          Dashboard
        </Button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen pt-24 flex flex-col items-center justify-center gap-4 px-4">
        <AlertCircle className="w-12 h-12 text-muted-foreground" />
        <p className="text-muted-foreground text-center">
          Session not found. The QR code might be invalid or the session was deleted.
        </p>
        <p className="text-xs text-muted-foreground text-center mt-2">
          Session ID: {sessionId || "unknown"}
        </p>
        <Button variant="outline" onClick={() => navigate("/dashboard")}>
          Go to Dashboard
        </Button>
      </div>
    );
  }

  const { session, participants } = data;
  const participant = participants.find(
    (p) => p.wallet_address && address && p.wallet_address.toLowerCase() === address.toLowerCase()
  );
  const alreadyAttended = participant?.status === "attended" || checkedIn;

  const handleJoin = async () => {
    if (!address || !sessionId) return;
    setJoining(true);
    try {
      const { stakeAlgo } = await import("@/lib/staking");
      const result = await stakeAlgo(peraWallet, address, Number(session.stake_amount), sessionId);
      if (result.success) {
        await joinSession.mutateAsync({
          session_id: sessionId,
          wallet_address: address,
          display_name: displayAddress,
          tx_id: result.txId,
        });
        toast.success("Successfully joined!", {
          description: `You've staked ${session.stake_amount} ALGO and joined the session.`,
        });
        queryClient.invalidateQueries({ queryKey: ["session", sessionId] });
      }
    } catch (err: any) {
      toast.error("Failed to join", { description: err?.message });
    } finally {
      setJoining(false);
    }
  };

  const handleCheckIn = async () => {
    if (!participant || !sessionId) return;
    const CHECKIN_TIMEOUT_MS = 15000;
    try {
      await Promise.race([
        updateStatus.mutateAsync({
          participant_id: participant.id,
          status: "attended",
          session_id: sessionId,
        }),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Check-in timed out. Try again.")), CHECKIN_TIMEOUT_MS)
        ),
      ]);
      setCheckedIn(true);
      queryClient.invalidateQueries({ queryKey: ["session", sessionId] });
      toast.success("You're checked in!", {
        description: "Your attendance has been recorded.",
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Check-in failed";
      toast.error("Check-in failed", { description: message });
    }
  };

  if (!connected) {
    return (
      <div className="min-h-screen pt-24 flex flex-col items-center justify-center gap-6 px-4">
        <div className="glass rounded-xl p-8 max-w-sm w-full text-center">
          <p className="text-muted-foreground mb-6">
            Connect your wallet to check in for this session.
          </p>
          <Button onClick={connect} className="w-full">
            Connect Wallet
          </Button>
          <Button
            variant="ghost"
            className="w-full mt-3"
            onClick={() => navigate(`/session/${sessionId}`)}
          >
            View session instead
          </Button>
        </div>
      </div>
    );
  }

  if (!participant) {
    return (
      <div className="min-h-screen pt-24 pb-12 px-4">
        <div className="max-w-2xl mx-auto">
          <div className="glass rounded-xl p-8 mb-6">
            <h1 className="text-2xl font-bold mb-2">{session.subject}</h1>
            <p className="text-muted-foreground mb-6">{session.description || "Join this study session"}</p>
            <div className="flex items-center gap-4 mb-6 text-sm">
              <span className="font-mono text-primary font-semibold">{session.stake_amount} ALGO</span>
              <span className="text-muted-foreground">stake required</span>
            </div>
            <div className="mb-6">
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <Users className="w-4 h-4" />
                Participants ({participants.length}/{session.max_participants})
              </h3>
              {participants.length === 0 ? (
                <p className="text-sm text-muted-foreground">No one has joined yet. Be the first!</p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {participants.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between p-2 rounded-lg bg-secondary/50 text-sm"
                    >
                      <span className="font-medium">
                        {p.display_name || truncateAddress(p.wallet_address)}
                      </span>
                      <span className="text-xs text-muted-foreground capitalize">{p.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <Button
              onClick={handleJoin}
              disabled={joining || !connected}
              className="w-full"
            >
              {joining ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Joining...
                </>
              ) : !connected ? (
                "Connect wallet to join"
              ) : (
                <>
                  <Coins className="w-4 h-4 mr-2" />
                  Join & Stake {session.stake_amount} ALGO
                </>
              )}
            </Button>
            {!connected && (
              <Button variant="outline" className="w-full mt-3" onClick={connect}>
                Connect Wallet
              </Button>
            )}
            <Button
              variant="ghost"
              className="w-full mt-3"
              onClick={() => navigate(`/session/${sessionId}`)}
            >
              View full session details
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (alreadyAttended) {
    return (
      <div className="min-h-screen pt-24 flex flex-col items-center justify-center gap-6 px-4">
        <div className="glass rounded-xl p-8 max-w-sm w-full text-center">
          <CheckCircle2 className="w-16 h-16 text-success mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">You're checked in</h2>
          <p className="text-muted-foreground mb-6">
            Your attendance for &quot;{session.subject}&quot; has been recorded.
          </p>
          <Button variant="outline" onClick={() => navigate(`/session/${sessionId}`)}>
            View session
          </Button>
        </div>
      </div>
    );
  }

  if (participant.status !== "confirmed") {
    return (
      <div className="min-h-screen pt-24 flex flex-col items-center justify-center gap-6 px-4">
        <div className="glass rounded-xl p-8 max-w-sm w-full text-center">
          <p className="text-muted-foreground mb-6">
            Your status is &quot;{participant.status}&quot;. Only confirmed participants can check in.
          </p>
          <Button variant="outline" onClick={() => navigate(`/session/${sessionId}`)}>
            View session
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-24 pb-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="glass rounded-xl p-8 mb-6">
          <h1 className="text-2xl font-bold mb-2">{session.subject}</h1>
          <p className="text-muted-foreground mb-6">{session.description || "Check in for this session"}</p>
          <div className="mb-6">
            <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
              <Users className="w-4 h-4" />
              Participants ({participants.length}/{session.max_participants})
            </h3>
            {participants.length === 0 ? (
              <p className="text-sm text-muted-foreground">No participants yet.</p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {participants.map((p) => (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between p-2 rounded-lg text-sm ${
                      p.wallet_address?.toLowerCase() === address?.toLowerCase()
                        ? "bg-primary/10 border border-primary/20"
                        : "bg-secondary/50"
                    }`}
                  >
                    <span className="font-medium">
                      {p.display_name || truncateAddress(p.wallet_address)}
                    </span>
                    <span className="text-xs flex items-center gap-1">
                      {p.status === "attended" && (
                        <>
                          <CheckCircle2 className="w-3 h-3 text-success" />
                          <span className="text-success">Attended</span>
                        </>
                      )}
                      {p.status === "missed" && (
                        <>
                          <AlertCircle className="w-3 h-3 text-destructive" />
                          <span className="text-destructive">Missed</span>
                        </>
                      )}
                      {p.status === "confirmed" && (
                        <span className="text-primary">Confirmed</span>
                      )}
                      {p.status === "pending" && (
                        <span className="text-muted-foreground">Pending</span>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <Button
            onClick={handleCheckIn}
            disabled={updateStatus.isPending}
            className="w-full"
          >
            {updateStatus.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Checking in...
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4 mr-2" />
                Check in now
              </>
            )}
          </Button>
          <Button
            variant="ghost"
            className="w-full mt-3"
            onClick={() => navigate(`/session/${sessionId}`)}
          >
            View full session details
          </Button>
        </div>
      </div>
    </div>
  );
};

export default CheckIn;
