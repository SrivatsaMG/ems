import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, AlertCircle, Fingerprint, Activity, XCircle, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useCitizenLookup, useActiveEvent, useCheckVote, useCastVote } from "@/hooks/use-voting";
import { Candidate } from "@/types/api";

type Step = "IDLE" | "VOTING" | "SUCCESS";

export default function VoterHome() {
  const [step, setStep] = useState<Step>("IDLE");
  const [citizenIdInput, setCitizenIdInput] = useState("");
  const [citizenIdError, setCitizenIdError] = useState("");
  const [activeCitizenId, setActiveCitizenId] = useState("");
  const [selectedCandidate, setSelectedCandidate] = useState<string | null>(null);
  const [selectedCandidates, setSelectedCandidates] = useState<Set<string>>(new Set());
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
    setSelectedCandidates(new Set());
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
  const votesRemaining = maxVotes - selectedCandidates.size;

  const toggleCandidate = (id: string) => {
    setSelectedCandidates(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        if (next.size >= maxVotes) return prev;
        next.add(id);
      }
      return next;
    });
    setSubmitError("");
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
    if (selectedCandidates.size === 0) {
      setSubmitError("Please select at least one candidate before submitting.");
      return;
    }
    setIsSubmitting(true);
    setSubmitError("");
    try {
      for (const candidateId of selectedCandidates) {
        await castVote.mutateAsync({
          citizen_id: citizen.citizen_id,
          event_id: activeEvent.id,
          candidate_id: candidateId,
        });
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
    setSelectedCandidates(new Set());
    setSubmitError("");
    setCitizenIdError("");
  };

  const renderCandidateList = (candidates: Candidate[]) => {
    const alreadyVotedFor = new Set(voteStatus?.voted_candidate_ids ?? []);

    if (isMultiVote) {
      const votesAlreadyCast = voteStatus?.votes_cast ?? 0;
      const votesLeft = maxVotes - votesAlreadyCast - selectedCandidates.size;

      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-muted-foreground font-mono uppercase tracking-widest">
              You have <span className="text-primary font-bold">{maxVotes}</span> votes — pick {maxVotes} different candidates
            </p>
            <div className={`px-3 py-1 rounded-full text-xs font-mono font-bold transition-colors ${
              votesLeft === 0 ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
            }`}>
              {selectedCandidates.size}/{maxVotes - votesAlreadyCast} selected
            </div>
          </div>

          {candidates.map((candidate) => {
            const isChecked = selectedCandidates.has(candidate.id);
            const alreadyUsed = alreadyVotedFor.has(candidate.id);
            const isDisabled = alreadyUsed || (!isChecked && votesLeft === 0);

            return (
              <button
                key={candidate.id}
                onClick={() => !alreadyUsed && toggleCandidate(candidate.id)}
                disabled={isDisabled}
                className={`w-full flex items-center gap-4 p-4 rounded-xl border text-left transition-all ${
                  alreadyUsed
                    ? "border-border bg-muted/30 opacity-50 cursor-not-allowed"
                    : isChecked
                      ? "border-primary bg-primary/10 shadow-md shadow-primary/10"
                      : isDisabled
                        ? "border-border bg-card/30 opacity-40 cursor-not-allowed"
                        : "border-border bg-card/50 hover:border-primary/50 hover:bg-primary/5 cursor-pointer"
                }`}
              >
                <div className={`w-5 h-5 rounded-sm border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                  isChecked || alreadyUsed ? "bg-primary border-primary" : "border-muted-foreground"
                }`}>
                  {(isChecked || alreadyUsed) && <Check className="w-3 h-3 text-white" />}
                </div>
                <span className="flex-1 font-semibold text-foreground">{candidate.name}</span>
                {alreadyUsed && (
                  <span className="text-xs text-muted-foreground font-mono">voted</span>
                )}
              </button>
            );
          })}

          {submitError && (
            <p className="text-sm text-destructive font-medium text-center animate-in fade-in">{submitError}</p>
          )}

          <div className="pt-4">
            <Button
              onClick={handleMultiVote}
              disabled={selectedCandidates.size === 0 || isSubmitting}
              className="w-full h-12 text-base font-bold tracking-widest"
            >
              {isSubmitting
                ? "SUBMITTING..."
                : `SUBMIT ${selectedCandidates.size} VOTE${selectedCandidates.size !== 1 ? "S" : ""}`}
            </Button>
            {selectedCandidates.size < (maxVotes - votesAlreadyCast) && selectedCandidates.size > 0 && (
              <p className="text-xs text-center text-muted-foreground mt-2">
                You can still select {votesLeft} more candidate{votesLeft !== 1 ? "s" : ""}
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
                : "border-border bg-card/50 hover:border-primary/50 hover:bg-primary/5"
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
          <p className="font-mono text-sm tracking-widest uppercase">Authenticating...</p>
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
          <h3 className="text-xl font-bold mb-2">No Active Election</h3>
          <p className="text-muted-foreground mb-6">There is no active voting event at this time.</p>
          <Button variant="outline" onClick={reset}>Go Back</Button>
        </div>
      );
    }

    if (voteStatus?.has_voted) {
      return (
        <div className="flex flex-col items-center py-12 text-center">
          <CheckCircle2 className="w-16 h-16 text-primary mb-4" />
          <h3 className="text-xl font-bold mb-2">All Votes Used</h3>
          <p className="text-muted-foreground mb-2">
            You have used all {voteStatus.max_votes} of your vote{voteStatus.max_votes !== 1 ? "s" : ""} for this election.
          </p>
          <p className="text-sm text-muted-foreground mb-6 font-mono">
            {voteStatus.votes_cast} / {voteStatus.max_votes} votes cast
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
                <p className="text-xs text-primary font-mono">
                  {voteStatus.votes_cast}/{voteStatus.max_votes} votes used
                </p>
              )}
            </div>
          </div>
        </div>

        <div>
          <p className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-widest font-mono">
            {isMultiVote ? `Select up to ${maxVotes - (voteStatus?.votes_cast ?? 0)} Candidates` : "Select Candidate"}
          </p>
          {candidates.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No candidates for this election yet.</p>
          ) : (
            renderCandidateList(candidates)
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4">
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/8 via-background to-background pointer-events-none -z-10" />

      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-4 mb-4">
            <img src="/sams-logo.png" alt="SAMS Logo" className="w-16 h-16 rounded-lg shadow-lg shadow-primary/20" />
            <div className="text-left">
              <p className="text-xs font-mono text-muted-foreground uppercase tracking-[0.3em]">SAMS Hospital</p>
              <h1 className="text-3xl font-bold text-foreground tracking-tight leading-tight">Voting Portal</h1>
            </div>
          </div>
          <p className="text-muted-foreground text-sm">Secure electronic voting system</p>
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
                    <CheckCircle2 className="w-24 h-24 text-primary drop-shadow-[0_0_20px_rgba(220,38,38,0.4)]" />
                  </motion.div>

                  <div>
                    <h2 className="text-3xl font-bold text-foreground mb-2">Vote Recorded</h2>
                    <p className="text-muted-foreground text-lg">Your submission has been securely stored.</p>
                  </div>

                  <div className="bg-primary/10 border border-primary/30 rounded-xl p-4 w-full">
                    <p className="text-sm text-primary font-mono uppercase tracking-widest">Transaction Verified</p>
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
