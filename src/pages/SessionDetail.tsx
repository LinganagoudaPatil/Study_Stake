import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { mockSessions } from "@/data/mockData";
import { useWallet } from "@/contexts/WalletContext";
import { Button } from "@/components/ui/button";
import { QRCodeSVG } from "qrcode.react";
import { format } from "date-fns";
import {
  ArrowLeft,
  Clock,
  MapPin,
  Users,
  Coins,
  Video,
  Building2,
  CheckCircle2,
  XCircle,
  Shield,
  QrCode,
} from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

const SessionDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { address, connected, peraWallet } = useWallet();
  const [showQR, setShowQR] = useState(false);
  const [staking, setStaking] = useState(false);

  const session = mockSessions.find((s) => s.id === id);

  if (!session) {
    return (
      <div className="min-h-screen pt-24 flex items-center justify-center">
        <p className="text-muted-foreground">Session not found</p>
      </div>
    );
  }

  const isHost = address === session.hostWallet;
  const isCompleted = session.status === "completed";
  const isParticipant = session.participants.some((p) => p.wallet === address);
  const attendedCount = session.participants.filter((p) => p.status === "attended").length;
  const missedCount = session.participants.filter((p) => p.status === "missed").length;

  const handleJoin = async () => {
    if (!address) return;
    setStaking(true);
    try {
      const { stakeAlgo } = await import("@/lib/staking");
      const result = await stakeAlgo(peraWallet, address, session.stakeAmount, session.id);
      if (result.success) {
        toast.success("Successfully staked!", {
          description: `TxID: ${result.txId?.slice(0, 12)}...`,
        });
      }
    } finally {
      setStaking(false);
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
          {/* Header */}
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span
                  className={`text-xs font-mono px-2.5 py-1 rounded-full ${
                    isCompleted
                      ? "bg-muted text-muted-foreground"
                      : "bg-primary/10 text-primary"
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
              <p className="text-2xl font-bold font-mono text-primary">
                {session.stakeAmount} ALGO
              </p>
              <p className="text-xs text-muted-foreground">per participant</p>
            </div>
          </div>

          {/* Info Card */}
          <div className="glass rounded-xl p-6 mb-6">
            <p className="text-muted-foreground mb-6">{session.description}</p>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="flex items-center gap-3 text-sm">
                <Clock className="w-5 h-5 text-primary shrink-0" />
                <span>{format(session.dateTime, "EEEE, MMM d · h:mm a")}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                {session.locationType === "virtual" ? (
                  <Video className="w-5 h-5 text-primary shrink-0" />
                ) : (
                  <Building2 className="w-5 h-5 text-primary shrink-0" />
                )}
                <span className="truncate">{session.location}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Users className="w-5 h-5 text-primary shrink-0" />
                <span>
                  {session.participants.length}/{session.maxParticipants} participants
                </span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Shield className="w-5 h-5 text-primary shrink-0" />
                <span className="font-mono">
                  Total staked: {(session.participants.length * session.stakeAmount).toFixed(1)} ALGO
                </span>
              </div>
            </div>
          </div>

          {/* Actions */}
          {!isCompleted && connected && (
            <div className="flex flex-wrap gap-3 mb-6">
              {!isParticipant && (
                <Button
                  onClick={handleJoin}
                  disabled={staking}
                  className="bg-primary text-primary-foreground hover:bg-primary/90 glow"
                >
                  <Coins className="w-4 h-4 mr-2" />
                  {staking ? "Signing Transaction..." : `Stake ${session.stakeAmount} ALGO & Join`}
                </Button>
              )}
              {isHost && (
                <Button
                  variant="outline"
                  onClick={() => setShowQR(!showQR)}
                  className="border-border"
                >
                  <QrCode className="w-4 h-4 mr-2" />
                  {showQR ? "Hide" : "Show"} Check-in QR
                </Button>
              )}
            </div>
          )}

          {/* QR Code */}
          {showQR && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass rounded-xl p-8 mb-6 flex flex-col items-center"
            >
              <p className="text-sm text-muted-foreground mb-4">
                Participants scan this to check in
              </p>
              <div className="bg-foreground p-4 rounded-xl">
                <QRCodeSVG
                  value={`studystake://checkin/${session.id}`}
                  size={200}
                  level="H"
                />
              </div>
              <p className="text-xs text-muted-foreground font-mono mt-3">
                Session: {session.id}
              </p>
            </motion.div>
          )}

          {/* Participants */}
          <div className="glass rounded-xl p-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              Participants
            </h3>
            <div className="space-y-2">
              {session.participants.map((p) => (
                <div
                  key={p.wallet}
                  className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 border border-border"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                      {p.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{p.name}</p>
                      <p className="text-xs font-mono text-muted-foreground">{p.wallet}</p>
                    </div>
                  </div>
                  <div>
                    {p.status === "attended" && (
                      <span className="flex items-center gap-1 text-xs text-success">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Attended
                      </span>
                    )}
                    {p.status === "missed" && (
                      <span className="flex items-center gap-1 text-xs text-destructive">
                        <XCircle className="w-3.5 h-3.5" />
                        Missed
                      </span>
                    )}
                    {p.status === "confirmed" && (
                      <span className="text-xs text-primary font-mono">Confirmed</span>
                    )}
                    {p.status === "pending" && (
                      <span className="text-xs text-muted-foreground">Pending</span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Distribution summary for completed */}
            {isCompleted && missedCount > 0 && (
              <div className="mt-4 p-4 rounded-lg bg-primary/5 border border-primary/10">
                <p className="text-sm">
                  <span className="text-primary font-mono font-semibold">
                    {(missedCount * session.stakeAmount / attendedCount).toFixed(2)} ALGO
                  </span>{" "}
                  <span className="text-muted-foreground">
                    redistributed to each attendee from {missedCount} no-show{missedCount > 1 ? "s" : ""}
                  </span>
                </p>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default SessionDetail;
