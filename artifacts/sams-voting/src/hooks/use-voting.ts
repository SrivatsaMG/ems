import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Citizen,
  ActiveEvent,
  VoteCheckResponse,
  SuccessResponse,
  ErrorResponse
} from "../types/api";

const API_BASE = "/api";

export function useCitizenLookup(citizenId: string) {
  return useQuery<Citizen, Error>({
    queryKey: ["citizen", citizenId],
    queryFn: async () => {
      if (!citizenId) throw new Error("No Citizen ID provided");
      const res = await fetch(`${API_BASE}/citizens/lookup?citizen_id=${encodeURIComponent(citizenId)}`);
      if (!res.ok) {
        if (res.status === 404) throw new Error("Citizen not found. Please check your ID.");
        throw new Error("Failed to look up citizen");
      }
      return res.json();
    },
    enabled: !!citizenId && citizenId.length > 0,
    retry: false,
  });
}

export function useActiveEvent() {
  return useQuery<ActiveEvent, Error>({
    queryKey: ["activeEvent"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/events/active`);
      if (!res.ok) {
        if (res.status === 404) throw new Error("No active voting event at this time.");
        throw new Error("Failed to fetch active event");
      }
      return res.json();
    },
    retry: false,
  });
}

export function useCheckVote(citizenId: string, eventId: string) {
  return useQuery<VoteCheckResponse, Error>({
    queryKey: ["checkVote", citizenId, eventId],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/votes/check?citizen_id=${encodeURIComponent(citizenId)}&event_id=${encodeURIComponent(eventId)}`);
      if (!res.ok) throw new Error("Failed to check vote status");
      return res.json();
    },
    enabled: !!citizenId && !!eventId,
  });
}

interface CastVotePayload {
  citizen_id: string;
  event_id: string;
  candidate_id: string;
}

export function useCastVote() {
  const queryClient = useQueryClient();

  return useMutation<SuccessResponse, Error, CastVotePayload>({
    mutationFn: async (payload) => {
      const res = await fetch(`${API_BASE}/votes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error((data as ErrorResponse).error || "Failed to cast vote");
      }

      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["checkVote", variables.citizen_id, variables.event_id] });
    },
  });
}
