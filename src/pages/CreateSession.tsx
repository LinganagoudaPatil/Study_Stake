import { useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { CalendarIcon, Coins, MapPin, Users, Video, Building2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

const CreateSession = () => {
  const navigate = useNavigate();
  const [date, setDate] = useState<Date>();
  const [locationType, setLocationType] = useState<"physical" | "virtual">("physical");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success("Study session created! (Demo mode)", {
      description: "In production, this would deploy a smart contract.",
    });
    navigate("/dashboard");
  };

  return (
    <div className="min-h-screen pt-24 pb-12 px-4">
      <div className="max-w-2xl mx-auto">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(-1)}
          className="text-muted-foreground hover:text-foreground mb-6"
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back
        </Button>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="text-3xl font-bold mb-2">
            Create <span className="gradient-text">Study Session</span>
          </h1>
          <p className="text-muted-foreground mb-8">
            Set up a session and require ALGO staking to guarantee attendance.
          </p>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="glass rounded-xl p-6 space-y-5">
              {/* Subject */}
              <div className="space-y-2">
                <Label htmlFor="subject">Subject</Label>
                <Input
                  id="subject"
                  placeholder="e.g. Blockchain Fundamentals"
                  required
                  className="bg-secondary border-border"
                />
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="What will you study? What should participants bring?"
                  rows={3}
                  className="bg-secondary border-border resize-none"
                />
              </div>

              {/* Date */}
              <div className="space-y-2">
                <Label>Date & Time</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal bg-secondary border-border",
                        !date && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {date ? format(date, "PPP") : "Pick a date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={date}
                      onSelect={setDate}
                      initialFocus
                      className={cn("p-3 pointer-events-auto")}
                    />
                  </PopoverContent>
                </Popover>
              </div>

              {/* Location Type */}
              <div className="space-y-2">
                <Label>Location Type</Label>
                <div className="grid grid-cols-2 gap-3">
                  {(["physical", "virtual"] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setLocationType(type)}
                      className={cn(
                        "flex items-center justify-center gap-2 p-3 rounded-lg border text-sm font-medium transition-colors",
                        locationType === type
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border bg-secondary text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {type === "physical" ? (
                        <Building2 className="w-4 h-4" />
                      ) : (
                        <Video className="w-4 h-4" />
                      )}
                      {type === "physical" ? "In-Person" : "Virtual"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Location */}
              <div className="space-y-2">
                <Label htmlFor="location">
                  {locationType === "physical" ? "Location" : "Meeting Link"}
                </Label>
                <Input
                  id="location"
                  placeholder={
                    locationType === "physical"
                      ? "e.g. Room 204, CS Building"
                      : "e.g. https://meet.google.com/..."
                  }
                  required
                  className="bg-secondary border-border"
                />
              </div>
            </div>

            {/* Staking Config */}
            <div className="glass rounded-xl p-6 space-y-5">
              <h3 className="font-semibold flex items-center gap-2">
                <Coins className="w-5 h-5 text-primary" />
                Staking Configuration
              </h3>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="stake">Stake Amount (ALGO)</Label>
                  <Input
                    id="stake"
                    type="number"
                    min="0.1"
                    step="0.1"
                    defaultValue="0.5"
                    required
                    className="bg-secondary border-border font-mono"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="max">Max Participants</Label>
                  <Input
                    id="max"
                    type="number"
                    min="2"
                    max="50"
                    defaultValue="8"
                    required
                    className="bg-secondary border-border font-mono"
                  />
                </div>
              </div>

              <p className="text-xs text-muted-foreground">
                Minimum stake: 0.1 ALGO. Stakes are held in escrow until session completion.
              </p>
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90 glow h-12 text-base"
            >
              Create Session & Deploy Contract
            </Button>
          </form>
        </motion.div>
      </div>
    </div>
  );
};

export default CreateSession;
