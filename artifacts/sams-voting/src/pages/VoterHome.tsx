import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, AlertCircle, Fingerprint, Activity, XCircle, Plus, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useCitizenLookup, useActiveEvent, useCheckVote, useCastVote } from "@/hooks/use-voting";
import { Candidate } from "@/types/api";

type Step = "IDLE" | "VOTING" | "SUCCESS";

export default function VoterHome() {
  const [step, setStep] = useState<Step>("IDLE");
  const [citizenIdInput, setCitizenIdInput] = useState("");
  const [citizenIdError, setCitizenIdError] = useState("");
  const [activeCitizenId, setActiveCitizenId] = useState("");
  const [selectedCandidate, setSelectedCandidate] = useState<string | null>(null);
  const [voteAllocations, setVoteAllocations] = useState<Record<string, number>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const { data: citizen, isPending: isLoadingCitizen, error: citizenError } = useCitizenLookup(activeCitizenId);
  const { data: activeEvent, isPending: isLoadingEvent } = useActiveEvent();
  const { data: voteStatus, isPending: isLoadingVoteStatus } = useCheckVote(
    citizen?.citizen_id || "",
    activeEvent?.id || ""
  );

  const castVote = useCastVote();

  const validateCitizenId = (val: string): boolean => {
    const num = parseInt(val, 10);
    if (!val.trim() || isNaN(num) || num < 1 || num > 9999 || String(num) !== val.trim()) {
      setCitizenIdError("Citizen ID must be a number between 1 and 9999");
      return false;
    }
    setCitizenIdError("");
    return true;
  };

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateCitizenId(citizenIdInput)) return;
    setActiveCitizenId(citizenIdInput.trim());
    setVoteAllocations({});
    setSelectedCandidate(null);
    setSubmitError("");
    setStep("VOTING");
  };

  const handleCitizenIdChange = (val: string) => {
    const numericOnly = val.replace(/\D/g, "").slice(0, 4);
    setCitizenIdInput(numericOnly);
    if (citizenIdError) setCitizenIdError("");
  };

  const maxVotes = voteStatus?.max_votes ?? activeEvent?.max_votes_per_citizen ?? 1;
  const isMultiVote = maxVotes >= 2;

  const totalAllocated = Object.values(voteAllocations).reduce((s, n) => s + n, 0);
  const votesRemaining = maxVotes - totalAllocated;

  const adjustAllocation = (candidateId: string, delta: number) => {
    setVoteAllocations(prev => {
      const current = prev[candidateId] ?? 0;
      const next = Math.max(0, current + delta);
      if (delta > 0 && votesRemaining <= 0) return prev;
      return { ...prev, [candidateId]: next };
    });
  };

  const handleSingleVote = async () => {
    if (!citizen || !activeEvent || !selectedCandidate) return;
    setSubmitError("");
    try {
      await castVote.mutateAsync({
        citizen_id: citizen.citizen_id,
        event_id: activeEvent.id,
        candidate_id: selectedCandidate,
      });
      setStep("SUCCESS");
    } catch (err: any) {
      setSubmitError(err.message || "Failed to cast vote");
    }
  };

  const handleMultiVote = async () => {
    if (!citizen || !activeEvent) return;
    if (totalAllocated === 0) {
      setSubmitError("Please allocate at least one vote before submitting.");
      return;
    }
    setIsSubmitting(true);
    setSubmitError("");
    try {
      for (const [candidateId, count] of Object.entries(voteAllocations)) {
        for (let i = 0; i < count; i++) {
          await castVote.mutateAsync({
            citizen_id: citizen.citizen_id,
            event_id: activeEvent.id,
            candidate_id: candidateId,
          });
        }
      }
      setStep("SUCCESS");
    } catch (err: any) {
      setSubmitError(err.message || "Failed to cast vote(s)");
    } finally {
      setIsSubmitting(false);
    }
  };

  const reset = () => {
    setStep("IDLE");
    setCitizenIdInput("");
    setActiveCitizenId("");
    setSelectedCandidate(null);
    setVoteAllocations({});
    setSubmitError("");
    setCitizenIdError("");
  };

  const renderCandidateList = (candidates: Candidate[]) => {
    if (isMultiVote) {
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-muted-foreground font-mono uppercase tracking-widest">
              You have <span className="text-primary font-bold">{maxVotes}</span> vote{maxVotes !== 1 ? "s" : ""} to allocate
            </p>
            <div className={`px-3 py-1 rounded-full text-xs font-mono font-bold ${votesRemaining === 0 ? "bg-green-500/20 text-green-400" : "bg-primary/10 text-primary"}`}>
              {votesRemaining} remaining
            </div>
          </div>

          {candidates.map((candidate) => {
            const count = voteAllocations[candidate.id] ?? 0;
            const isChecked = count > 0;
            return (
              <div
                key={candidate.id}
                className={`flex items-center gap-4 p-4 rounded-xl border transition-all ${
                  isChecked
                    ? "border-primary bg-primary/10"
                    : "border-border bg-card/50 hover:border-primary/40"
                }`}
              >
                <div className={`w-5 h-5 rounded flex items-center justify-center border-2 flex-shrink-0 transition-colors ${
                  isChecked ? "bg-primary border-primary" : "border-muted-foreground"
                }`}>
                  {isChecked && <CheckCircle2 className="w-3 h-3 text-primary-foreground" />}
                </div>
                <span className="flex-1 font-semibold text-foreground">{candidate.name}</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => adjustAllocation(candidate.id, -1)}
                    disabled={count === 0}
                    className="w-7 h-7 rounded-full border border-border flex items-center justify-center text-muted-foreground hover:bg-destructive/10 hover:text-destructive hover:border-destructive/40 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="w-6 text-center font-bold text-lg tabular-nums">{count}</span>
                  <button
                    onClick={() => adjustAllocation(candidate.id, 1)}
                    disabled={votesRemaining === 0}
                    className="w-7 h-7 rounded-full border border-border flex items-center justify-center text-muted-foreground hover:bg-primary/10 hover:text-primary hover:border-primary/40 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}

          {submitError && (
            <p className="text-sm text-destructive font-medium text-center animate-in fade-in">{submitError}</p>
          )}

          <div className="pt-4">
            <Button
              onClick={handleMultiVote}
              disabled={totalAllocated === 0 || isSubmitting}
              className="w-full h-12 text-base font-bold tracking-widest"
            >
              {isSubmitting
                ? "SUBMITTING VOTES..."
                : `SUBMIT ${totalAllocated} VOTE${totalAllocated !== 1 ? "S" : ""}`}
            </Button>
            {totalAllocated < maxVotes && totalAllocated > 0 && (
              <p className="text-xs text-center text-muted-foreground mt-2">
                You can submit with {totalAllocated} of {maxVotes} votes, or allocate all {maxVotes}.
              </p>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {candidates.map((candidate) => (
          <button
            key={candidate.id}
            onClick={() => setSelectedCandidate(candidate.id)}
            className={`w-full flex items-center gap-4 p-4 rounded-xl border text-left transition-all ${
              selectedCandidate === candidate.id
                ? "border-primary bg-primary/10 shadow-md shadow-primary/10"
                : "border-border bg-card/50 hover:border-primary/40 hover:bg-primary/5"
            }`}
          >
            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
              selectedCandidate === candidate.id ? "border-primary" : "border-muted-foreground"
            }`}>
              {selectedCandidate === candidate.id && (
                <div className="w-2.5 h-2.5 rounded-full bg-primary" />
              )}
            </div>
            <span className="font-semibold text-foreground">{candidate.name}</span>
          </button>
        ))}

        {submitError && (
          <p className="text-sm text-destructive font-medium text-center animate-in fade-in">{submitError}</p>
        )}

        <div className="pt-4">
          <Button
            onClick={handleSingleVote}
            disabled={!selectedCandidate || castVote.isPending}
            className="w-full h-12 text-base font-bold tracking-widest"
          >
            {castVote.isPending ? "SUBMITTING..." : "CAST VOTE"}
          </Button>
        </div>
      </div>
    );
  };

  const renderVotingContent = () => {
    if (isLoadingCitizen || isLoadingEvent || isLoadingVoteStatus) {
      return (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground space-y-4">
          <Activity className="w-12 h-12 animate-pulse text-primary" />
          <p className="font-mono text-sm tracking-widest uppercase">Authenticating Identity...</p>
        </div>
      );
    }

    if (citizenError) {
      return (
        <div className="flex flex-col items-center py-12 text-center">
          <XCircle className="w-16 h-16 text-destructive mb-4" />
          <h3 className="text-xl font-bold mb-2">Authentication Failed</h3>
          <p className="text-muted-foreground mb-6">{(citizenError as Error).message}</p>
          <Button variant="outline" onClick={reset}>Try Again</Button>
        </div>
      );
    }

    if (!activeEvent) {
      return (
        <div className="flex flex-col items-center py-12 text-center">
          <AlertCircle className="w-16 h-16 text-muted-foreground mb-4" />
          <h3 className="text-xl font-bold mb-2">No Active Event</h3>
          <p className="text-muted-foreground mb-6">There is no active voting event at this time.</p>
          <Button variant="outline" onClick={reset}>Go Back</Button>
        </div>
      );
    }

    if (voteStatus?.has_voted) {
      return (
        <div className="flex flex-col items-center py-12 text-center">
          <AlertCircle className="w-16 h-16 text-accent mb-4" />
          <h3 className="text-xl font-bold mb-2">All Votes Used</h3>
          <p className="text-muted-foreground mb-2">
            You have used all {voteStatus.max_votes} of your vote{voteStatus.max_votes !== 1 ? "s" : ""} for this event.
          </p>
          <p className="text-sm text-muted-foreground mb-6 font-mono">
            Votes cast: {voteStatus.votes_cast} / {voteStatus.max_votes}
          </p>
          <Button variant="outline" onClick={reset}>Finish</Button>
        </div>
      );
    }

    const candidates = activeEvent.candidates ?? [];

    return (
      <div className="space-y-6">
        <div className="border-b border-border pb-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-mono uppercase tracking-widest mb-1">Voter</p>
              <p className="font-bold text-foreground">{citizen?.name}</p>
              <p className="text-xs text-muted-foreground font-mono">ID: {citizen?.citizen_id}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground font-mono uppercase tracking-widest mb-1">Election</p>
              <p className="font-semibold text-foreground text-sm">{activeEvent.title}</p>
              {voteStatus && voteStatus.votes_cast > 0 && (
                <p className="text-xs text-amber-400 font-mono">
                  {voteStatus.votes_cast}/{voteStatus.max_votes} votes used
                </p>
              )}
            </div>
          </div>
        </div>

        <div>
          <p className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-widest font-mono">
            Select Candidate{isMultiVote ? "s" : ""}
          </p>
          {candidates.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No candidates registered for this election.</p>
          ) : (
            renderCandidateList(candidates)
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4">
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/10 via-background to-background pointer-events-none -z-10" />

      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <p className="text-xs font-mono text-muted-foreground uppercase tracking-[0.3em] mb-2">SAMS Hospital</p>
          <h1 className="text-4xl font-bold text-foreground tracking-tight">Voting Portal</h1>
          <p className="text-muted-foreground text-sm mt-2">Secure electronic voting system</p>
        </div>

        <Card className="border-border/50 bg-card/80 backdrop-blur-xl shadow-2xl">
          <CardHeader className="border-b border-border/50">
            <div className="flex items-center gap-3">
              <Fingerprint className="text-primary w-6 h-6" />
              <CardTitle className="text-base font-mono uppercase tracking-widest">
                {step === "IDLE" ? "Citizen Verification" : step === "VOTING" ? "Ballot" : "Confirmation"}
              </CardTitle>
            </div>
          </CardHeader>

          <CardContent className="pt-6">
            <AnimatePresence mode="wait">
              {step === "IDLE" && (
                <motion.div
                  key="idle"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                >
                  <p className="text-sm text-muted-foreground mb-5">
                    Enter your Citizen ID to begin. Valid IDs are numbers from 1 to 9999.
                  </p>
                  <form onSubmit={handleLookup} className="space-y-4">
                    <div>
                      <Input
                        type="text"
                        inputMode="numeric"
                        placeholder="Enter Citizen ID (1–9999)"
                        value={citizenIdInput}
                        onChange={(e) => handleCitizenIdChange(e.target.value)}
                        className={`font-mono text-center text-xl h-14 tracking-widest ${citizenIdError ? "border-destructive" : ""}`}
                        maxLength={4}
                        autoFocus
                      />
                      {citizenIdError && (
                        <p className="text-xs text-destructive mt-1 text-center">{citizenIdError}</p>
                      )}
                    </div>
                    <Button type="submit" className="w-full h-12 text-base font-bold tracking-widest" disabled={!citizenIdInput}>
                      VERIFY &amp; PROCEED
                    </Button>
                  </form>
                </motion.div>
              )}

              {step === "VOTING" && (
                <motion.div
                  key="voting"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  {renderVotingContent()}
                </motion.div>
              )}

              {step === "SUCCESS" && (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4 }}
                  className="flex flex-col items-center py-10 text-center space-y-6"
                >
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                  >
                    <CheckCircle2 className="w-24 h-24 text-green-500 drop-shadow-[0_0_20px_rgba(34,197,94,0.4)]" />
                  </motion.div>

                  <div>
                    <h2 className="text-3xl font-bold text-foreground mb-2">Vote Recorded</h2>
                    <p className="text-muted-foreground text-lg">Your submission has been securely stored.</p>
                  </div>

                  <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 w-full">
                    <p className="text-sm text-green-400 font-mono uppercase tracking-widest">Transaction Verified</p>
                  </div>

                  <Button onClick={reset} className="w-full mt-6" variant="outline">
                    RETURN TO HOME
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>
      </div>

      <div className="fixed bottom-6 text-center w-full text-xs text-muted-foreground font-mono opacity-50">
        SAMS INTERNAL SECURE NETWORK v2.4.1
      </div>
    </div>
  );
}
