import { motion } from "framer-motion";
import { useWallet } from "@/contexts/WalletContext";
import { useSessions } from "@/hooks/useStudySessions";
import { useNavigate } from "react-router-dom";
import {
  Coins,
  TrendingUp,
  Calendar,
  CheckCircle2,
  Plus,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import SessionCard from "@/components/SessionCard";

const Dashboard = () => {
  const { displayAddress, balance } = useWallet();
  const navigate = useNavigate();

  const { data: allSessions, isLoading } = useSessions();

  const now = new Date();
  const upcoming = (allSessions || []).filter(
    (s) => s.status === "upcoming" || s.status === "active"
  );
  const past = (allSessions || []).filter((s) => s.status === "completed");

  const statCards = [
    {
      label: "Wallet Balance",
      value: `${balance.toFixed(2)} ALGO`,
      icon: Coins,
      accent: "text-primary",
      bg: "bg-primary/10",
    },
    {
      label: "Total Sessions",
      value: String(allSessions?.length || 0),
      icon: TrendingUp,
      accent: "text-success",
      bg: "bg-success/10",
    },
    {
      label: "Upcoming",
      value: String(upcoming.length),
      icon: CheckCircle2,
      accent: "text-accent",
      bg: "bg-accent/10",
    },
    {
      label: "Completed",
      value: String(past.length),
      icon: Calendar,
      accent: "text-warning",
      bg: "bg-warning/10",
    },
  ];

  return (
    <div className="min-h-screen pt-24 pb-12 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold">
              Welcome back, <span className="gradient-text font-mono">{displayAddress}</span>
            </h1>
            <p className="text-muted-foreground mt-1">Here's your study staking overview</p>
          </div>
          <Button
            onClick={() => navigate("/create")}
            className="bg-primary text-primary-foreground hover:bg-primary/90 glow"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Session
          </Button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
          {statCards.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="glass rounded-xl p-5"
            >
              <div className={`w-10 h-10 rounded-lg ${stat.bg} flex items-center justify-center mb-3`}>
                <stat.icon className={`w-5 h-5 ${stat.accent}`} />
              </div>
              <p className="text-2xl font-bold font-mono">{stat.value}</p>
              <p className="text-sm text-muted-foreground">{stat.label}</p>
            </motion.div>
          ))}
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 text-primary animate-spin" />
          </div>
        ) : (
          <>
            <div className="mb-10">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">Upcoming Sessions</h2>
                <span className="text-sm text-muted-foreground">{upcoming.length} sessions</span>
              </div>
              {upcoming.length === 0 ? (
                <div className="glass rounded-xl p-8 text-center">
                  <p className="text-muted-foreground">No upcoming sessions. Create one!</p>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {upcoming.map((session, i) => (
                    <SessionCard key={session.id} session={session} index={i} />
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">Recent Sessions</h2>
                <Button variant="ghost" size="sm" onClick={() => navigate("/history")} className="text-muted-foreground hover:text-foreground">
                  View All <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
              {past.length === 0 ? (
                <div className="glass rounded-xl p-8 text-center">
                  <p className="text-muted-foreground">No completed sessions yet</p>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {past.slice(0, 3).map((session, i) => (
                    <SessionCard key={session.id} session={session} index={i} />
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
