export type VerificationStatus = 'REAL' | 'SUSPICIOUS' | 'FAKE' | 'UNVERIFIED';

export type VerificationMethod = 'qr' | 'manual' | 'ai_photo';

export type ProductRegistrationStatus = 'active' | 'inactive' | 'counterfeit_confirmed';

export type SecurityCodeStatus = 'active' | 'revoked' | 'counterfeit';

export type UserRole = 'user' | 'admin';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  role: UserRole;
  accountStatus: string;
  createdAt: string;
}

export interface ProductRecord {
  id: string;
  name: string;
  brand: string;
  manufacturer: string;
  category: string;
  description: string;
  imageUrl: string;
  batchNumber: string | null;
  registrationStatus: ProductRegistrationStatus;
  evidenceNote: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SecurityCodeSummary {
  id: string;
  productId: string;
  productName: string;
  codeMasked: string;
  qrIdentifier: string;
  status: SecurityCodeStatus;
  maxVerifications: number;
  verificationCount: number;
  createdAt: string;
  revokedAt: string | null;
}

export interface VerificationChecks {
  productFound: boolean;
  codeFound: boolean;
  codeActive: boolean;
  manufacturerRegistered: boolean;
  duplicateAlert: boolean;
}

export interface VerificationResult {
  verificationId: string;
  status: VerificationStatus;
  title: string;
  explanation: string;
  reasons: string[];
  recommendations: string[];
  method: VerificationMethod;
  codeReference: string;
  verifiedAt: string;
  scanCount: number;
  product: ProductRecord | null;
  checks: VerificationChecks;
}

export type AiAssessment =
  | 'NO_OBVIOUS_ISSUES'
  | 'POTENTIAL_INCONSISTENCIES'
  | 'UNABLE_TO_ASSESS';

export interface AiInspectionResult {
  inspectionId: string;
  assessment: AiAssessment;
  assessmentLabel: string;
  summary: string;
  observations: string[];
  warningSignals: string[];
  uncertainty: string;
  limitations: string;
  recommendedActions: string[];
  productHint: string | null;
  createdAt: string;
}

export interface VerificationHistoryItem {
  id: string;
  productId: string | null;
  productName: string | null;
  productBrand: string | null;
  productImage: string | null;
  method: VerificationMethod;
  status: VerificationStatus;
  title: string;
  reason: string;
  codeReference: string | null;
  riskSignals: string[];
  createdAt: string;
}

export interface UserStats {
  total: number;
  real: number;
  suspicious: number;
  fake: number;
  unverified: number;
  aiInspections: number;
}

export interface AdminOverviewStats {
  totalUsers: number;
  activeUsers: number;
  adminUsers: number;
  totalProducts: number;
  totalSecurityCodes: number;
  totalVerifications: number;
  totalAiInspections: number;
  realCount: number;
  suspiciousCount: number;
  fakeCount: number;
  unverifiedCount: number;
}

export interface AdminUserSummary {
  uid: string;
  fullName: string;
  email: string;
  role: UserRole;
  accountStatus: string;
  createdAt: string;
  verificationCount: number;
  inspectionCount: number;
  lastActivityAt: string | null;
}

export interface AdminVerificationItem extends VerificationHistoryItem {
  userId: string | null;
  userName: string | null;
  userEmail: string | null;
}

export interface AdminInspectionItem {
  inspectionId: string;
  userId: string | null;
  userName: string | null;
  userEmail: string | null;
  productHint: string | null;
  assessment: AiAssessment;
  summary: string;
  createdAt: string;
}
