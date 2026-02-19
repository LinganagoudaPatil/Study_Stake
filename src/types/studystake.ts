export type ParticipantStatus = "pending" | "confirmed" | "attended" | "missed";

export interface Participant {
  wallet: string;
  name: string;
  status: ParticipantStatus;
}

export interface StudySession {
  id: string;
  subject: string;
  description: string;
  dateTime: Date;
  location: string;
  locationType: "physical" | "virtual";
  stakeAmount: number;
  maxParticipants: number;
  hostWallet: string;
  hostName: string;
  participants: Participant[];
  status: "upcoming" | "active" | "completed" | "cancelled";
}

export interface User {
  walletAddress: string;
  displayName: string;
  totalEarned: number;
  attendanceRate: number;
  sessionsAttended: number;
  sessionsCreated: number;
}
