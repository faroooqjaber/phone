export type CyberSystemId =
  | 'MDT_الشرطة'
  | 'MDT_العدل'
  | 'MDT_الصحة'
  | 'الهواتف'
  | 'الكهرباء'
  | 'الراديو';

export type CyberRole = 'police' | 'hacker' | 'admin';

export interface HackerLocationNode {
  id: string;
  hackerName: string;
  ip: string;
  username: string;
  password: string;
  raidNote: string;
  role: 'police' | 'hacker' | 'dual';
  x: number;
  y: number;
  compromised?: boolean;
  compromisedBy?: string;
  discoveredOnMap?: boolean;
}

export interface CyberSystemState {
  id: CyberSystemId;
  label: string;
  category: 'mdt' | 'infrastructure';
  status: 'compromised' | 'restored';
  decrypted: boolean;
  decryptKey: string;
  cipherDisplay: string;
  clueTitle: string;
  clueHint: string;
  restoredBy?: string;
  restoredAt?: string;
}

export interface CyberPresenceEntry {
  alias: string;
  locationId: string;
  lastSeenAt: number;
}

export interface CyberPresenceMap {
  police?: CyberPresenceEntry;
  hacker?: CyberPresenceEntry;
}

export type CircleRoundChallengeType =
  | 'pattern_lock'
  | 'checksum_pick'
  | 'signal_tune';

export type CircleHuntStatus =
  | 'waiting_players'
  | 'active_round'
  | 'revealed'
  | 'signal_lost';

export interface CircleHuntState {
  huntId: string;
  targetLocationId: string;
  targetIp: string;
  targetName: string;
  startedAt: string;
  circleRadiusPct: number;
  circleCenterX: number;
  circleCenterY: number;
  roundNumber: number;
  roundType: CircleRoundChallengeType;
  roundSeed: number;
  roundStartedAt: number;
  roundExpiresAt: number;
  status: CircleHuntStatus;
  winner?: 'police' | 'hacker' | null;
  lastRoundWinner?: 'police' | 'hacker' | null;
  lastActionBy?: string;
}

export interface IpBattleState {
  battleId: string;
  targetLocationId: string;
  targetIp: string;
  targetName: string;
  startedAt: string;
  expiresAt: string;
  policeProgress: number;
  hackerProgress: number;
  activeNodes: number[];
  scrambledNodes: number[];
  winner?: 'police' | 'hacker' | null;
  status: 'active' | 'finished';
  lastActionBy?: string;
}

export interface CyberWarfareState {
  version: number;
  attackId: string;
  startedAt: string;
  hackerLocations: HackerLocationNode[];
  systems: Record<CyberSystemId, CyberSystemState>;
  policeLockoutUntil: number;
  hackerLockoutUntil: number;
  compromisedHackerAccountIds: string[];
  activeIpBattle?: IpBattleState | null;
  activeHunt?: CircleHuntState | null;
  presence?: CyberPresenceMap;
  lastEventNotice?: string;
  updatedAt: string;
}

export interface CyberChatMessage {
  id: string;
  senderAlias: string;
  senderRole: CyberRole;
  text: string;
  createdAt: string;
  hijackedFromId?: string;
  systemEvent?: boolean;
}

export interface CyberTerminalSession {
  locationId: string;
  role: CyberRole;
  username: string;
  displayName: string;
  hackerName: string;
  ip: string;
  verifiedAt: string;
}

export interface TerminalLogEntry {
  id: string;
  type: 'input' | 'info' | 'success' | 'warning' | 'error' | 'code';
  text: string;
  timestamp: string;
}
