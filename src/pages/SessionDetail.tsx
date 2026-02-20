import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useEffect } from "react";
import { useSession, useJoinSession, useSetDistributionTxId, useUpdateParticipantStatus } from "@/hooks/useStudySessions";
import { useWallet } from "@/contexts/WalletContext";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { QRCodeSVG } from "qrcode.react";
import { format } from "date-fns";
import { truncateAddress } from "@/lib/algorand";
import {
  ArrowLeft,
  Clock,
  Users,
  Coins,
  Video,
  Building2,
  CheckCircle2,
  XCircle,
  Shield,
  QrCode,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import { useLocalNetworkUrl } from "@/lib/useLocalNetworkUrl";
import { distributeToAttendees } from "@/lib/staking";

const SessionDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { address, connected, peraWallet, displayAddress } = useWallet();
  const [showQR, setShowQR] = useState(false);
  const [staking, setStaking] = useState(false);
  const [distributing, setDistributing] = useState(false);

  const { data, isLoading } = useSession(id);
  const joinSession = useJoinSession();
  const setDistributionTxId = useSetDistributionTxId();
  const updateParticipantStatus = useUpdateParticipantStatus();
  const { localUrl: localCheckInUrl, loading: localUrlLoading } = useLocalNetworkUrl(
    id ? `/checkin/${id}` : ""
  );

  // Real-time participant updates when QR is shown (host sees check-ins live)
  useEffect(() => {
    if (!id || !showQR) return;
    const channel = supabase
      .channel(`session-participants-${id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "session_participants",
          filter: `session_id=eq.${id}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["session", id] });
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [id, showQR, queryClient]);

  if (isLoading) {
    return (
      <div className="min-h-screen pt-24 flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-primary animate-spin" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen pt-24 flex items-center justify-center">
        <p className="text-muted-foreground">Session not found</p>
      </div>
    );
  }

  const { session, participants } = data;
  const isHost = address && session.host_wallet && address.toLowerCase() === session.host_wallet.toLowerCase();
  const isCompleted = session.status === "completed";
  const isParticipant = participants.some(
    (p) => p.wallet_address && address && p.wallet_address.toLowerCase() === address.toLowerCase()
  );
  const attendedCount = participants.filter((p) => p.status === "attended").length;
  const missedCount = participants.filter((p) => p.status === "missed").length;
  const stakeAmount = Number(session.stake_amount);
  const sharePerAttendee = attendedCount > 0 ? (missedCount * stakeAmount) / attendedCount : 0;
  const payoutPerAttendee = stakeAmount + sharePerAttendee;
  const distributionTxId = (session as { distribution_tx_id?: string | null }).distribution_tx_id;

  const handleJoin = async () => {
    if (!address || !id) return;
    setStaking(true);
    try {
      const { stakeAlgo } = await import("@/lib/staking");
      const result = await stakeAlgo(peraWallet, address, Number(session.stake_amount), session.id);
      if (result.success) {
        await joinSession.mutateAsync({
          session_id: session.id,
          wallet_address: address,
          display_name: displayAddress,
          tx_id: result.txId,
        });
        toast.success("Successfully joined and staked!", {
          description: `TxID: ${result.txId?.slice(0, 12)}...`,
        });
      }
    } catch (err: any) {
      toast.error("Failed to join", { description: err?.message });
    } finally {
      setStaking(false);
    }
  };

  const handleDistribute = async () => {
    if (!address || !isHost || attendedCount === 0) return;
    const attended = participants.filter((p) => p.status === "attended");
    const payments = attended.map((p) => ({
      toAddress: p.wallet_address,
      amountInAlgo: payoutPerAttendee,
    }));
    setDistributing(true);
    try {
      const result = await distributeToAttendees(peraWallet, address, payments, session.id);
      if (result.success && result.txId) {
        try {
          await setDistributionTxId.mutateAsync({ sessionId: session.id, txId: result.txId });
        } catch {
          // Column might not exist yet; payment still succeeded
        }
      }
    } finally {
      setDistributing(false);
    }
  };

  return (
    <div className="min-h-screen pt-24 pb-12 px-4">
      <div className="max-w-3xl mx-auto">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(-1)}
          className="text-muted-foreground hover:text-foreground mb-6"
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back
        </Button>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span
                  className={`text-xs font-mono px-2.5 py-1 rounded-full ${
                    isCompleted ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary"
                  }`}
                >
                  {session.status.toUpperCase()}
                </span>
                {isHost && (
                  <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-accent/10 text-accent">
                    HOST
                  </span>
                )}
              </div>
              <h1 className="text-3xl font-bold">{session.subject}</h1>
            </div>
            <div className="text-right shrink-0">
              <p className="text-2xl font-bold font-mono text-primary">{session.stake_amount} ALGO</p>
              <p className="text-xs text-muted-foreground">per participant</p>
            </div>
          </div>

          <div className="glass rounded-xl p-6 mb-6">
            <p className="text-muted-foreground mb-6">{session.description}</p>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="flex items-center gap-3 text-sm">
                <Clock className="w-5 h-5 text-primary shrink-0" />
                <span>{format(new Date(session.date_time), "EEEE, MMM d · h:mm a")}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                {session.location_type === "virtual" ? (
                  <Video className="w-5 h-5 text-primary shrink-0" />
                ) : (
                  <Building2 className="w-5 h-5 text-primary shrink-0" />
                )}
                <span className="truncate">{session.location}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Users className="w-5 h-5 text-primary shrink-0" />
                <span>{participants.length}/{session.max_participants} participants</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Shield className="w-5 h-5 text-primary shrink-0" />
                <span className="font-mono">
                  Total staked: {(participants.length * Number(session.stake_amount)).toFixed(1)} ALGO
                </span>
              </div>
            </div>
          </div>

          {!isCompleted && connected && (
            <div className="flex flex-wrap gap-3 mb-6">
              {!isParticipant && (
                <Button
                  onClick={handleJoin}
                  disabled={staking}
                  className="bg-primary text-primary-foreground hover:bg-primary/90 glow"
                >
                  <Coins className="w-4 h-4 mr-2" />
                  {staking ? "Signing Transaction..." : `Stake ${session.stake_amount} ALGO & Join`}
                </Button>
              )}
              {isHost && (
                <Button variant="outline" onClick={() => setShowQR(!showQR)} className="border-border">
                  <QrCode className="w-4 h-4 mr-2" />
                  {showQR ? "Hide" : "Show"} Check-in QR
                </Button>
              )}
            </div>
          )}

          {showQR && (() => {
            // QR MUST always point to the deployed app, never Lovable editor/preview URLs
            const DEPLOYED_APP_URL = "https://44dc65ac-ed97-4f3f-b198-b8e135baaa96.lovableproject.com";
            const envAppUrl = (import.meta.env.VITE_APP_URL as string | undefined)?.replace(/\/$/, "");
            const origin = typeof window !== "undefined" ? window.location.origin : "";
            
            // Detect if we're on Lovable editor/preview (lovable.dev or preview URLs)
            const isLovableEditor = /lovable\.dev$/i.test(origin) || /preview\.lovable/i.test(origin);
            
            // For QR code: always use deployed app URL unless we're on localhost (for local dev)
            const isLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
            
            let baseUrl: string;
            if (isLocalhost) {
              // Local dev: use env var or detected local IP, fallback to localhost
              baseUrl = envAppUrl || (localCheckInUrl?.split("/checkin")[0] || origin);
            } else {
              // Production: always use deployed app URL to avoid editor/preview URLs
              baseUrl = envAppUrl || DEPLOYED_APP_URL;
            }
            
            const port = window.location.port || (window.location.protocol === "https:" ? "443" : "80");
            const isStrictLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(baseUrl);
            
            // When on localhost, use detected local IP so students on same WiFi can scan the QR
            const checkInUrl =
              isStrictLocalhost && localCheckInUrl
                ? localCheckInUrl
                : `${baseUrl}/checkin/${session.id}`;

            return (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="glass rounded-xl p-8 mb-6 flex flex-col items-center"
              >
                {isStrictLocalhost && localUrlLoading && (
                  <div className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    Detecting your network so students can scan from their phones…
                  </div>
                )}
                {isStrictLocalhost && !localUrlLoading && localCheckInUrl && (
                  <div className="mb-4 p-4 rounded-lg bg-green-500/10 border border-green-500/30 text-left w-full max-w-sm">
                    <p className="text-sm font-medium text-green-700 dark:text-green-400 mb-1">
                      Students on same WiFi can scan below
                    </p>
                    <p className="text-xs text-muted-foreground">
                      This QR uses your network address. Make sure phones are on the same WiFi as this computer.
                    </p>
                  </div>
                )}
                {isStrictLocalhost && !localUrlLoading && !localCheckInUrl && (
                  <div className="mb-4 p-4 rounded-lg bg-amber-500/10 border border-amber-500/30 text-left w-full max-w-sm">
                    <p className="text-sm font-medium text-amber-700 dark:text-amber-400 mb-1">
                      Could not detect network—use manual step
                    </p>
                    <p className="text-xs text-muted-foreground mb-2">
                      Open this app using your computer&apos;s IP so the QR works from phones:{" "}
                      <span className="font-mono bg-muted px-1 rounded">http://YOUR_IP:{port}</span>. Find your IP with Windows <code className="font-mono bg-muted px-1 rounded">ipconfig</code> or Mac/Linux <code className="font-mono bg-muted px-1 rounded">ifconfig</code>, then reload at that URL.
                    </p>
                    <a
                      href={`${baseUrl}/checkin/${session.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-primary underline break-all"
                    >
                      Open check-in on this device
                    </a>
                  </div>
                )}
                <p className="text-sm text-muted-foreground mb-4">Participants scan this to check in</p>
                <div className="bg-foreground p-4 rounded-xl">
                  <QRCodeSVG value={checkInUrl} size={200} level="H" />
                </div>
                <p className="text-xs text-muted-foreground font-mono mt-3 break-all text-center max-w-[320px]">
                  {checkInUrl}
                </p>
                {!checkInUrl.includes("44dc65ac-ed97-4f3f-b198-b8e135baaa96.lovableproject.com") && 
                 !checkInUrl.includes("localhost") && 
                 !checkInUrl.includes("192.168") && 
                 !checkInUrl.includes("127.0.0.1") && (
                  <p className="text-xs text-amber-600 dark:text-amber-400 mt-2 text-center max-w-[320px]">
                    ⚠️ QR points to: {new URL(checkInUrl).origin}. Make sure this is your deployed app URL.
                  </p>
                )}
              </motion.div>
            );
          })()}

          <div className="glass rounded-xl p-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              Participants ({participants.length})
            </h3>
            {participants.length === 0 ? (
              <p className="text-sm text-muted-foreground">No participants yet. Be the first to join!</p>
            ) : (
              <div className="space-y-2">
                {participants.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 border border-border"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                        {(p.display_name || p.wallet_address).charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{p.display_name || truncateAddress(p.wallet_address)}</p>
                        <p className="text-xs font-mono text-muted-foreground">{truncateAddress(p.wallet_address)}</p>
                      </div>
                    </div>
                    <div>
                      {p.status === "attended" && (
                        <span className="flex items-center gap-1 text-xs text-success">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Attended
                        </span>
                      )}
                      {p.status === "missed" && (
                        <span className="flex items-center gap-1 text-xs text-destructive">
                          <XCircle className="w-3.5 h-3.5" /> Missed
                        </span>
                      )}
                      {p.status === "confirmed" && (
                        <span className="flex items-center gap-2">
                          <span className="text-xs text-primary font-mono">Confirmed</span>
                          {isHost && isCompleted && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 text-xs text-destructive hover:text-destructive"
                              onClick={() =>
                                updateParticipantStatus.mutate({
                                  participant_id: p.id,
                                  status: "missed",
                                  session_id: session.id,
                                })
                              }
                            >
                              Mark missed
                            </Button>
                          )}
                        </span>
                      )}
                      {p.status === "pending" && (
                        <span className="text-xs text-muted-foreground">Pending</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {isCompleted && missedCount > 0 && attendedCount > 0 && (
              <div className="mt-4 space-y-3">
                <div className="p-4 rounded-lg bg-primary/5 border border-primary/10">
                  <p className="text-sm">
                    <span className="text-primary font-mono font-semibold">
                      {sharePerAttendee.toFixed(2)} ALGO
                    </span>{" "}
                    <span className="text-muted-foreground">
                      extra per attendee from {missedCount} no-show{missedCount > 1 ? "s" : ""} (stake + share)
                    </span>
                  </p>
                </div>
                {isHost && !distributionTxId && (
                  <Button
                    onClick={handleDistribute}
                    disabled={distributing || !connected}
                    className="w-full sm:w-auto"
                  >
                    {distributing ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Sending…
                      </>
                    ) : (
                      <>
                        <Coins className="w-4 h-4 mr-2" />
                        Distribute {payoutPerAttendee.toFixed(2)} ALGO to each attendee ({attendedCount})
                      </>
                    )}
                  </Button>
                )}
                {isHost && distributionTxId && (
                  <p className="text-sm text-success flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    Distribution sent. TxID: {distributionTxId.slice(0, 8)}…
                  </p>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default SessionDetail;
