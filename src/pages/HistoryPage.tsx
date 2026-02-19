import { motion } from "framer-motion";
import { mockSessions } from "@/data/mockData";
import SessionCard from "@/components/SessionCard";
import { History as HistoryIcon, Users, Coins, TrendingUp } from "lucide-react";

const HistoryPage = () => {
  const completed = mockSessions.filter((s) => s.status === "completed");
  const totalRedistributed = completed.reduce((sum, s) => {
    const missed = s.participants.filter((p) => p.status === "missed").length;
    return sum + missed * s.stakeAmount;
  }, 0);

  return (
    <div className="min-h-screen pt-24 pb-12 px-4">
      <div className="max-w-6xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-bold mb-2">
            Session <span className="gradient-text">History</span>
          </h1>
          <p className="text-muted-foreground mb-8">All past study sessions and their outcomes</p>

          {/* Summary Stats */}
          <div className="grid grid-cols-3 gap-4 mb-8">
            <div className="glass rounded-xl p-4 text-center">
              <p className="text-2xl font-bold font-mono">{completed.length}</p>
              <p className="text-xs text-muted-foreground">Completed</p>
            </div>
            <div className="glass rounded-xl p-4 text-center">
              <p className="text-2xl font-bold font-mono text-primary">
                {totalRedistributed.toFixed(1)}
              </p>
              <p className="text-xs text-muted-foreground">ALGO Redistributed</p>
            </div>
            <div className="glass rounded-xl p-4 text-center">
              <p className="text-2xl font-bold font-mono text-success">
                {completed.length > 0
                  ? Math.round(
                      (completed.reduce(
                        (sum, s) => sum + s.participants.filter((p) => p.status === "attended").length,
                        0
                      ) /
                        completed.reduce((sum, s) => sum + s.participants.length, 0)) *
                        100
                    )
                  : 0}
                %
              </p>
              <p className="text-xs text-muted-foreground">Avg. Attendance</p>
            </div>
          </div>

          {completed.length === 0 ? (
            <div className="glass rounded-xl p-12 text-center">
              <HistoryIcon className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No completed sessions yet</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {completed.map((session, i) => (
                <SessionCard key={session.id} session={session} index={i} />
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default HistoryPage;
