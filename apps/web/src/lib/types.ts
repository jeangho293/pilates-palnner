export type ClassType = "group" | "private";
export type SessionStatus = "scheduled" | "canceled" | "finished";
export type DesiredClassType = "group" | "private" | "undecided";
export type LeadSource = "search" | "instagram" | "blog" | "referral" | "walk_in" | "other";
export type ConsultationStage = "applied" | "contacted" | "trial_scheduled" | "trial_done" | "enrolled" | "dropped";

export interface PublicProduct {
  id: number;
  name: string;
  classType: ClassType;
  totalCount: number;
  validDays: number;
  price: number;
}

export interface PublicInstructor {
  id: number;
  name: string;
  profileImageUrl: string | null;
  specialties: string[];
  career: string;
}

export interface PublicSession {
  id: number;
  classType: ClassType;
  title: string;
  startedOn: string;
  endedOn: string;
  capacity: number;
  remainingSeats: number;
  status: SessionStatus;
  instructor: { id: number; name: string };
}

export interface PublicInstructorDetail extends PublicInstructor {
  introduction: string;
  sessions: PublicSession[];
}

export interface Me {
  id: number;
  name: string;
  phoneNumber: string | null;
  privacyAgreedOn: string | null;
  needsProfile: boolean;
}

export interface MyConsultation {
  id: number;
  stage: ConsultationStage;
  desiredClassType: DesiredClassType;
  desiredTimeSlot: string | null;
  leadSource: LeadSource;
  inquiry: string | null;
  createdAt: string;
  stageChangedOn: string;
  inProgress: boolean;
  trialSession: { id: number; title: string; classType: ClassType; startedOn: string; endedOn: string; instructorId: number; instructorName: string } | null;
}

export interface LoginResult {
  accessToken: string;
  isNew: boolean;
  needsProfile: boolean;
}
