import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useWallet } from "@/contexts/WalletContext";
import { Button } from "@/components/ui/button";
import {
  Wallet,
  BookOpen,
  Shield,
  Coins,
  Users,
  ArrowRight,
  CheckCircle2,
  Zap,
} from "lucide-react";

const features = [
  {
    icon: Users,
    title: "Form Study Groups",
    description: "Create or join study sessions with classmates. Set subjects, times, and locations.",
  },
  {
    icon: Coins,
    title: "Stake ALGO to RSVP",
    description: "Put skin in the game. Stake a small amount of ALGO to commit to showing up.",
  },
  {
    icon: Shield,
    title: "Verify Attendance",
    description: "Check in via QR code or host approval. Transparent and tamper-proof.",
  },
  {
    icon: Zap,
    title: "Earn Rewards",
    description: "Attend and get your stake back — plus earn from no-shows. Consistency pays off.",
  },
];

const stats = [
  { value: "2,400+", label: "Sessions Created" },
  { value: "12,000+", label: "ALGO Staked" },
  { value: "94%", label: "Avg. Attendance" },
  { value: "890+", label: "Active Students" },
];

const LandingPage = () => {
  const { connect, connected } = useWallet();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative pt-32 pb-20 px-4 overflow-hidden">
        {/* Glow effect */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-[radial-gradient(ellipse,hsl(174_72%_56%/0.08)_0%,transparent_70%)]" />
        <div className="absolute top-20 right-1/4 w-[400px] h-[400px] bg-[radial-gradient(ellipse,hsl(265_65%_60%/0.06)_0%,transparent_70%)]" />

        <div className="max-w-5xl mx-auto text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/20 bg-primary/5 text-primary text-sm font-medium mb-8">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse-glow" />
              Built on Algorand
            </div>

            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.1] mb-6">
              Study harder.{" "}
              <span className="gradient-text">Stake smarter.</span>
            </h1>

            <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
              StudyStake incentivizes attendance with ALGO staking. Show up, get rewarded.
              Skip, and your stake goes to those who did.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              {connected ? (
                <Button
                  size="lg"
                  onClick={() => navigate("/dashboard")}
                  className="bg-primary text-primary-foreground hover:bg-primary/90 glow text-base px-8 h-12"
                >
                  Go to Dashboard
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              ) : (
                <Button
                  size="lg"
                  onClick={connect}
                  className="bg-primary text-primary-foreground hover:bg-primary/90 glow text-base px-8 h-12"
                >
                  <Wallet className="w-5 h-5 mr-2" />
                  Connect Wallet to Start
                </Button>
              )}
              <Button
                size="lg"
                variant="outline"
                className="border-border text-foreground hover:bg-secondary text-base px-8 h-12"
                onClick={() => document.getElementById("features")?.scrollIntoView({ behavior: "smooth" })}
              >
                Learn More
              </Button>
            </div>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-20"
          >
            {stats.map((stat) => (
              <div key={stat.label} className="glass rounded-xl p-4">
                <p className="text-2xl sm:text-3xl font-bold gradient-text">{stat.value}</p>
                <p className="text-sm text-muted-foreground mt-1">{stat.label}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">
              How it <span className="gradient-text">works</span>
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              A simple four-step process powered by Algorand's fast, low-cost transactions.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, i) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="glass rounded-2xl p-6 group hover:border-primary/20 transition-colors"
              >
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                  <feature.icon className="w-6 h-6 text-primary" />
                </div>
                <div className="text-xs font-mono text-muted-foreground mb-2">
                  STEP {String(i + 1).padStart(2, "0")}
                </div>
                <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How staking works */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="glass rounded-2xl p-8 sm:p-12"
          >
            <h2 className="text-2xl sm:text-3xl font-bold mb-8 text-center">
              Incentive <span className="gradient-text">Economics</span>
            </h2>
            <div className="space-y-4">
              {[
                { label: "You attend", result: "Full stake refunded", icon: CheckCircle2, color: "text-success" },
                { label: "Someone misses", result: "Their stake split among attendees", icon: Coins, color: "text-primary" },
                { label: "Host cancels", result: "All stakes refunded", icon: Shield, color: "text-accent" },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-4 p-4 rounded-xl bg-secondary/50 border border-border"
                >
                  <item.icon className={`w-6 h-6 ${item.color} shrink-0`} />
                  <div className="flex-1 min-w-0">
                    <span className="font-medium">{item.label}</span>
                    <span className="text-muted-foreground mx-2">→</span>
                    <span className="text-muted-foreground">{item.result}</span>
                  </div>
                </div>
              ))}
            </div>
            <p className="text-center text-sm text-muted-foreground mt-6">
              Minimum stake: <span className="font-mono text-primary">0.1 ALGO</span> · Transactions on Algorand MainNet
            </p>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 px-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-primary" />
            <span className="text-sm font-semibold gradient-text">StudyStake</span>
          </div>
          <p className="text-sm text-muted-foreground">
            Decentralized study incentives on Algorand
          </p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
