export interface Citizen {
  id: string;
  citizen_id: string;
  name: string;
}

export interface VotingEvent {
  id: string;
  title: string;
  description: string;
  is_active: boolean;
  max_votes_per_citizen: number;
}

export interface Candidate {
  id: string;
  event_id: string;
  name: string;
}

export interface ActiveEvent extends VotingEvent {
  candidates: Candidate[];
}

export interface VoteCheckResponse {
  has_voted: boolean;
  votes_cast: number;
  max_votes: number;
  candidate_id?: string | null;
  voted_candidate_ids?: string[];
}

export interface CandidateResult {
  candidate_id: string;
  candidate_name: string;
  vote_count: number;
}

export interface EventResults {
  event_id: string;
  event_title: string;
  total_votes: number;
  results: CandidateResult[];
}

export interface UploadCitizensResponse {
  inserted: number;
  skipped: number;
  total: number;
  errors?: string[];
}

export interface AdminLoginResponse {
  success: boolean;
  token: string;
}

export interface ErrorResponse {
  error: string;
}

export interface SuccessResponse {
  success: boolean;
  message: string;
}
