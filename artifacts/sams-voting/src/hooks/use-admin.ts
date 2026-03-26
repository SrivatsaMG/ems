import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  VotingEvent,
  Candidate,
  EventResults,
  UploadCitizensResponse,
  SuccessResponse
} from "../types/api";

const API_BASE = "/api";

function getAuthHeaders() {
  const token = localStorage.getItem("sams_admin_token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

async function adminFetch(url: string, options: RequestInit = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...options.headers,
    },
  });

  if (res.status === 401 || res.status === 403) {
    localStorage.removeItem("sams_admin_token");
    window.location.href = "/admin";
    throw new Error("Unauthorized");
  }

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "An error occurred");
  }

  return data;
}

export function useAdminEvents() {
  return useQuery<VotingEvent[], Error>({
    queryKey: ["admin", "events"],
    queryFn: () => adminFetch(`${API_BASE}/events`),
  });
}

export function useCreateEvent() {
  const queryClient = useQueryClient();
  return useMutation<VotingEvent, Error, { title: string; description: string; max_votes_per_citizen?: number }>({
    mutationFn: (data) => adminFetch(`${API_BASE}/events`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "events"] });
    },
  });
}

export function useUpdateEvent() {
  const queryClient = useQueryClient();
  return useMutation<VotingEvent, Error, { id: string; is_active?: boolean; title?: string; description?: string; max_votes_per_citizen?: number }>({
    mutationFn: ({ id, ...updates }) => adminFetch(`${API_BASE}/events/${id}`, {
      method: "PATCH",
      body: JSON.stringify(updates),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "events"] });
      queryClient.invalidateQueries({ queryKey: ["activeEvent"] });
    },
  });
}

export function useAdminCandidates(eventId: string) {
  return useQuery<Candidate[], Error>({
    queryKey: ["admin", "candidates", eventId],
    queryFn: () => adminFetch(`${API_BASE}/events/${eventId}/candidates`),
    enabled: !!eventId,
  });
}

export function useCreateCandidate() {
  const queryClient = useQueryClient();
  return useMutation<Candidate, Error, { eventId: string; name: string }>({
    mutationFn: ({ eventId, name }) => adminFetch(`${API_BASE}/events/${eventId}/candidates`, {
      method: "POST",
      body: JSON.stringify({ name }),
    }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "candidates", variables.eventId] });
    },
  });
}

export function useDeleteCandidate() {
  const queryClient = useQueryClient();
  return useMutation<SuccessResponse, Error, { eventId: string; candidateId: string }>({
    mutationFn: ({ eventId, candidateId }) => adminFetch(`${API_BASE}/events/${eventId}/candidates/${candidateId}`, {
      method: "DELETE",
    }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "candidates", variables.eventId] });
    },
  });
}

export function useEventResults(eventId: string) {
  return useQuery<EventResults, Error>({
    queryKey: ["admin", "results", eventId],
    queryFn: () => adminFetch(`${API_BASE}/events/${eventId}/results`),
    enabled: !!eventId,
    refetchInterval: 10000,
  });
}

export function useResetVotes() {
  const queryClient = useQueryClient();
  return useMutation<SuccessResponse, Error, string>({
    mutationFn: (eventId) => adminFetch(`${API_BASE}/events/${eventId}/votes/reset`, {
      method: "POST",
    }),
    onSuccess: (_, eventId) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "results", eventId] });
    },
  });
}

export function useUploadCitizens() {
  const queryClient = useQueryClient();
  return useMutation<UploadCitizensResponse, Error, { citizen_id: string; name: string }[]>({
    mutationFn: (citizens) => adminFetch(`${API_BASE}/citizens/upload`, {
      method: "POST",
      body: JSON.stringify({ citizens }),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "citizens"] });
    },
  });
}

export function useAdminCitizens(search = "", page = 1, limit = 50) {
  return useQuery<{ citizens: import("../types/api").Citizen[]; total: number; page: number; limit: number }, Error>({
    queryKey: ["admin", "citizens", search, page],
    queryFn: () => {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      params.set("page", String(page));
      params.set("limit", String(limit));
      return adminFetch(`${API_BASE}/citizens?${params.toString()}`);
    },
  });
}

export function useAddCitizen() {
  const queryClient = useQueryClient();
  return useMutation<import("../types/api").Citizen, Error, { citizen_id: string; name: string }>({
    mutationFn: (data) => adminFetch(`${API_BASE}/citizens`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "citizens"] });
    },
  });
}

export function useUpdateCitizen() {
  const queryClient = useQueryClient();
  return useMutation<import("../types/api").Citizen, Error, { id: string; citizen_id: string; name: string }>({
    mutationFn: ({ id, ...data }) => adminFetch(`${API_BASE}/citizens/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "citizens"] });
    },
  });
}

export function useDeleteCitizen() {
  const queryClient = useQueryClient();
  return useMutation<SuccessResponse, Error, string>({
    mutationFn: (id) => adminFetch(`${API_BASE}/citizens/${id}`, {
      method: "DELETE",
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "citizens"] });
    },
  });
}
