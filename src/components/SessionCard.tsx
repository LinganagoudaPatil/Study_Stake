import { motion } from "framer-motion";
import { StudySession } from "@/types/studystake";
import { useNavigate } from "react-router-dom";
import { Clock, Users, MapPin, Coins, Video, Building2 } from "lucide-react";
import { format } from "date-fns";

interface SessionCardProps {
  session: StudySession;
  index: number;
}

const SessionCard = ({ session, index }: SessionCardProps) => {
  const navigate = useNavigate();
  const isCompleted = session.status === "completed";
  const attendedCount = session.participants.filter((p) => p.status === "attended").length;
  const missedCount = session.participants.filter((p) => p.status === "missed").length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      onClick={() => navigate(`/session/${session.id}`)}
      className="glass rounded-xl p-5 cursor-pointer group hover:border-primary/20 transition-all hover:glow"
    >
      {/* Status badge */}
      <div className="flex items-center justify-between mb-3">
        <span
          className={`text-xs font-mono px-2.5 py-1 rounded-full ${
            isCompleted
              ? "bg-muted text-muted-foreground"
              : "bg-primary/10 text-primary"
          }`}
        >
          {isCompleted ? "COMPLETED" : "UPCOMING"}
        </span>
        <div className="flex items-center gap-1 text-sm font-mono text-primary">
          <Coins className="w-3.5 h-3.5" />
          {session.stakeAmount} ALGO
        </div>
      </div>

      <h3 className="text-lg font-semibold mb-1 group-hover:text-primary transition-colors">
        {session.subject}
      </h3>
      <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
        {session.description}
      </p>

      <div className="space-y-2 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 shrink-0" />
          {format(session.dateTime, "MMM d, yyyy · h:mm a")}
        </div>
        <div className="flex items-center gap-2">
          {session.locationType === "virtual" ? (
            <Video className="w-4 h-4 shrink-0" />
          ) : (
            <Building2 className="w-4 h-4 shrink-0" />
          )}
          <span className="truncate">{session.location}</span>
        </div>
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 shrink-0" />
          {isCompleted ? (
            <span>
              <span className="text-success">{attendedCount} attended</span>
              {missedCount > 0 && (
                <span className="text-destructive"> · {missedCount} missed</span>
              )}
            </span>
          ) : (
            <span>
              {session.participants.length}/{session.maxParticipants} joined
            </span>
          )}
        </div>
      </div>

      {/* Host */}
      <div className="mt-4 pt-3 border-t border-border flex items-center justify-between">
        <span className="text-xs text-muted-foreground">
          Host: <span className="font-mono text-foreground">{session.hostName}</span>
        </span>
      </div>
    </motion.div>
  );
};

export default SessionCard;
