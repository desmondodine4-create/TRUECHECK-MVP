import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import QRCode from 'qrcode';
import {
  Plus,
  KeyRound,
  QrCode,
  ShieldAlert,
  Trash2,
  Ban,
  CheckCircle2,
  Copy,
  Check,
  Edit3,
  AlertCircle,
  Lock,
  Users,
  Activity,
  RefreshCw,
  Search,
  UserCheck,
  UserX,
  Camera,
} from 'lucide-react';
import { PageTransition, MotionButton } from '../animations/motion';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import { ProductImage } from '../components/common/ProductImage';
import type {
  AdminInspectionItem,
  AdminOverviewStats,
  AdminUserSummary,
  AdminVerificationItem,
  ProductRecord,
  ProductRegistrationStatus,
  SecurityCodeSummary,
  VerificationStatus,
} from '../types/truecheck';

type AdminTab = 'users' | 'activity' | 'products' | 'codes';

interface BootstrapStatus {
  hasAdmin: boolean;
  envPasscodeConfigured: boolean;
  dbPasscodeConfigured: boolean;
  isAdmin: boolean;
}

export function AdminPage() {
  const { user: currentUser, token, isAdmin, updateSession } = useAuth();

  const [bootstrap, setBootstrap] = useState<BootstrapStatus | null>(null);
  const [claimPasscode, setClaimPasscode] = useState('');
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('users');
  const [overview, setOverview] = useState<AdminOverviewStats | null>(null);
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [codes, setCodes] = useState<SecurityCodeSummary[]>([]);
  const [records, setRecords] = useState<AdminVerificationItem[]>([]);
  const [inspections, setInspections] = useState<AdminInspectionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // User & Activity Monitoring Filters
  const [userSearch, setUserSearch] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [activityView, setActivityView] = useState<'verifications' | 'inspections'>('verifications');
  const [activitySearch, setActivitySearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | VerificationStatus>('ALL');

  // Add / Edit Product State
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodBrand, setProdBrand] = useState('');
  const [prodManufacturer, setProdManufacturer] = useState('');
  const [prodCategory, setProdCategory] = useState('Consumer Electronics');
  const [prodBatch, setProdBatch] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [prodImage, setProdImage] = useState(
    '/src/assets/images/hero_inspection_showcase_1795861611258.jpg',
  );
  const [prodStatus, setProdStatus] = useState<ProductRegistrationStatus>('active');
  const [prodEvidence, setProdEvidence] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);

  // Security Code Generator State
  const [codeProductId, setCodeProductId] = useState('');
  const [customCode, setCustomCode] = useState('');
  const [maxVerifications, setMaxVerifications] = useState('10');
  const [generatingCode, setGeneratingCode] = useState(false);
  const [generatedReveal, setGeneratedReveal] = useState<{
    plaintextCode: string;
    qrIdentifier: string;
    qrDataUrl: string;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const loadAdminData = useCallback(
    async (isManualRefresh = false) => {
      if (!token || !isAdmin) return;
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      try {
        const [ovRes, uRes, pRes, cRes, vRes, iRes] = await Promise.all([
          apiRequest<{ overview: AdminOverviewStats }>('/api/admin/overview', {}, token),
          apiRequest<{ users: AdminUserSummary[] }>('/api/admin/users', {}, token),
          apiRequest<{ products: ProductRecord[] }>('/api/admin/products', {}, token),
          apiRequest<{ codes: SecurityCodeSummary[] }>('/api/admin/codes', {}, token),
          apiRequest<{ records: AdminVerificationItem[] }>('/api/admin/verifications', {}, token),
          apiRequest<{ inspections: AdminInspectionItem[] }>('/api/admin/inspections', {}, token),
        ]);
        setOverview(ovRes.overview);
        setUsers(uRes.users);
        setProducts(pRes.products);
        setCodes(cRes.codes);
        setRecords(vRes.records);
        setInspections(iRes.inspections);
        if (pRes.products.length > 0 && !codeProductId) {
          setCodeProductId(pRes.products[0].id);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load admin console.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token, isAdmin, codeProductId],
  );

  useEffect(() => {
    if (!token) return;
    apiRequest<BootstrapStatus>('/api/admin/bootstrap-status', {}, token)
      .then((res) => setBootstrap(res))
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    if (isAdmin) {
      loadAdminData(false);
    } else {
      setLoading(false);
    }
  }, [isAdmin, loadAdminData]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q),
    );
  }, [users, userSearch]);

  const selectedUserObj = useMemo(
    () => (selectedUserId ? users.find((u) => u.uid === selectedUserId) ?? null : null),
    [selectedUserId, users],
  );

  const filteredVerifications = useMemo(() => {
    const q = activitySearch.trim().toLowerCase();
    return records.filter((rec) => {
      if (selectedUserId && rec.userId !== selectedUserId) return false;
      if (statusFilter !== 'ALL' && rec.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (rec.productName ?? '').toLowerCase().includes(q) ||
        (rec.userName ?? '').toLowerCase().includes(q) ||
        (rec.userEmail ?? '').toLowerCase().includes(q) ||
        (rec.codeReference ?? '').toLowerCase().includes(q)
      );
    });
  }, [records, selectedUserId, statusFilter, activitySearch]);

  const filteredInspections = useMemo(() => {
    const q = activitySearch.trim().toLowerCase();
    return inspections.filter((insp) => {
      if (selectedUserId && insp.userId !== selectedUserId) return false;
      if (!q) return true;
      return (
        (insp.productHint ?? '').toLowerCase().includes(q) ||
        (insp.userName ?? '').toLowerCase().includes(q) ||
        (insp.userEmail ?? '').toLowerCase().includes(q) ||
        insp.summary.toLowerCase().includes(q)
      );
    });
  }, [inspections, selectedUserId, activitySearch]);

  const handleClaimAdmin = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || claiming) return;
    setClaimError(null);
    setClaiming(true);
    try {
      const data = await apiRequest<{ user: any; token: string }>(
        '/api/admin/claim',
        {
          method: 'POST',
          body: JSON.stringify({ passcode: claimPasscode }),
        },
        token,
      );
      updateSession(data.user, data.token);
      setClaimPasscode('');
    } catch (err) {
      setClaimError(err instanceof Error ? err.message : 'Unable to verify administrator access.');
    } finally {
      setClaiming(false);
    }
  };

  const handleToggleUserStatus = async (target: AdminUserSummary) => {
    if (!token) return;
    const nextStatus = target.accountStatus === 'active' ? 'suspended' : 'active';
    setError(null);
    try {
      await apiRequest(
        `/api/admin/users/${target.uid}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ accountStatus: nextStatus }),
        },
        token,
      );
      await loadAdminData(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update user status.');
    }
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setProdName('');
    setProdBrand('');
    setProdManufacturer('');
    setProdCategory('Consumer Electronics');
    setProdBatch('');
    setProdDesc('');
    setProdImage('/src/assets/images/hero_inspection_showcase_1795861611258.jpg');
    setProdStatus('active');
    setProdEvidence('');
  };

  const startEditProduct = (p: ProductRecord) => {
    setEditingProductId(p.id);
    setProdName(p.name);
    setProdBrand(p.brand);
    setProdManufacturer(p.manufacturer);
    setProdCategory(p.category);
    setProdBatch(p.batchNumber || '');
    setProdDesc(p.description);
    setProdImage(p.imageUrl);
    setProdStatus(p.registrationStatus);
    setProdEvidence(p.evidenceNote || '');
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || savingProduct) return;
    setError(null);
    setSavingProduct(true);
    try {
      const body = {
        name: prodName,
        brand: prodBrand,
        manufacturer: prodManufacturer,
        category: prodCategory,
        batchNumber: prodBatch || null,
        description: prodDesc,
        imageUrl: prodImage,
        registrationStatus: prodStatus,
        evidenceNote: prodEvidence || null,
      };
      if (editingProductId) {
        await apiRequest(
          `/api/admin/products/${editingProductId}`,
          {
            method: 'PATCH',
            body: JSON.stringify(body),
          },
          token,
        );
      } else {
        await apiRequest(
          '/api/admin/products',
          {
            method: 'POST',
            body: JSON.stringify(body),
          },
          token,
        );
      }
      resetProductForm();
      await loadAdminData(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleQuickProductStatus = async (p: ProductRecord, nextStatus: ProductRegistrationStatus) => {
    if (!token) return;
    let evidenceNote = p.evidenceNote;
    if (nextStatus === 'counterfeit_confirmed' && !evidenceNote) {
      evidenceNote =
        'Confirmed counterfeit by administrator review based on cloned serial evidence.';
    }
    try {
      await apiRequest(
        `/api/admin/products/${p.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ registrationStatus: nextStatus, evidenceNote }),
        },
        token,
      );
      await loadAdminData(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update product status.');
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!token) return;
    try {
      await apiRequest(`/api/admin/products/${id}`, { method: 'DELETE' }, token);
      await loadAdminData(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete product.');
    }
  };

  const handleGenerateCode = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !codeProductId || generatingCode) return;
    setGeneratingCode(true);
    setError(null);
    setCopiedCode(false);
    try {
      const res = await apiRequest<{
        plaintextCode: string;
        code: SecurityCodeSummary;
      }>(
        '/api/admin/codes',
        {
          method: 'POST',
          body: JSON.stringify({
            productId: codeProductId,
            customCode: customCode.trim() || undefined,
            maxVerifications: Number(maxVerifications) || 10,
          }),
        },
        token,
      );
      const qrDataUrl = await QRCode.toDataURL(res.code.qrIdentifier, {
        width: 240,
        margin: 2,
        color: { dark: '#171717', light: '#FFFFFF' },
      });
      setGeneratedReveal({
        plaintextCode: res.plaintextCode,
        qrIdentifier: res.code.qrIdentifier,
        qrDataUrl,
      });
      setCustomCode('');
      await loadAdminData(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate security code.');
    } finally {
      setGeneratingCode(false);
    }
  };

  const handleCodeStatus = async (id: string, status: 'active' | 'revoked' | 'counterfeit') => {
    if (!token) return;
    try {
      await apiRequest(
        `/api/admin/codes/${id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        },
        token,
      );
      await loadAdminData(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update security code status.');
    }
  };

  // Non-admin Gate / First-Run Claim Form
  if (!isAdmin) {
    const needsInitialSetup =
      bootstrap && !bootstrap.hasAdmin && !bootstrap.envPasscodeConfigured && !bootstrap.dbPasscodeConfigured;

    return (
      <PageTransition className="py-12 sm:py-20 bg-[#F8FAF9] min-h-[calc(100vh-140px)] flex items-center">
        <div className="max-w-md w-full mx-auto px-4 sm:px-6">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="w-11 h-11 rounded-xl bg-[#E8F7ED] text-[#16A34A] flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#171717]">
                {needsInitialSetup ? 'Set Up Administrator Access' : 'Administrator Access Required'}
              </h1>
              <p className="text-sm text-[#6B7280] mt-1.5 leading-relaxed">
                {needsInitialSetup
                  ? 'No administrator has been claimed yet. Choose an administrator passcode (at least 8 characters) to claim admin privileges for this account.'
                  : 'Enter the server administrator passcode to unlock user monitoring, activity logs, and product management.'}
              </p>
            </div>

            {claimError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-[#DC2626] flex items-start gap-2">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{claimError}</span>
              </div>
            )}

            <form onSubmit={handleClaimAdmin} className="space-y-4">
              <div>
                <label htmlFor="admin-passcode" className="block text-sm font-medium text-[#171717] mb-1.5">
                  {needsInitialSetup ? 'Create Admin Passcode' : 'Administrator Passcode'}
                </label>
                <input
                  id="admin-passcode"
                  type="password"
                  value={claimPasscode}
                  onChange={(e) => setClaimPasscode(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:border-[#16A34A]"
                />
              </div>
              <MotionButton
                type="submit"
                disabled={claiming}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-xl cursor-pointer disabled:opacity-60"
              >
                {claiming
                  ? 'Verifying...'
                  : needsInitialSetup
                    ? 'Claim Admin Access'
                    : 'Unlock Admin Console'}
              </MotionButton>
            </form>
          </div>
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition className="py-10 sm:py-12 bg-[#F8FAF9] min-h-[calc(100vh-140px)]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-6">
        {/* Header & Refresh */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#171717]">
              Developer &amp; Admin Console
            </h1>
            <p className="text-sm text-[#6B7280] mt-1">
              Monitor registered users, platform-wide verification activity, AI inspections, products, and security codes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
            <button
              type="button"
              onClick={() => loadAdminData(true)}
              disabled={refreshing}
              className="px-3.5 py-2 text-xs font-semibold text-[#171717] bg-white hover:bg-[#E8F7ED]/60 border border-[#E5E7EB] rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#16A34A] ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </button>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-[#E5E7EB] rounded-xl">
              {(
                [
                  { id: 'users', label: 'Users', icon: Users },
                  { id: 'activity', label: 'Activity Monitor', icon: Activity },
                  { id: 'products', label: 'Products', icon: Plus },
                  { id: 'codes', label: 'Codes & QR', icon: KeyRound },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                      activeTab === tab.id
                        ? 'bg-[#16A34A] text-white'
                        : 'text-[#6B7280] hover:text-[#171717]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Platform KPI Overview Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5">
            <p className="text-xs font-medium text-[#6B7280]">Registered Users</p>
            <p className="text-3xl font-bold text-[#171717] mt-2 tabular-nums">
              {loading ? '—' : overview?.totalUsers ?? 0}
            </p>
            <p className="text-xs text-[#6B7280] mt-1 tabular-nums">
              {overview?.activeUsers ?? 0} active · {overview?.adminUsers ?? 0} admin
            </p>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5">
            <p className="text-xs font-medium text-[#6B7280]">Total Verifications</p>
            <p className="text-3xl font-bold text-[#16A34A] mt-2 tabular-nums">
              {loading ? '—' : overview?.totalVerifications ?? 0}
            </p>
            <p className="text-xs text-[#6B7280] mt-1 tabular-nums">
              {overview?.realCount ?? 0} REAL · {overview?.suspiciousCount ?? 0} SUSPICIOUS ·{' '}
              {overview?.fakeCount ?? 0} FAKE
            </p>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5">
            <p className="text-xs font-medium text-[#6B7280]">AI Photo Inspections</p>
            <p className="text-3xl font-bold text-[#171717] mt-2 tabular-nums">
              {loading ? '—' : overview?.totalAiInspections ?? 0}
            </p>
            <p className="text-xs text-[#6B7280] mt-1">Gemini visual packaging checks</p>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5">
            <p className="text-xs font-medium text-[#6B7280]">Registry Catalog</p>
            <p className="text-3xl font-bold text-[#171717] mt-2 tabular-nums">
              {loading ? '—' : overview?.totalProducts ?? 0}
            </p>
            <p className="text-xs text-[#6B7280] mt-1 tabular-nums">
              {overview?.totalSecurityCodes ?? 0} security codes issued
            </p>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-[#DC2626] flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* TAB 1: USERS DIRECTORY */}
        {activeTab === 'users' && (
          <div className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-[#171717]">
                  Registered Users ({filteredUsers.length})
                </h2>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  View every account, inspect their verification activity, or manage account status.
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search name, email, or role..."
                  className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAF9] border border-[#E5E7EB] rounded-xl focus:outline-none focus:border-[#16A34A] focus:bg-white"
                />
              </div>
            </div>

            {loading ? (
              <div className="p-6 text-sm text-[#6B7280]">Loading user directory...</div>
            ) : filteredUsers.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#6B7280]">
                No registered users match your search.
              </div>
            ) : (
              <div className="divide-y divide-[#E5E7EB]">
                {filteredUsers.map((u) => {
                  const isSelf = u.uid === currentUser?.uid;
                  return (
                    <div
                      key={u.uid}
                      className="px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#F8FAF9] transition-colors"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[#171717]">{u.fullName}</span>
                          <span className="text-xs text-[#6B7280]">{u.email}</span>
                          <span
                            className={`text-xs font-semibold px-2 py-0.5 rounded-md ${
                              u.role === 'admin'
                                ? 'bg-[#E8F7ED] text-[#15803D]'
                                : 'bg-slate-100 text-[#64748B]'
                            }`}
                          >
                            {u.role}
                          </span>
                          {u.accountStatus !== 'active' && (
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-red-50 text-[#DC2626]">
                              suspended
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#6B7280] tabular-nums">
                          Joined {new Date(u.createdAt).toLocaleDateString()} ·{' '}
                          {u.verificationCount} verifications · {u.inspectionCount} AI inspections
                          {u.lastActivityAt
                            ? ` · Last active ${new Date(u.lastActivityAt).toLocaleString()}`
                            : ' · No activity yet'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedUserId(u.uid);
                            setActiveTab('activity');
                          }}
                          className="px-3 py-1.5 text-xs font-semibold text-[#15803D] bg-[#E8F7ED] hover:bg-[#16A34A]/20 rounded-lg inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Activity className="w-3.5 h-3.5" />
                          View Activity
                        </button>

                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => handleToggleUserStatus(u)}
                            className={`px-3 py-1.5 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer border transition-colors ${
                              u.accountStatus === 'active'
                                ? 'text-[#DC2626] bg-white border-red-200 hover:bg-red-50'
                                : 'text-[#15803D] bg-white border-[#16A34A]/30 hover:bg-[#E8F7ED]'
                            }`}
                          >
                            {u.accountStatus === 'active' ? (
                              <>
                                <UserX className="w-3.5 h-3.5" />
                                Suspend
                              </>
                            ) : (
                              <>
                                <UserCheck className="w-3.5 h-3.5" />
                                Activate
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: ACTIVITY MONITOR (ALL USERS + PUBLIC GUESTS) */}
        {activeTab === 'activity' && (
          <div className="space-y-4">
            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-1 bg-[#F8FAF9] border border-[#E5E7EB] rounded-xl">
                  <button
                    type="button"
                    onClick={() => setActivityView('verifications')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                      activityView === 'verifications'
                        ? 'bg-white text-[#15803D] shadow-xs border border-[#E5E7EB]'
                        : 'text-[#6B7280]'
                    }`}
                  >
                    Verification Checks ({filteredVerifications.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivityView('inspections')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer inline-flex items-center gap-1.5 ${
                      activityView === 'inspections'
                        ? 'bg-white text-[#15803D] shadow-xs border border-[#E5E7EB]'
                        : 'text-[#6B7280]'
                    }`}
                  >
                    <Camera className="w-3.5 h-3.5" />
                    AI Photo Inspections ({filteredInspections.length})
                  </button>
                </div>

                {selectedUserObj && (
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#E8F7ED] text-xs font-medium text-[#15803D]">
                    <span>Filtered to: {selectedUserObj.fullName}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedUserId(null)}
                      className="underline font-semibold cursor-pointer"
                    >
                      Show all
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={activitySearch}
                    onChange={(e) => setActivitySearch(e.target.value)}
                    placeholder="Filter by user, product, code..."
                    className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAF9] border border-[#E5E7EB] rounded-xl focus:outline-none focus:border-[#16A34A] focus:bg-white"
                  />
                </div>

                {activityView === 'verifications' && (
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as 'ALL' | VerificationStatus)}
                    aria-label="Filter by verification status"
                    className="px-3 py-2 text-xs font-semibold bg-white border border-[#E5E7EB] rounded-xl text-[#171717]"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="REAL">REAL</option>
                    <option value="SUSPICIOUS">SUSPICIOUS</option>
                    <option value="FAKE">FAKE</option>
                    <option value="UNVERIFIED">UNVERIFIED</option>
                  </select>
                )}
              </div>
            </div>

            {activityView === 'verifications' ? (
              <div className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden">
                {filteredVerifications.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#6B7280]">
                    No verification activity matches the current filters.
                  </div>
                ) : (
                  <div className="divide-y divide-[#E5E7EB]">
                    {filteredVerifications.map((rec) => (
                      <div
                        key={rec.id}
                        className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <p className="text-sm font-semibold text-[#171717] truncate">
                            {rec.productName || 'Unregistered Identifier'}
                          </p>
                          <p className="text-xs text-[#6B7280] tabular-nums">
                            <span className="font-medium text-[#171717]">
                              {rec.userName ? `${rec.userName} (${rec.userEmail})` : 'Public Guest'}
                            </span>{' '}
                            · {rec.method === 'qr' ? 'QR Scan' : 'Security Code'} ·{' '}
                            {rec.codeReference || 'N/A'} ·{' '}
                            {new Date(rec.createdAt).toLocaleString()}
                          </p>
                          <p className="text-xs text-[#6B7280] line-clamp-1">{rec.reason}</p>
                        </div>

                        <span
                          className={`text-xs font-semibold px-2.5 py-1 rounded-md self-start sm:self-center shrink-0 ${
                            rec.status === 'REAL'
                              ? 'bg-[#E8F7ED] text-[#15803D]'
                              : rec.status === 'SUSPICIOUS'
                                ? 'bg-amber-50 text-amber-800'
                                : rec.status === 'FAKE'
                                  ? 'bg-red-50 text-[#DC2626]'
                                  : 'bg-slate-100 text-[#64748B]'
                          }`}
                        >
                          {rec.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden">
                {filteredInspections.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#6B7280]">
                    No AI photo inspection activity recorded yet.
                  </div>
                ) : (
                  <div className="divide-y divide-[#E5E7EB]">
                    {filteredInspections.map((insp) => (
                      <div
                        key={insp.inspectionId}
                        className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <p className="text-sm font-semibold text-[#171717]">
                            {insp.productHint || 'Product Photo Inspection'}
                          </p>
                          <p className="text-xs text-[#6B7280] tabular-nums">
                            <span className="font-medium text-[#171717]">
                              {insp.userName
                                ? `${insp.userName} (${insp.userEmail})`
                                : 'Public Guest'}
                            </span>{' '}
                            · {new Date(insp.createdAt).toLocaleString()}
                          </p>
                          <p className="text-xs text-[#6B7280] line-clamp-2">{insp.summary}</p>
                        </div>

                        <span
                          className={`text-xs font-semibold px-2.5 py-1 rounded-md self-start sm:self-center shrink-0 ${
                            insp.assessment === 'NO_OBVIOUS_ISSUES'
                              ? 'bg-[#E8F7ED] text-[#15803D]'
                              : insp.assessment === 'POTENTIAL_INCONSISTENCIES'
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-slate-100 text-[#64748B]'
                          }`}
                        >
                          {insp.assessment.replaceAll('_', ' ')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: PRODUCTS */}
        {activeTab === 'products' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleSaveProduct}
              className="lg:col-span-5 bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#171717]">
                  {editingProductId ? 'Edit Product' : 'Add Test Product'}
                </h2>
                {editingProductId && (
                  <button
                    type="button"
                    onClick={resetProductForm}
                    className="text-xs font-medium text-[#6B7280] hover:text-[#171717] cursor-pointer"
                  >
                    Cancel edit
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#171717] mb-1">Product Name</label>
                  <input
                    required
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                    placeholder="e.g., Aura Hydrating Mist"
                    className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#16A34A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#171717] mb-1">Brand</label>
                  <input
                    required
                    value={prodBrand}
                    onChange={(e) => setProdBrand(e.target.value)}
                    placeholder="Aura Botanics"
                    className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#16A34A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#171717] mb-1">Manufacturer</label>
                  <input
                    required
                    value={prodManufacturer}
                    onChange={(e) => setProdManufacturer(e.target.value)}
                    placeholder="Aura Labs AG"
                    className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#16A34A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#171717] mb-1">Category</label>
                  <input
                    required
                    value={prodCategory}
                    onChange={(e) => setProdCategory(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#16A34A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#171717] mb-1">Batch Number</label>
                  <input
                    value={prodBatch}
                    onChange={(e) => setProdBatch(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3 py-2 text-sm font-mono border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#16A34A]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#171717] mb-1">Registration Status</label>
                  <select
                    value={prodStatus}
                    onChange={(e) => setProdStatus(e.target.value as ProductRegistrationStatus)}
                    className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg bg-white focus:outline-none focus:border-[#16A34A]"
                  >
                    <option value="active">Active (Registered)</option>
                    <option value="inactive">Inactive (Unverified)</option>
                    <option value="counterfeit_confirmed">Confirmed Counterfeit (FAKE)</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#171717] mb-1">Image URL</label>
                  <input
                    value={prodImage}
                    onChange={(e) => setProdImage(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#16A34A]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#171717] mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={prodDesc}
                    onChange={(e) => setProdDesc(e.target.value)}
                    placeholder="Packaging & product notes"
                    className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#16A34A]"
                  />
                </div>
                {prodStatus === 'counterfeit_confirmed' && (
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#DC2626] mb-1">
                      Counterfeit Evidence Note
                    </label>
                    <textarea
                      rows={2}
                      value={prodEvidence}
                      onChange={(e) => setProdEvidence(e.target.value)}
                      placeholder="Explain the authorized evidence supporting counterfeit confirmation"
                      className="w-full px-3 py-2 text-sm border border-red-200 rounded-lg focus:outline-none focus:border-[#DC2626]"
                    />
                  </div>
                )}
              </div>

              <MotionButton
                type="submit"
                disabled={savingProduct}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {savingProduct
                  ? 'Saving...'
                  : editingProductId
                    ? 'Update Product'
                    : 'Add Product'}
              </MotionButton>
            </form>

            <div className="lg:col-span-7 bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E5E7EB]">
                <h2 className="text-base font-semibold text-[#171717]">
                  Registered Products ({products.length})
                </h2>
              </div>
              {loading ? (
                <div className="p-6 text-sm text-[#6B7280]">Loading products...</div>
              ) : (
                <div className="divide-y divide-[#E5E7EB]">
                  {products.map((p) => (
                    <div key={p.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-12 h-12 rounded-lg overflow-hidden border border-[#E5E7EB] shrink-0">
                          <ProductImage src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-[#171717] truncate">{p.name}</h3>
                          <p className="text-xs text-[#6B7280] mt-0.5">
                            {p.brand} · {p.category} ·{' '}
                            <span
                              className={
                                p.registrationStatus === 'active'
                                  ? 'text-[#15803D] font-medium'
                                  : p.registrationStatus === 'counterfeit_confirmed'
                                    ? 'text-[#DC2626] font-medium'
                                    : 'text-[#64748B] font-medium'
                              }
                            >
                              {p.registrationStatus.replace('_', ' ')}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditProduct(p)}
                          className="px-2.5 py-1.5 text-xs font-medium text-[#171717] bg-[#F8FAF9] hover:bg-[#E8F7ED] border border-[#E5E7EB] rounded-lg inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        {p.registrationStatus !== 'counterfeit_confirmed' ? (
                          <button
                            type="button"
                            onClick={() => handleQuickProductStatus(p, 'counterfeit_confirmed')}
                            className="px-2.5 py-1.5 text-xs font-medium text-[#DC2626] bg-red-50 hover:bg-red-100 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                          >
                            <ShieldAlert className="w-3.5 h-3.5" />
                            Flag Fake
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleQuickProductStatus(p, 'active')}
                            className="px-2.5 py-1.5 text-xs font-medium text-[#15803D] bg-[#E8F7ED] rounded-lg inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Restore
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p.id)}
                          aria-label={`Delete ${p.name}`}
                          className="p-1.5 text-[#6B7280] hover:text-[#DC2626] rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: SECURITY CODES & QR */}
        {activeTab === 'codes' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-5">
              <form
                onSubmit={handleGenerateCode}
                className="bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-4"
              >
                <h2 className="text-base font-semibold text-[#171717]">
                  Generate Security Code &amp; QR Identifier
                </h2>
                <div>
                  <label className="block text-xs font-medium text-[#171717] mb-1">
                    Associate with Product
                  </label>
                  <select
                    value={codeProductId}
                    onChange={(e) => setCodeProductId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg bg-white focus:outline-none focus:border-[#16A34A]"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.brand})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#171717] mb-1">
                    Custom Security Code (optional — leave blank for CSPRNG auto-generation)
                  </label>
                  <input
                    value={customCode}
                    onChange={(e) => setCustomCode(e.target.value)}
                    placeholder="e.g., TC-BATCH-2026-A1"
                    className="w-full px-3 py-2 text-sm font-mono border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#16A34A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#171717] mb-1">
                    Duplicate Alert Threshold (Max Verifications)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    value={maxVerifications}
                    onChange={(e) => setMaxVerifications(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#16A34A]"
                  />
                </div>

                <MotionButton
                  type="submit"
                  disabled={generatingCode || !codeProductId}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" />
                  {generatingCode ? 'Generating...' : 'Generate Security Code & QR'}
                </MotionButton>
              </form>

              {generatedReveal && (
                <div className="bg-[#E8F7ED] border border-[#16A34A]/30 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-[#15803D]">
                      New Code Created (Displayed Once — Stored Hashed)
                    </p>
                  </div>

                  <div className="bg-white border border-[#E5E7EB] rounded-xl p-3 flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-semibold text-[#171717]">
                      {generatedReveal.plaintextCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(generatedReveal.plaintextCode);
                        setCopiedCode(true);
                      }}
                      className="px-2.5 py-1 text-xs font-medium bg-[#F8FAF9] border border-[#E5E7EB] rounded-md inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedCode ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedCode ? 'Copied' : 'Copy'}
                    </button>
                  </div>

                  <div className="flex items-center gap-4">
                    <img
                      src={generatedReveal.qrDataUrl}
                      alt={`QR code for ${generatedReveal.qrIdentifier}`}
                      className="w-28 h-28 rounded-xl border border-[#E5E7EB] bg-white p-1"
                    />
                    <div className="space-y-2 text-xs">
                      <div className="text-[#6B7280]">QR Identifier</div>
                      <div className="font-mono font-semibold text-[#171717]">
                        {generatedReveal.qrIdentifier}
                      </div>
                      <a
                        href={generatedReveal.qrDataUrl}
                        download={`${generatedReveal.qrIdentifier}.png`}
                        className="inline-flex items-center gap-1.5 text-[#15803D] font-semibold hover:underline"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        Download QR PNG
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-7 bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E5E7EB]">
                <h2 className="text-base font-semibold text-[#171717]">
                  Registered Security Codes ({codes.length})
                </h2>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Codes are stored as salted cryptographic hashes; only masked previews appear here.
                </p>
              </div>
              <div className="divide-y divide-[#E5E7EB]">
                {codes.map((c) => (
                  <div key={c.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-semibold text-[#171717]">
                          {c.codeMasked}
                        </span>
                        <span className="text-xs font-mono text-[#6B7280]">· {c.qrIdentifier}</span>
                      </div>
                      <p className="text-xs text-[#6B7280] tabular-nums">
                        {c.productName} · Checks: {c.verificationCount}/{c.maxVerifications} ·{' '}
                        <span
                          className={
                            c.status === 'active'
                              ? 'text-[#15803D] font-medium'
                              : c.status === 'revoked'
                                ? 'text-amber-700 font-medium'
                                : 'text-[#DC2626] font-medium'
                          }
                        >
                          {c.status}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {c.status !== 'revoked' && (
                        <button
                          type="button"
                          onClick={() => handleCodeStatus(c.id, 'revoked')}
                          className="px-2.5 py-1.5 text-xs font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          Revoke
                        </button>
                      )}
                      {c.status !== 'counterfeit' && (
                        <button
                          type="button"
                          onClick={() => handleCodeStatus(c.id, 'counterfeit')}
                          className="px-2.5 py-1.5 text-xs font-medium text-[#DC2626] bg-red-50 hover:bg-red-100 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                        >
                          <ShieldAlert className="w-3.5 h-3.5" />
                          Mark Fake
                        </button>
                      )}
                      {c.status !== 'active' && (
                        <button
                          type="button"
                          onClick={() => handleCodeStatus(c.id, 'active')}
                          className="px-2.5 py-1.5 text-xs font-medium text-[#15803D] bg-[#E8F7ED] rounded-lg inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Activate
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  );
}
