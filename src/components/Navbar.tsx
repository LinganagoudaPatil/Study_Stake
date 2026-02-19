import { motion } from "framer-motion";
import { Link, useLocation } from "react-router-dom";
import { useWallet } from "@/contexts/WalletContext";
import { Button } from "@/components/ui/button";
import { Wallet, Menu, X, BookOpen, LayoutDashboard, Plus, History } from "lucide-react";
import { useState } from "react";

const navItems = [
  { path: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { path: "/create", label: "Create", icon: Plus },
  { path: "/history", label: "History", icon: History },
];

const Navbar = () => {
  const { connected, displayAddress, balance, connect, disconnect } = useWallet();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-primary" />
            </div>
            <span className="text-lg font-bold gradient-text">StudyStake</span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-1">
            {connected &&
              navItems.map((item) => {
                const active = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      active
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                    }`}
                  >
                    <item.icon className="w-4 h-4" />
                    {item.label}
                  </Link>
                );
              })}
          </div>

          {/* Wallet */}
          <div className="hidden md:flex items-center gap-3">
            {connected ? (
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">{balance.toFixed(2)} ALGO</p>
                  <p className="text-sm font-mono text-foreground">{displayAddress}</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={disconnect}
                  className="border-destructive/30 text-destructive hover:bg-destructive/10"
                >
                  Disconnect
                </Button>
              </div>
            ) : (
              <Button onClick={connect} className="bg-primary text-primary-foreground hover:bg-primary/90 glow">
                <Wallet className="w-4 h-4 mr-2" />
                Connect Wallet
              </Button>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden text-foreground"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="md:hidden glass border-b border-border px-4 pb-4"
        >
          {connected &&
            navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 px-4 py-3 text-sm text-muted-foreground hover:text-foreground"
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </Link>
            ))}
          <div className="pt-2 border-t border-border mt-2">
            {connected ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => { disconnect(); setMobileOpen(false); }}
                className="w-full border-destructive/30 text-destructive"
              >
                Disconnect ({displayAddress})
              </Button>
            ) : (
              <Button
                onClick={() => { connect(); setMobileOpen(false); }}
                className="w-full bg-primary text-primary-foreground"
              >
                <Wallet className="w-4 h-4 mr-2" />
                Connect Wallet
              </Button>
            )}
          </div>
        </motion.div>
      )}
    </nav>
  );
};

export default Navbar;
