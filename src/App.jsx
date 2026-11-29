import React, { useState, useEffect, useMemo } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  LogOut,
  Users,
  Radio,
  Layers,
  Tag,
  Plus,
  Edit2,
  Trash2,
  X,
  Check,
  Info,
  Database,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Eye,
  Sparkles,
  Wifi,
  Gift,
  FileText,
  SlidersHorizontal,
  LayoutGrid,
  Table as TableIcon
} from 'lucide-react';

// ==========================================
// SUPABASE CONFIGURATION
// ==========================================
const SUPABASE_URL = 'https://mlgysecybqaghzyvwyuk.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_0ZcfFaK8UdUBvtmIFgEgzQ_MEXmaGU3';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const DEFAULT_RANGES = [
  { id: 'pr_1', label: '<$100', max_value: 100, sort_order: 1 },
  { id: 'pr_2', label: '<$130', max_value: 130, sort_order: 2 },
  { id: 'pr_3', label: '<$160', max_value: 160, sort_order: 3 },
  { id: 'pr_4', label: '<$200', max_value: 200, sort_order: 4 },
  { id: 'pr_5', label: '<$250', max_value: 250, sort_order: 5 },
  { id: 'pr_6', label: '<$300', max_value: 300, sort_order: 6 },
  { id: 'pr_7', label: '$300+', max_value: 999999, sort_order: 7 }
];

const CONTRACT_PRESETS = ['6', '12', '24', '30', '36', 'Other'];

export default function App() {
  // Auth State
  const [currentUser, setCurrentUser] = useState(null);
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Navigation State: 'matrix' | 'admin'
  const [activeView, setActiveView] = useState('matrix');
  // Admin Sub-tabs: 'offers' | 'operators' | 'segments' | 'ranges' | 'users'
  const [adminTab, setAdminTab] = useState('offers');

  // Responsive Display Mode ('auto' | 'table' | 'cards')
  const [viewMode, setViewMode] = useState('auto');
  const [isMobileScreen, setIsMobileScreen] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  // Database Data State
  const [users, setUsers] = useState([]);
  const [operators, setOperators] = useState([]);
  const [segments, setSegments] = useState([]);
  const [priceRanges, setPriceRanges] = useState(DEFAULT_RANGES);
  const [offers, setOffers] = useState([]);

  // Connection & Loading State
  const [dbStatus, setDbStatus] = useState('connecting');
  const [dbErrorMsg, setDbErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Front-end Filter State
  const [selectedSegmentId, setSelectedSegmentId] = useState('');
  const [selectedOperatorIds, setSelectedOperatorIds] = useState([]);

  // Pop-up Detail Modal State
  const [detailOffer, setDetailOffer] = useState(null);

  // Override Vite's default #root max-width: 1280px so 1080p uses 100% full width
  useEffect(() => {
    const styleEl = document.createElement('style');
    styleEl.innerHTML = `
      html, body, #root {
        width: 100% !important;
        max-width: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
      }
    `;
    document.head.appendChild(styleEl);
    return () => {
      document.head.removeChild(styleEl);
    };
  }, []);

  useEffect(() => {
    const handleResize = () => {
      setIsMobileScreen(window.innerWidth < 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const effectiveDisplayMode =
    viewMode === 'auto' ? (isMobileScreen ? 'cards' : 'table') : viewMode;

  // ==========================================
  // LOAD DATA FROM SUPABASE
  // ==========================================
  const fetchAllData = async () => {
    setIsLoading(true);
    setDbStatus('connecting');
    setDbErrorMsg('');
    try {
      const [uRes, opRes, segRes, offRes, rangeRes] = await Promise.all([
        supabase.from('app_users').select('*'),
        supabase.from('operators').select('*'),
        supabase.from('segments').select('*'),
        supabase.from('offers').select('*'),
        supabase.from('price_ranges').select('*').order('sort_order', { ascending: true })
      ]);

      if (uRes.error) throw uRes.error;
      if (opRes.error) throw opRes.error;
      if (segRes.error) throw segRes.error;
      if (offRes.error) throw offRes.error;

      setUsers(uRes.data || []);
      setOperators(opRes.data || []);
      setSegments(segRes.data || []);
      setOffers(offRes.data || []);

      if (!rangeRes.error && rangeRes.data && rangeRes.data.length > 0) {
        setPriceRanges(
          [...rangeRes.data]
            .map((r) => ({ ...r, label: String(r.label || '').replace(/\\/g, '') }))
            .sort((a, b) => Number(a.sort_order) - Number(b.sort_order))
        );
      }

      if (segRes.data && segRes.data.length > 0 && !selectedSegmentId) {
        setSelectedSegmentId(segRes.data[0].id);
      }
      if (opRes.data && opRes.data.length > 0 && selectedOperatorIds.length === 0) {
        setSelectedOperatorIds(opRes.data.map((o) => o.id));
      }

      setDbStatus('connected');
    } catch (err) {
      console.error('Supabase fetch error:', err);
      setDbStatus('error');
      setDbErrorMsg(err.message || '無法連線至 Supabase 資料庫');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // ==========================================
  // LOGIN HANDLER
  // ==========================================
  const handleLogin = (e) => {
    e.preventDefault();
    setLoginError('');
    const matched = users.find(
      (u) =>
        u.username.toLowerCase() === loginUsername.trim().toLowerCase() &&
        u.password === loginPassword
    );
    if (matched) {
      setCurrentUser(matched);
      setActiveView('matrix');
    } else {
      setLoginError('帳號或密碼不正確，請重試。');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setLoginUsername('');
    setLoginPassword('');
    setLoginError('');
  };

  // ==========================================
  // DYNAMIC PRICE BAND MATCHING (FROM DB CONFIG)
  // ==========================================
  const getMatchedRange = (minFee) => {
    const fee = Number(minFee) || 0;
    const sortedRanges = [...priceRanges].sort(
      (a, b) => Number(a.max_value) - Number(b.max_value)
    );
    for (let i = 0; i < sortedRanges.length; i++) {
      if (fee < Number(sortedRanges[i].max_value)) {
        return {
          id: sortedRanges[i].id,
          label: String(sortedRanges[i].label || '').replace(/\\/g, ''),
          order: Number(sortedRanges[i].sort_order) || i + 1
        };
      }
    }
    const last = sortedRanges[sortedRanges.length - 1];
    return last
      ? {
          id: last.id,
          label: String(last.label || '').replace(/\\/g, ''),
          order: Number(last.sort_order) || 999
        }
      : { id: 'default', label: `$${fee}`, order: 999 };
  };

  // ==========================================
  // FRONT-END MATRIX COMPUTATION
  // ==========================================
  const activeOperators = useMemo(() => {
    return operators.filter((op) => selectedOperatorIds.includes(op.id));
  }, [operators, selectedOperatorIds]);

  const filteredOffers = useMemo(() => {
    return offers
      .filter((off) => {
        if (selectedSegmentId && off.segment_id !== selectedSegmentId) return false;
        if (!selectedOperatorIds.includes(off.operator_id)) return false;
        return true;
      })
      .sort((a, b) => Number(a.min_fee) - Number(b.min_fee));
  }, [offers, selectedSegmentId, selectedOperatorIds]);

  const matrixRows = useMemo(() => {
    const bandMap = new Map();

    filteredOffers.forEach((off) => {
      const band = getMatchedRange(off.min_fee);
      if (!bandMap.has(band.id)) {
        bandMap.set(band.id, {
          id: band.id,
          label: band.label,
          order: band.order,
          byOperator: {},
          allOffersInBand: []
        });
      }
      const row = bandMap.get(band.id);
      if (!row.byOperator[off.operator_id]) {
        row.byOperator[off.operator_id] = [];
      }
      row.byOperator[off.operator_id].push(off);
      row.allOffersInBand.push(off);
    });

    const rows = Array.from(bandMap.values()).sort((a, b) => a.order - b.order);
    rows.forEach((row) => {
      Object.keys(row.byOperator).forEach((opId) => {
        row.byOperator[opId].sort((a, b) => Number(a.min_fee) - Number(b.min_fee));
      });
      row.allOffersInBand.sort((a, b) => Number(a.min_fee) - Number(b.min_fee));
    });

    return rows;
  }, [filteredOffers, priceRanges]);

  const toggleOperatorFilter = (opId) => {
    setSelectedOperatorIds((prev) =>
      prev.includes(opId) ? prev.filter((id) => id !== opId) : [...prev, opId]
    );
  };

  const formatContracts = (offer) => {
    if (Array.isArray(offer.contract_options) && offer.contract_options.length > 0) {
      return offer.contract_options
        .map((c) => (/^\d+$/.test(String(c).trim()) ? `${c}個月` : c))
        .join(' / ');
    }
    return offer.contract_months ? `${offer.contract_months}個月` : '24個月';
  };

  // ==========================================
  // ADMIN CRUD HANDLERS (SUPABASE SYNC)
  // ==========================================

  // --- 1. USERS ---
  const [editingUser, setEditingUser] = useState(null);
  const saveUser = async (userData) => {
    setIsLoading(true);
    try {
      const payload = {
        id: userData.id || `u_${Date.now()}`,
        username: userData.username.trim(),
        password: userData.password,
        role: userData.role,
        name: userData.name.trim()
      };
      const { error } = await supabase.from('app_users').upsert(payload);
      if (error) throw error;
      await fetchAllData();
      setEditingUser(null);
    } catch (err) {
      alert('儲存用戶失敗：' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const deleteUser = async (id) => {
    if (!window.confirm('確定刪除此登入帳號？')) return;
    setIsLoading(true);
    try {
      const { error } = await supabase.from('app_users').delete().eq('id', id);
      if (error) throw error;
      await fetchAllData();
    } catch (err) {
      alert('刪除失敗：' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // --- 2A. OPERATORS ---
  const [editingOperator, setEditingOperator] = useState(null);
  const saveOperator = async (opData) => {
    setIsLoading(true);
    try {
      const isNew = !opData.id;
      const newId = opData.id || `op_${Date.now()}`;
      const payload = {
        id: newId,
        name: opData.name.trim(),
        color: opData.color || '#93c5fd',
        channels: Array.isArray(opData.channels)
          ? opData.channels
          : String(opData.channels || '')
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
        notes: opData.notes || ''
      };
      const { error } = await supabase.from('operators').upsert(payload);
      if (error) throw error;
      if (isNew) {
        setSelectedOperatorIds((prev) => [...prev, newId]);
      }
      await fetchAllData();
      setEditingOperator(null);
    } catch (err) {
      alert('儲存電訊商失敗：' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const deleteOperator = async (id) => {
    if (!window.confirm('刪除電訊商會同時移除其所有服務計劃，確定刪除？')) return;
    setIsLoading(true);
    try {
      const { error } = await supabase.from('operators').delete().eq('id', id);
      if (error) throw error;
      setSelectedOperatorIds((prev) => prev.filter((item) => item !== id));
      await fetchAllData();
    } catch (err) {
      alert('刪除失敗：' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // --- 2B. SEGMENTS ---
  const [editingSegment, setEditingSegment] = useState(null);
  const saveSegment = async (segData) => {
    setIsLoading(true);
    try {
      const payload = {
        id: segData.id || `seg_${Date.now()}`,
        name: segData.name.trim()
      };
      const { error } = await supabase.from('segments').upsert(payload);
      if (error) throw error;
      await fetchAllData();
      setEditingSegment(null);
    } catch (err) {
      alert('儲存 Target Segment 失敗：' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const deleteSegment = async (id) => {
    if (!window.confirm('確定刪除此統一 Target Segment？')) return;
    setIsLoading(true);
    try {
      const { error } = await supabase.from('segments').delete().eq('id', id);
      if (error) throw error;
      await fetchAllData();
    } catch (err) {
      alert('刪除失敗：' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // --- 2C. PRICE RANGES ---
  const [editingRange, setEditingRange] = useState(null);
  const saveRange = async (rangeData) => {
    if (!rangeData.label.trim() || rangeData.max_value === '') {
      alert('請填寫區間顯示名稱及上限金額');
      return;
    }
    setIsLoading(true);
    try {
      const payload = {
        id: rangeData.id || `pr_${Date.now()}`,
        label: rangeData.label.replace(/\\/g, '').trim(),
        max_value: Number(rangeData.max_value),
        sort_order: Number(rangeData.sort_order) || priceRanges.length + 1
      };
      const { error } = await supabase.from('price_ranges').upsert(payload);
      if (error) throw error;
      await fetchAllData();
      setEditingRange(null);
    } catch (err) {
      alert('儲存價格區間失敗：' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const deleteRange = async (id) => {
    if (!window.confirm('確定刪除此價格區間？')) return;
    setIsLoading(true);
    try {
      const { error } = await supabase.from('price_ranges').delete().eq('id', id);
      if (error) throw error;
      await fetchAllData();
    } catch (err) {
      alert('刪除失敗：' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // --- 3. OFFERS ---
  const [editingOffer, setEditingOffer] = useState(null);

  const openNewOfferForm = () => {
    setEditingOffer({
      operator_id: '', // Default Null
      segment_id: segments[0]?.id || '',
      operator_segment_name: '',
      min_fee: '', // No default
      max_fee: '', // No default
      fee_note_red: '',
      fee_details: '',
      contract_options: ['24'], // Default 24
      other_contract_text: '',
      is_pool: false,
      network_type: '5G',
      local_data: '50GB',
      fup_speed: 'FUP 1Mbps',
      cba_data: '3GB 中澳', // Default 3GB 中澳
      apac_data: '',
      vas: [],
      premium_options: [],
      promo_red: '雙11(額外每 10GB 香港 + 1GB 中澳) Till 26年11月15日',
      is_highlighted: false
    });
  };

  const openEditOfferForm = (off) => {
    const existingContracts =
      Array.isArray(off.contract_options) && off.contract_options.length > 0
        ? off.contract_options
        : off.contract_months
        ? [String(off.contract_months)]
        : ['24'];

    const standardSet = ['6', '12', '24', '30', '36'];
    const customItems = existingContracts.filter((c) => !standardSet.includes(String(c)));
    const normalizedOptions = existingContracts.map((c) =>
      standardSet.includes(String(c)) ? String(c) : 'Other'
    );

    setEditingOffer({
      ...off,
      contract_options: Array.from(new Set(normalizedOptions)),
      other_contract_text: customItems.join(', ')
    });
  };

  const toggleContractOption = (opt) => {
    setEditingOffer((prev) => {
      const current = prev.contract_options || [];
      const exists = current.includes(opt);
      const updated = exists ? current.filter((item) => item !== opt) : [...current, opt];
      return { ...prev, contract_options: updated };
    });
  };

  const saveOffer = async (offData) => {
    if (!offData.operator_id) {
      alert('請先選擇電訊商！');
      return;
    }
    if (offData.min_fee === '' || offData.min_fee === null) {
      alert('請填寫最低平均月費(包括行政費)！');
      return;
    }

    setIsLoading(true);
    try {
      const minVal = Number(offData.min_fee);
      const maxVal =
        offData.max_fee === '' || offData.max_fee === null ? minVal : Number(offData.max_fee);

      const selectedOpts = offData.contract_options || ['24'];
      const finalContracts = [];
      selectedOpts.forEach((opt) => {
        if (opt === 'Other') {
          const customText = (offData.other_contract_text || '').trim();
          finalContracts.push(customText || 'Other');
        } else {
          finalContracts.push(opt);
        }
      });

      const firstNumericContract = finalContracts.find((c) => /^\d+$/.test(String(c)));

      const payload = {
        id: offData.id || `off_${Date.now()}`,
        operator_id: offData.operator_id,
        segment_id: offData.segment_id,
        operator_segment_name: offData.operator_segment_name || '',
        min_fee: minVal,
        max_fee: maxVal,
        fee_note_red: offData.fee_note_red || '',
        fee_details: offData.fee_details || '',
        contract_months: firstNumericContract ? Number(firstNumericContract) : 24,
        contract_options: finalContracts.length > 0 ? finalContracts : ['24'],
        is_pool: Boolean(offData.is_pool),
        network_type: offData.network_type || '5G',
        local_data: offData.local_data || '',
        fup_speed: offData.fup_speed || '',
        cba_data: offData.cba_data || '',
        apac_data: offData.apac_data || '',
        vas: Array.isArray(offData.vas)
          ? offData.vas
          : String(offData.vas || '')
              .split('\n')
              .map((s) => s.trim())
              .filter(Boolean),
        premium_options: Array.isArray(offData.premium_options)
          ? offData.premium_options
          : String(offData.premium_options || '')
              .split('\n')
              .map((s) => s.trim())
              .filter(Boolean),
        promo_red: offData.promo_red || '',
        is_highlighted: Boolean(offData.is_highlighted)
      };

      const { error } = await supabase.from('offers').upsert(payload);
      if (error) throw error;
      await fetchAllData();
      setEditingOffer(null);
    } catch (err) {
      alert('儲存服務計劃失敗：' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const deleteOffer = async (id) => {
    if (!window.confirm('確定刪除此服務計劃？')) return;
    setIsLoading(true);
    try {
      const { error } = await supabase.from('offers').delete().eq('id', id);
      if (error) throw error;
      await fetchAllData();
    } catch (err) {
      alert('刪除失敗：' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // ==========================================
  // VIEW 1: CLEAN LOGIN SCREEN
  // ==========================================
  if (!currentUser) {
    return (
      <div className="min-h-screen w-full bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden">
          <div className="bg-slate-900 p-6 sm:p-8 text-white">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-sky-400">
                HK Telecom Intelligence
              </span>
              {dbStatus === 'connected' ? (
                <span className="inline-flex items-center gap-1 text-xs bg-emerald-500/20 text-emerald-300 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                  <CheckCircle2 className="w-3.5 h-3.5" /> 雲端已連線
                </span>
              ) : dbStatus === 'connecting' ? (
                <span className="inline-flex items-center gap-1 text-xs bg-amber-500/20 text-amber-300 px-2.5 py-0.5 rounded-full">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" /> 連線中...
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs bg-rose-500/20 text-rose-300 px-2.5 py-0.5 rounded-full">
                  <AlertCircle className="w-3.5 h-3.5" /> 連線異常
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-bold">香港流動電訊服務計劃比較系統</h1>
            <p className="text-slate-400 text-xs sm:text-sm mt-1">
              管理層橫向一覽表及後台數據管理平台
            </p>
          </div>

          <form onSubmit={handleLogin} className="p-6 sm:p-8 space-y-5">
            {dbStatus === 'error' && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">
                資料庫連線錯誤：{dbErrorMsg}
                <button
                  type="button"
                  onClick={fetchAllData}
                  className="ml-2 underline font-semibold"
                >
                  重試
                </button>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                登入帳號 (Login ID)
              </label>
              <input
                type="text"
                required
                autoComplete="username"
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                className="w-full px-4 py-2.5 text-base border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none"
                placeholder="請輸入登入帳號"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                密碼 (Password)
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full px-4 py-2.5 text-base border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none"
                placeholder="請輸入密碼"
              />
            </div>

            {loginError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-600 text-sm rounded-xl">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={dbStatus === 'connecting'}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-3 rounded-xl transition disabled:opacity-50 text-base shadow-sm"
            >
              登入系統
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Permission Helpers
  const canAccessAdmin = currentUser.role === 'admin' || currentUser.role === 'editor';
  const isAdmin = currentUser.role === 'admin';

  // ==========================================
  // MAIN AUTHENTICATED SHELL (TRUE 100% FULL-SCREEN WIDTH)
  // ==========================================
  return (
    <div className="min-h-screen w-full bg-slate-100 flex flex-col">
      {/* FULL-BLEED TOP NAVIGATION BAR */}
      <header className="w-full bg-slate-900 text-white shadow-md sticky top-0 z-30">
        <div className="w-full px-3 sm:px-4 py-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <Radio className="w-4 h-4 text-sky-400 shrink-0" />
              <span className="font-bold text-sm sm:text-base tracking-tight">
                HK Mobile Plan Matrix
              </span>
            </div>

            {/* View Switcher */}
            <nav className="flex items-center bg-slate-800 p-0.5 rounded-lg">
              <button
                onClick={() => setActiveView('matrix')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition ${
                  activeView === 'matrix'
                    ? 'bg-sky-500 text-white shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                一覽表
              </button>
              {canAccessAdmin && (
                <button
                  onClick={() => setActiveView('admin')}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition ${
                    activeView === 'admin'
                      ? 'bg-sky-500 text-white shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  後台管理
                </button>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Sync Status Pill */}
            <button
              onClick={fetchAllData}
              title="點擊重新同步 Supabase 雲端資料"
              className="inline-flex items-center gap-1.5 text-[11px] bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 rounded-full hover:bg-emerald-500/25 transition"
            >
              <Database className="w-3 h-3" />
              <span className="hidden md:inline">已連線 Supabase</span>
              <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
            </button>

            <div className="text-right hidden sm:block leading-tight">
              <div className="text-xs font-semibold text-white">{currentUser.name}</div>
              <div className="text-[10px] text-slate-400 uppercase">{currentUser.role}</div>
            </div>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1 text-xs bg-slate-800 hover:bg-rose-600 text-slate-200 hover:text-white px-2.5 py-1 rounded-lg transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>登出</span>
            </button>
          </div>
        </div>
      </header>

      {/* ==========================================
          VIEW 2: TRUE FULL-SCREEN 1080P & MOBILE PORTRAIT VIEWER
      ========================================== */}
      {activeView === 'matrix' && (
        <main className="flex-1 w-full px-1.5 sm:px-2.5 py-2 space-y-2">
          {/* SLIM SINGLE-LINE COMPACT FILTER BAR */}
          <div className="w-full bg-white rounded-lg shadow-xs border border-slate-200 px-3 py-2 flex flex-col lg:flex-row lg:items-center justify-between gap-2">
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-4">
              {/* Target Segment Selector */}
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <label className="text-xs font-bold uppercase text-slate-500 whitespace-nowrap">
                  Target Segment:
                </label>
                <select
                  value={selectedSegmentId}
                  onChange={(e) => setSelectedSegmentId(e.target.value)}
                  className="flex-1 sm:flex-initial bg-slate-50 border border-slate-300 text-slate-900 text-xs sm:text-sm font-bold rounded-md px-2.5 py-1 focus:ring-2 focus:ring-sky-500 outline-none sm:min-w-[210px]"
                >
                  {segments.map((seg) => (
                    <option key={seg.id} value={seg.id}>
                      {seg.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Multi-Select Operators */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-bold uppercase text-slate-500 mr-0.5">電訊商:</span>
                {operators.map((op) => {
                  const active = selectedOperatorIds.includes(op.id);
                  return (
                    <button
                      key={op.id}
                      onClick={() => toggleOperatorFilter(op.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold border transition ${
                        active
                          ? 'border-slate-800 shadow-2xs text-slate-900'
                          : 'bg-slate-50 border-slate-200 text-slate-400 opacity-60'
                      }`}
                      style={{ backgroundColor: active ? op.color : undefined }}
                    >
                      {active && <Check className="w-3 h-3" />}
                      {op.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Controls: Display Layout Switcher & Hint */}
            <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 pt-1.5 lg:pt-0 border-t lg:border-t-0 border-slate-100">
              <div className="text-[11px] text-slate-500 flex items-center gap-1">
                <Info className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                <span>點擊計劃查看月費明細及禮品</span>
              </div>

              {/* Manual Layout Toggle */}
              <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-md border border-slate-200">
                <button
                  onClick={() => setViewMode('table')}
                  title="1080P 全寬橫向一覽表"
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold transition ${
                    effectiveDisplayMode === 'table'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <TableIcon className="w-3 h-3" />
                  <span>橫向表</span>
                </button>
                <button
                  onClick={() => setViewMode('cards')}
                  title="手機直屏卡片模式 (Mobile Portrait)"
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold transition ${
                    effectiveDisplayMode === 'cards'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <LayoutGrid className="w-3 h-3" />
                  <span>直屏卡片</span>
                </button>
              </div>
            </div>
          </div>

          {/* EMPTY STATES */}
          {activeOperators.length === 0 ? (
            <div className="w-full bg-white rounded-lg border border-slate-200 p-10 text-center text-sm text-slate-500">
              請在上方至少選擇一間流動電訊商進行比較。
            </div>
          ) : matrixRows.length === 0 ? (
            <div className="w-full bg-white rounded-lg border border-slate-200 p-10 text-center text-sm text-slate-500">
              此 Target Segment 下暫無符合條件的服務計劃。
            </div>
          ) : effectiveDisplayMode === 'table' ? (
            /* ==========================================
               100% FULL-SCREEN HIGH-DENSITY MATRIX TABLE
               (PURE PERCENTAGE WIDTHS: NARROW MONTHLY FEE 18% : WIDE ENTITLEMENT 82%)
            ========================================== */
            <div className="w-full bg-white rounded-lg shadow-xs border border-slate-300 overflow-hidden">
              <div className="w-full overflow-x-auto">
                <table className="w-full table-fixed border-collapse text-left min-w-[960px]">
                  <colgroup>
                    <col style={{ width: '4.5%' }} />
                    {activeOperators.map((op) => {
                      const opTotalPct = 95.5 / activeOperators.length;
                      const feePct = (opTotalPct * 0.18).toFixed(2);
                      const entPct = (opTotalPct * 0.82).toFixed(2);
                      return (
                        <React.Fragment key={`col-${op.id}`}>
                          <col style={{ width: `${feePct}%` }} />
                          <col style={{ width: `${entPct}%` }} />
                        </React.Fragment>
                      );
                    })}
                  </colgroup>

                  {/* COMPACT TWO-TIER STICKY TABLE HEADER */}
                  <thead>
                    <tr>
                      <th
                        rowSpan={2}
                        style={{ width: '4.5%' }}
                        className="sticky left-0 z-20 bg-slate-100 border-b-2 border-r border-slate-300 px-1 py-1.5 text-center text-[11px] xl:text-xs font-extrabold text-slate-700 uppercase"
                      >
                        Range
                        <div className="text-[9px] font-normal text-slate-500 leading-none mt-0.5">
                          (平至貴)
                        </div>
                      </th>
                      {activeOperators.map((op) => (
                        <th
                          key={op.id}
                          colSpan={2}
                          className="border-b border-r border-slate-300 px-2 py-1.5 text-center text-sm xl:text-base font-black text-slate-900 tracking-wide"
                          style={{ backgroundColor: op.color }}
                        >
                          {op.name}
                        </th>
                      ))}
                    </tr>

                    <tr>
                      {activeOperators.map((op) => {
                        const opTotalPct = 95.5 / activeOperators.length;
                        const feePct = (opTotalPct * 0.18).toFixed(2);
                        const entPct = (opTotalPct * 0.82).toFixed(2);
                        return (
                          <React.Fragment key={`${op.id}-sub`}>
                            <th
                              className="border-b-2 border-r border-slate-300 px-1 py-1 text-center text-[10px] xl:text-[11px] font-bold text-slate-800 leading-tight"
                              style={{ backgroundColor: `${op.color}99`, width: `${feePct}%` }}
                            >
                              Monthly Fee
                            </th>
                            <th
                              className="border-b-2 border-r border-slate-300 px-2 py-1 text-center text-[10px] xl:text-[11px] font-bold text-slate-800 leading-tight"
                              style={{ backgroundColor: `${op.color}99`, width: `${entPct}%` }}
                            >
                              Entitlement
                            </th>
                          </React.Fragment>
                        );
                      })}
                    </tr>
                  </thead>

                  {/* HIGH-DENSITY TABLE BODY */}
                  <tbody>
                    {matrixRows.map((row) => {
                      const maxStack = Math.max(
                        1,
                        ...activeOperators.map((op) => (row.byOperator[op.id] || []).length)
                      );

                      return Array.from({ length: maxStack }).map((_, stackIdx) => (
                        <tr
                          key={`${row.id}-${stackIdx}`}
                          className="border-b border-slate-300 hover:bg-slate-50/70 transition"
                        >
                          {stackIdx === 0 && (
                            <td
                              rowSpan={maxStack}
                              className="sticky left-0 z-10 bg-slate-50 border-r border-slate-300 px-1 py-2 text-center font-extrabold text-xs xl:text-sm text-slate-800 align-middle"
                            >
                              {row.label}
                            </td>
                          )}

                          {activeOperators.map((op) => {
                            const offer = (row.byOperator[op.id] || [])[stackIdx];

                            if (!offer) {
                              return (
                                <React.Fragment key={`${op.id}-empty-${stackIdx}`}>
                                  <td className="border-r border-slate-200 px-1.5 py-1.5 bg-white"></td>
                                  <td className="border-r border-slate-300 px-2 py-1.5 bg-white"></td>
                                </React.Fragment>
                              );
                            }

                            const feeText =
                              Number(offer.min_fee) === Number(offer.max_fee)
                                ? `$${offer.min_fee}`
                                : `$${offer.min_fee}-$${offer.max_fee}`;

                            const cellBg = offer.is_highlighted ? 'bg-yellow-300' : 'bg-white';

                            return (
                              <React.Fragment key={offer.id}>
                                {/* Narrow Monthly Fee Cell */}
                                <td
                                  onClick={() => setDetailOffer(offer)}
                                  className={`border-r border-slate-200 px-1.5 py-1.5 align-top cursor-pointer group break-words ${cellBg}`}
                                >
                                  <div className="flex items-start justify-between gap-0.5">
                                    <span
                                      className={`font-extrabold text-xs xl:text-sm leading-tight ${
                                        offer.is_highlighted ? 'text-red-600' : 'text-slate-900'
                                      }`}
                                    >
                                      {feeText}
                                    </span>
                                    <Eye className="w-3 h-3 text-slate-400 opacity-0 group-hover:opacity-100 transition shrink-0 mt-0.5" />
                                  </div>

                                  {offer.fee_note_red && (
                                    <div className="text-[10px] font-semibold text-red-600 leading-tight mt-0.5">
                                      {offer.fee_note_red}
                                    </div>
                                  )}
                                </td>

                                {/* Wide Entitlement Cell */}
                                <td
                                  onClick={() => setDetailOffer(offer)}
                                  className={`border-r border-slate-300 px-2.5 py-1.5 align-top cursor-pointer text-[11px] xl:text-xs leading-snug break-words ${cellBg}`}
                                >
                                  {offer.is_pool && (
                                    <span className="inline-block bg-indigo-600 text-white text-[9px] font-bold px-1.5 py-0.2 rounded mr-1">
                                      POOL DATA
                                    </span>
                                  )}

                                  <div className="font-bold text-slate-900">
                                    {offer.local_data} ({offer.network_type})
                                    {offer.fup_speed ? ` ${offer.fup_speed}` : ''}
                                  </div>

                                  {offer.cba_data && (
                                    <div className="text-slate-800">{offer.cba_data}</div>
                                  )}

                                  {offer.apac_data && (
                                    <div className="text-slate-800">{offer.apac_data}</div>
                                  )}

                                  {offer.vas && offer.vas.length > 0 && (
                                    <div className="text-slate-700">
                                      {offer.vas.join(' / ')}
                                    </div>
                                  )}

                                  {offer.premium_options && offer.premium_options.length > 0 && (
                                    <div className="text-slate-900 font-medium">
                                      {offer.premium_options.length === 1 ? (
                                        <span>{offer.premium_options[0]}</span>
                                      ) : (
                                        <div>
                                          {offer.premium_options.map((opt, idx) => (
                                            <div key={idx}>
                                              {idx + 1}. {opt}
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  )}

                                  {offer.promo_red && (
                                    <div className="text-[10px] xl:text-[11px] font-bold text-red-600 mt-0.5 leading-tight">
                                      {offer.promo_red}
                                    </div>
                                  )}
                                </td>
                              </React.Fragment>
                            );
                          })}
                        </tr>
                      ));
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* ==========================================
               MOBILE PORTRAIT RESPONSIVE CARD STREAM (1080px PORTRAIT)
            ========================================== */
            <div className="w-full space-y-4">
              {matrixRows.map((row) => (
                <section key={row.id} className="space-y-2.5">
                  <div className="sticky top-11 z-10 bg-slate-800 text-white px-3.5 py-2 rounded-lg shadow-xs flex items-center justify-between">
                    <span className="font-extrabold text-sm tracking-wide">
                      價格區間：{row.label}
                    </span>
                    <span className="text-xs text-slate-300">
                      {row.allOffersInBand.length} 個方案 (由平至貴)
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {row.allOffersInBand.map((offer) => {
                      const op = operators.find((o) => o.id === offer.operator_id);
                      const feeText =
                        Number(offer.min_fee) === Number(offer.max_fee)
                          ? `$${offer.min_fee}`
                          : `$${offer.min_fee} - $${offer.max_fee}`;

                      return (
                        <div
                          key={offer.id}
                          onClick={() => setDetailOffer(offer)}
                          className={`rounded-xl border shadow-xs overflow-hidden cursor-pointer transition active:scale-[0.99] ${
                            offer.is_highlighted
                              ? 'bg-yellow-200 border-amber-400'
                              : 'bg-white border-slate-200'
                          }`}
                        >
                          <div
                            className="px-3.5 py-2 flex items-center justify-between border-b border-slate-200/70"
                            style={{ backgroundColor: op?.color || '#e2e8f0' }}
                          >
                            <span className="font-black text-base text-slate-900">
                              {op?.name}
                            </span>
                            <div className="text-right">
                              <span
                                className={`font-black text-lg ${
                                  offer.is_highlighted ? 'text-red-600' : 'text-slate-900'
                                }`}
                              >
                                {feeText}
                              </span>
                              <span className="text-xs text-slate-700 ml-1">/月</span>
                            </div>
                          </div>

                          <div className="p-3.5 space-y-1.5 text-xs sm:text-sm">
                            {offer.fee_note_red && (
                              <div className="text-xs font-bold text-red-600">
                                {offer.fee_note_red}
                              </div>
                            )}

                            {offer.is_pool && (
                              <span className="inline-block bg-indigo-600 text-white text-[10px] font-bold px-2 py-0.5 rounded">
                                POOL DATA 共享數據
                              </span>
                            )}

                            <div className="font-bold text-slate-900 text-sm sm:text-base">
                              {offer.local_data} ({offer.network_type}){' '}
                              {offer.fup_speed ? offer.fup_speed : ''}
                            </div>

                            {offer.cba_data && (
                              <div className="text-slate-800">{offer.cba_data}</div>
                            )}

                            {offer.apac_data && (
                              <div className="text-slate-800">{offer.apac_data}</div>
                            )}

                            {offer.vas && offer.vas.length > 0 && (
                              <div className="text-slate-600 text-xs">
                                增值服務：{offer.vas.join(' / ')}
                              </div>
                            )}

                            {offer.premium_options && offer.premium_options.length > 0 && (
                              <div className="text-slate-900 font-medium text-xs bg-slate-50/80 p-2 rounded-lg border border-slate-200/80">
                                {offer.premium_options.map((opt, idx) => (
                                  <div key={idx}>• {opt}</div>
                                ))}
                              </div>
                            )}

                            {offer.promo_red && (
                              <div className="text-xs font-bold text-red-600 pt-0.5">
                                {offer.promo_red}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </main>
      )}

      {/* ==========================================
          POP-UP MODAL: OFFER DETAILS & CALCULATIONS
      ========================================== */}
      {detailOffer && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          onClick={() => setDetailOffer(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {(() => {
              const op = operators.find((o) => o.id === detailOffer.operator_id);
              const seg = segments.find((s) => s.id === detailOffer.segment_id);
              const feeDisplay =
                Number(detailOffer.min_fee) === Number(detailOffer.max_fee)
                  ? `$${detailOffer.min_fee}`
                  : `$${detailOffer.min_fee} - $${detailOffer.max_fee}`;

              return (
                <>
                  <div
                    className="px-5 py-4 flex items-center justify-between border-b border-slate-200"
                    style={{ backgroundColor: op?.color || '#e2e8f0' }}
                  >
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-slate-800/80">
                        {op?.name} • {seg?.name}
                      </div>
                      <h3 className="text-lg font-black text-slate-900 mt-0.5">
                        平均月費(包括行政費)：{feeDisplay}
                      </h3>
                    </div>
                    <button
                      onClick={() => setDetailOffer(null)}
                      className="p-1.5 rounded-full bg-white/70 hover:bg-white text-slate-800 transition"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto text-sm">
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                      <div className="flex items-center gap-1.5 font-bold text-amber-900 mb-1">
                        <FileText className="w-4 h-4" />
                        <span>平均月費計算明細 (Fee Details)</span>
                      </div>
                      <p className="text-slate-800 whitespace-pre-line">
                        {detailOffer.fee_details || '暫無額外計算備註'}
                      </p>
                      {detailOffer.fee_note_red && (
                        <p className="text-xs font-bold text-red-600 mt-1.5">
                          備註：{detailOffer.fee_note_red}
                        </p>
                      )}
                      <div className="mt-2 text-xs text-slate-700">
                        可選合約期：<strong>{formatContracts(detailOffer)}</strong>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                        <Wifi className="w-4 h-4 text-sky-600" />
                        <span>基本服務與數據用量</span>
                      </h4>
                      <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 space-y-1.5 text-xs">
                        {detailOffer.is_pool && (
                          <div className="font-bold text-indigo-700">
                            ★ 共享數據計劃 (Pool Data)：本地與漫遊共享同一數據流量池
                          </div>
                        )}
                        <div>
                          <span className="text-slate-500">香港本地數據：</span>
                          <strong className="text-slate-900">
                            {detailOffer.local_data} ({detailOffer.network_type})
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-500">其後任用速度 (FUP)：</span>
                          <strong className="text-slate-900">
                            {detailOffer.fup_speed || '不適用 / 按用量收費'}
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-500">大灣區 / 中澳漫遊數據：</span>
                          <strong className="text-slate-900">
                            {detailOffer.cba_data || '不包括'}
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-500">亞太區 / 國際漫遊：</span>
                          <strong className="text-slate-900">
                            {detailOffer.apac_data || '不包括'}
                          </strong>
                        </div>
                      </div>
                    </div>

                    {detailOffer.vas && detailOffer.vas.length > 0 && (
                      <div>
                        <h4 className="font-bold text-slate-900 flex items-center gap-1.5 mb-1.5">
                          <Sparkles className="w-4 h-4 text-purple-600" />
                          <span>已包增值服務 (Included VAS)</span>
                        </h4>
                        <div className="flex flex-wrap gap-1.5">
                          {detailOffer.vas.map((v, i) => (
                            <span
                              key={i}
                              className="bg-purple-50 text-purple-800 border border-purple-200 px-2.5 py-1 rounded-lg text-xs font-medium"
                            >
                              {v}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {detailOffer.premium_options && detailOffer.premium_options.length > 0 && (
                      <div>
                        <h4 className="font-bold text-slate-900 flex items-center gap-1.5 mb-1.5">
                          <Gift className="w-4 h-4 text-emerald-600" />
                          <span>額外禮遇 / 客戶可選優惠 (Extra Premium)</span>
                        </h4>
                        <ul className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5 space-y-1 text-xs text-emerald-950">
                          {detailOffer.premium_options.map((opt, idx) => (
                            <li key={idx} className="font-medium">
                              選項 {idx + 1}：{opt}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {detailOffer.promo_red && (
                      <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-bold text-red-700">
                        限時促銷備註：{detailOffer.promo_red}
                      </div>
                    )}
                  </div>

                  <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
                    <button
                      onClick={() => setDetailOffer(null)}
                      className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-lg hover:bg-slate-800"
                    >
                      關閉視窗
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* ==========================================
          VIEW 3: BACK-END ADMIN MANAGEMENT PANEL
      ========================================== */}
      {activeView === 'admin' && canAccessAdmin && (
        <main className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-5 space-y-4">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-2 flex flex-wrap gap-1.5 sm:gap-2">
            <button
              onClick={() => setAdminTab('offers')}
              className={`inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition ${
                adminTab === 'offers'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Tag className="w-4 h-4" />
              <span>服務計劃 (Offers)</span>
            </button>

            {isAdmin && (
              <>
                <button
                  onClick={() => setAdminTab('operators')}
                  className={`inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition ${
                    adminTab === 'operators'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Radio className="w-4 h-4" />
                  <span>電訊商與渠道</span>
                </button>

                <button
                  onClick={() => setAdminTab('segments')}
                  className={`inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition ${
                    adminTab === 'segments'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Layers className="w-4 h-4" />
                  <span>Target Segments</span>
                </button>

                <button
                  onClick={() => setAdminTab('ranges')}
                  className={`inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition ${
                    adminTab === 'ranges'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  <span>價錢 Range 設定</span>
                </button>

                <button
                  onClick={() => setAdminTab('users')}
                  className={`inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition ${
                    adminTab === 'users'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>帳號與權限</span>
                </button>
              </>
            )}
          </div>

          {/* TAB A: OFFERS MANAGEMENT */}
          {adminTab === 'offers' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  服務計劃管理 ({offers.length})
                </h2>
                <button
                  onClick={openNewOfferForm}
                  className="inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-bold px-3.5 sm:px-4 py-2 rounded-lg shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>新增服務計劃 Offer</span>
                </button>
              </div>

              {editingOffer && (
                <div className="bg-white rounded-xl shadow-md border-2 border-sky-500 p-4 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <h3 className="font-bold text-base text-slate-900">
                      {editingOffer.id ? '編輯服務計劃' : '新增服務計劃'}
                    </h3>
                    <button
                      onClick={() => setEditingOffer(null)}
                      className="text-slate-400 hover:text-slate-700"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">電訊商 *</label>
                      <select
                        value={editingOffer.operator_id}
                        onChange={(e) =>
                          setEditingOffer({ ...editingOffer, operator_id: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
                      >
                        <option value="">-- 請選擇電訊商 (Null) --</option>
                        {operators.map((op) => (
                          <option key={op.id} value={op.id}>
                            {op.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        統一 Target Segment *
                      </label>
                      <select
                        value={editingOffer.segment_id}
                        onChange={(e) =>
                          setEditingOffer({ ...editingOffer, segment_id: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
                      >
                        {segments.map((seg) => (
                          <option key={seg.id} value={seg.id}>
                            {seg.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        該台原始客群名稱 (僅供後台備註)
                      </label>
                      <input
                        type="text"
                        placeholder="例：MNP 尊尚 / 雙11快閃"
                        value={editingOffer.operator_segment_name || ''}
                        onChange={(e) =>
                          setEditingOffer({
                            ...editingOffer,
                            operator_segment_name: e.target.value
                          })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        最低平均月費(包括行政費) ($) *
                      </label>
                      <input
                        type="number"
                        placeholder="請輸入金額"
                        value={editingOffer.min_fee}
                        onChange={(e) =>
                          setEditingOffer({ ...editingOffer, min_fee: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        最高平均月費(包括行政費) ($)
                      </label>
                      <input
                        type="number"
                        placeholder="若單一月費可留空"
                        value={editingOffer.max_fee}
                        onChange={(e) =>
                          setEditingOffer({ ...editingOffer, max_fee: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        合約期(月) (可多選)
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {CONTRACT_PRESETS.map((opt) => {
                          const checked = (editingOffer.contract_options || []).includes(opt);
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => toggleContractOption(opt)}
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition ${
                                checked
                                  ? 'bg-slate-900 text-white border-slate-900'
                                  : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {(editingOffer.contract_options || []).includes('Other') && (
                        <input
                          type="text"
                          placeholder="請輸入其他合約期 (例：48個月 / 無合約)"
                          value={editingOffer.other_contract_text || ''}
                          onChange={(e) =>
                            setEditingOffer({
                              ...editingOffer,
                              other_contract_text: e.target.value
                            })
                          }
                          className="mt-2 w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs"
                        />
                      )}
                    </div>

                    <div className="md:col-span-3">
                      <label className="block font-semibold text-slate-700 mb-1">
                        月費紅字簡短備註 (直接顯示於一覽表月費下方)
                      </label>
                      <input
                        type="text"
                        placeholder="例：(36mth -$20) 或 (Double 11 Offer) till 13/11/2026"
                        value={editingOffer.fee_note_red || ''}
                        onChange={(e) =>
                          setEditingOffer({ ...editingOffer, fee_note_red: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2"
                      />
                    </div>

                    <div className="md:col-span-3">
                      <label className="block font-semibold text-slate-700 mb-1">
                        平均月費詳細計算明細 (點擊 Pop-up 視窗顯示)
                      </label>
                      <textarea
                        rows={2}
                        placeholder="例：原價 $158，扣除每月 $30 回贈及免除 $18 行政費，平均月費 $110"
                        value={editingOffer.fee_details || ''}
                        onChange={(e) =>
                          setEditingOffer({ ...editingOffer, fee_details: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">網絡制式</label>
                      <select
                        value={editingOffer.network_type}
                        onChange={(e) =>
                          setEditingOffer({ ...editingOffer, network_type: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
                      >
                        <option value="5G">5G</option>
                        <option value="4.5G 42Mbps">4.5G 42Mbps</option>
                        <option value="4G">4G</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        本地數據用量
                      </label>
                      <input
                        type="text"
                        placeholder="例：50GB 或 110GB"
                        value={editingOffer.local_data || ''}
                        onChange={(e) =>
                          setEditingOffer({ ...editingOffer, local_data: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        其後任用速度 (FUP)
                      </label>
                      <input
                        type="text"
                        placeholder="例：FUP 1Mbps (留空代表無任用)"
                        value={editingOffer.fup_speed || ''}
                        onChange={(e) =>
                          setEditingOffer({ ...editingOffer, fup_speed: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        大灣區 / 中澳漫遊數據
                      </label>
                      <input
                        type="text"
                        value={editingOffer.cba_data || ''}
                        onChange={(e) =>
                          setEditingOffer({ ...editingOffer, cba_data: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        亞太 / 國際漫遊數據
                      </label>
                      <input
                        type="text"
                        placeholder="例：15Day APAC 或 2GB Global"
                        value={editingOffer.apac_data || ''}
                        onChange={(e) =>
                          setEditingOffer({ ...editingOffer, apac_data: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2"
                      />
                    </div>

                    <div className="flex flex-col justify-center gap-2 pt-2">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editingOffer.is_pool}
                          onChange={(e) =>
                            setEditingOffer({ ...editingOffer, is_pool: e.target.checked })
                          }
                          className="rounded text-indigo-600"
                        />
                        <span className="font-semibold text-indigo-800">
                          Pool Data (本地與漫遊共享流量)
                        </span>
                      </label>

                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editingOffer.is_highlighted}
                          onChange={(e) =>
                            setEditingOffer({ ...editingOffer, is_highlighted: e.target.checked })
                          }
                          className="rounded text-amber-500"
                        />
                        <span className="font-semibold text-amber-800">
                          黃底重點突顯 (限時快閃 Offer)
                        </span>
                      </label>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Included VAS (每行一項)
                      </label>
                      <textarea
                        rows={3}
                        placeholder="來電顯示&#10;留言信箱"
                        value={
                          Array.isArray(editingOffer.vas)
                            ? editingOffer.vas.join('\n')
                            : editingOffer.vas || ''
                        }
                        onChange={(e) => setEditingOffer({ ...editingOffer, vas: e.target.value })}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Extra Premium 禮品/多選優惠 (每行一項)
                      </label>
                      <textarea
                        rows={3}
                        placeholder="1,000 HS Coupon&#10;$500 Handset Voucher"
                        value={
                          Array.isArray(editingOffer.premium_options)
                            ? editingOffer.premium_options.join('\n')
                            : editingOffer.premium_options || ''
                        }
                        onChange={(e) =>
                          setEditingOffer({ ...editingOffer, premium_options: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        促銷紅字重點 (顯示於 Entitlement 底部)
                      </label>
                      <textarea
                        rows={3}
                        value={editingOffer.promo_red || ''}
                        onChange={(e) =>
                          setEditingOffer({ ...editingOffer, promo_red: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                    <button
                      onClick={() => setEditingOffer(null)}
                      className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      取消
                    </button>
                    <button
                      onClick={() => saveOffer(editingOffer)}
                      className="px-5 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-sm font-bold"
                    >
                      儲存至雲端
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                    <tr>
                      <th className="p-3">電訊商</th>
                      <th className="p-3">統一 Segment</th>
                      <th className="p-3">平均月費(包行政費)</th>
                      <th className="p-3">合約期</th>
                      <th className="p-3">數據內容</th>
                      <th className="p-3 text-right">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {offers
                      .slice()
                      .sort((a, b) => Number(a.min_fee) - Number(b.min_fee))
                      .map((off) => {
                        const op = operators.find((o) => o.id === off.operator_id);
                        const seg = segments.find((s) => s.id === off.segment_id);
                        return (
                          <tr key={off.id} className="hover:bg-slate-50">
                            <td className="p-3 font-bold">
                              <span
                                className="px-2.5 py-1 rounded text-xs"
                                style={{ backgroundColor: op?.color || '#e2e8f0' }}
                              >
                                {op?.name || off.operator_id}
                              </span>
                            </td>
                            <td className="p-3 text-slate-700">{seg?.name}</td>
                            <td className="p-3 font-bold text-slate-900">
                              ${off.min_fee}
                              {Number(off.max_fee) > Number(off.min_fee)
                                ? ` - $${off.max_fee}`
                                : ''}
                            </td>
                            <td className="p-3 text-xs text-slate-600">
                              {formatContracts(off)}
                            </td>
                            <td className="p-3 text-xs text-slate-600">
                              {off.local_data} ({off.network_type}){' '}
                              {off.cba_data ? `| ${off.cba_data}` : ''}
                            </td>
                            <td className="p-3 text-right space-x-2">
                              <button
                                onClick={() => openEditOfferForm(off)}
                                className="p-1.5 text-sky-600 hover:bg-sky-50 rounded"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => deleteOffer(off.id)}
                                className="p-1.5 text-rose-600 hover:bg-rose-50 rounded"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB B: OPERATORS & CHANNELS */}
          {adminTab === 'operators' && isAdmin && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">流動電訊商與銷售渠道設定</h2>
                <button
                  onClick={() =>
                    setEditingOperator({
                      name: '',
                      color: '#bae6fd',
                      channels: ['門市', '網上商店'],
                      notes: ''
                    })
                  }
                  className="inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold px-4 py-2 rounded-lg"
                >
                  <Plus className="w-4 h-4" />
                  <span>新增電訊商</span>
                </button>
              </div>

              {editingOperator && (
                <div className="bg-white rounded-xl shadow-md border-2 border-sky-500 p-5 space-y-4 text-sm">
                  <h3 className="font-bold text-slate-900">
                    {editingOperator.id ? '編輯電訊商' : '新增電訊商'}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block font-semibold mb-1">電訊商名稱 *</label>
                      <input
                        type="text"
                        value={editingOperator.name}
                        onChange={(e) =>
                          setEditingOperator({ ...editingOperator, name: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2"
                        placeholder="例：SmarTone / Birdie"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">代表表頭顏色</label>
                      <input
                        type="color"
                        value={editingOperator.color}
                        onChange={(e) =>
                          setEditingOperator({ ...editingOperator, color: e.target.value })
                        }
                        className="w-full h-10 border border-slate-300 rounded-lg px-1 py-1"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">銷售渠道 (以逗號分隔)</label>
                      <input
                        type="text"
                        value={
                          Array.isArray(editingOperator.channels)
                            ? editingOperator.channels.join(', ')
                            : editingOperator.channels
                        }
                        onChange={(e) =>
                          setEditingOperator({ ...editingOperator, channels: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2"
                        placeholder="門市, 街站, 企業直銷"
                      />
                    </div>
                    <div className="md:col-span-3">
                      <label className="block font-semibold mb-1">備註 / 市場定位</label>
                      <input
                        type="text"
                        value={editingOperator.notes}
                        onChange={(e) =>
                          setEditingOperator({ ...editingOperator, notes: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setEditingOperator(null)}
                      className="px-4 py-2 border border-slate-300 rounded-lg"
                    >
                      取消
                    </button>
                    <button
                      onClick={() => saveOperator(editingOperator)}
                      className="px-4 py-2 bg-sky-600 text-white font-bold rounded-lg"
                    >
                      儲存電訊商
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {operators.map((op) => (
                  <div
                    key={op.id}
                    className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex items-start justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className="w-4 h-4 rounded-full border border-slate-300"
                          style={{ backgroundColor: op.color }}
                        />
                        <h3 className="font-bold text-base text-slate-900">{op.name}</h3>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">{op.notes}</p>
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {(op.channels || []).map((ch, idx) => (
                          <span
                            key={idx}
                            className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200"
                          >
                            {ch}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => setEditingOperator(op)}
                        className="p-1.5 text-sky-600 hover:bg-sky-50 rounded"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteOperator(op.id)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB C: ALIGNED TARGET SEGMENTS */}
          {adminTab === 'segments' && isAdmin && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">統一 Target Segment 分類</h2>
                  <p className="text-xs text-slate-500">
                    用於橫向對齊各台不同名稱的客群（例如：轉台尊享、家庭共享、學生優惠）
                  </p>
                </div>
                <button
                  onClick={() => setEditingSegment({ name: '' })}
                  className="inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold px-4 py-2 rounded-lg"
                >
                  <Plus className="w-4 h-4" />
                  <span>新增統一 Segment</span>
                </button>
              </div>

              {editingSegment && (
                <div className="bg-white rounded-xl shadow-md border-2 border-sky-500 p-4 flex items-center gap-3">
                  <input
                    type="text"
                    placeholder="輸入統一客群名稱（例：大灣區商務客）"
                    value={editingSegment.name}
                    onChange={(e) => setEditingSegment({ ...editingSegment, name: e.target.value })}
                    className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                  <button
                    onClick={() => saveSegment(editingSegment)}
                    className="px-4 py-2 bg-sky-600 text-white text-sm font-bold rounded-lg"
                  >
                    儲存
                  </button>
                  <button
                    onClick={() => setEditingSegment(null)}
                    className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  >
                    取消
                  </button>
                </div>
              )}

              <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-200">
                {segments.map((seg) => (
                  <div key={seg.id} className="p-4 flex items-center justify-between">
                    <span className="font-bold text-slate-800">{seg.name}</span>
                    <div className="space-x-2">
                      <button
                        onClick={() => setEditingSegment(seg)}
                        className="p-1.5 text-sky-600 hover:bg-sky-50 rounded"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteSegment(seg.id)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB D: CUSTOM PRICE RANGES SETTING */}
          {adminTab === 'ranges' && isAdmin && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">價錢 Range 區間設定</h2>
                  <p className="text-xs text-slate-500">
                    系統會按「最低平均月費」小於上限金額自動歸類到對應區間（例如上限填 100，則 $98 會歸入 &lt;$100）
                  </p>
                </div>
                <button
                  onClick={() =>
                    setEditingRange({
                      label: '',
                      max_value: '',
                      sort_order: priceRanges.length + 1
                    })
                  }
                  className="inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold px-4 py-2 rounded-lg"
                >
                  <Plus className="w-4 h-4" />
                  <span>新增價錢 Range</span>
                </button>
              </div>

              {editingRange && (
                <div className="bg-white rounded-xl shadow-md border-2 border-sky-500 p-5 space-y-4 text-sm">
                  <h3 className="font-bold text-slate-900">
                    {editingRange.id ? '編輯價錢 Range' : '新增價錢 Range'}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block font-semibold mb-1">區間顯示名稱 *</label>
                      <input
                        type="text"
                        placeholder="例：<$120 或 $300+"
                        value={editingRange.label}
                        onChange={(e) =>
                          setEditingRange({ ...editingRange, label: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">
                        上限金額 ($) *（小於此數值歸入此區間）
                      </label>
                      <input
                        type="number"
                        placeholder="例：120（最高一級可填 999999）"
                        value={editingRange.max_value}
                        onChange={(e) =>
                          setEditingRange({ ...editingRange, max_value: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">排序順序 (由小至大)</label>
                      <input
                        type="number"
                        value={editingRange.sort_order}
                        onChange={(e) =>
                          setEditingRange({ ...editingRange, sort_order: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setEditingRange(null)}
                      className="px-4 py-2 border border-slate-300 rounded-lg"
                    >
                      取消
                    </button>
                    <button
                      onClick={() => saveRange(editingRange)}
                      className="px-4 py-2 bg-sky-600 text-white font-bold rounded-lg"
                    >
                      儲存區間
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                    <tr>
                      <th className="p-3">排序</th>
                      <th className="p-3">區間顯示標籤 (Range)</th>
                      <th className="p-3">歸類條件</th>
                      <th className="p-3 text-right">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {priceRanges.map((pr) => (
                      <tr key={pr.id} className="hover:bg-slate-50">
                        <td className="p-3 font-mono text-slate-500">{pr.sort_order}</td>
                        <td className="p-3 font-bold text-slate-900">{pr.label}</td>
                        <td className="p-3 text-slate-600">
                          {Number(pr.max_value) >= 999999
                            ? '其餘所有較高月費'
                            : `最低月費 < $${pr.max_value}`}
                        </td>
                        <td className="p-3 text-right space-x-2">
                          <button
                            onClick={() => setEditingRange(pr)}
                            className="p-1.5 text-sky-600 hover:bg-sky-50 rounded"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => deleteRange(pr.id)}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB E: USERS & PERMISSIONS */}
          {adminTab === 'users' && isAdmin && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">登入帳號與權限管理</h2>
                <button
                  onClick={() =>
                    setEditingUser({ username: '', password: '', role: 'viewer', name: '' })
                  }
                  className="inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold px-4 py-2 rounded-lg"
                >
                  <Plus className="w-4 h-4" />
                  <span>新增使用者帳號</span>
                </button>
              </div>

              {editingUser && (
                <div className="bg-white rounded-xl shadow-md border-2 border-sky-500 p-5 space-y-4 text-sm">
                  <h3 className="font-bold text-slate-900">
                    {editingUser.id ? '編輯帳號' : '新增帳號'}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <label className="block font-semibold mb-1">顯示名稱 *</label>
                      <input
                        type="text"
                        value={editingUser.name}
                        onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2"
                        placeholder="例：陳經理"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Login ID *</label>
                      <input
                        type="text"
                        value={editingUser.username}
                        onChange={(e) =>
                          setEditingUser({ ...editingUser, username: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Password *</label>
                      <input
                        type="text"
                        value={editingUser.password}
                        onChange={(e) =>
                          setEditingUser({ ...editingUser, password: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">權限級別 *</label>
                      <select
                        value={editingUser.role}
                        onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
                      >
                        <option value="admin">Admin (全權限管理員)</option>
                        <option value="editor">Editor (可新增/修改 Offer)</option>
                        <option value="viewer">Viewer (只限檢視前端比較表)</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setEditingUser(null)}
                      className="px-4 py-2 border border-slate-300 rounded-lg"
                    >
                      取消
                    </button>
                    <button
                      onClick={() => saveUser(editingUser)}
                      className="px-4 py-2 bg-sky-600 text-white font-bold rounded-lg"
                    >
                      儲存帳號
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                    <tr>
                      <th className="p-3">顯示名稱</th>
                      <th className="p-3">Login ID</th>
                      <th className="p-3">密碼</th>
                      <th className="p-3">權限角色</th>
                      <th className="p-3 text-right">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="p-3 font-bold text-slate-900">{u.name}</td>
                        <td className="p-3 font-mono text-slate-700">{u.username}</td>
                        <td className="p-3 font-mono text-slate-500">{u.password}</td>
                        <td className="p-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              u.role === 'admin'
                                ? 'bg-purple-100 text-purple-800'
                                : u.role === 'editor'
                                ? 'bg-sky-100 text-sky-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {u.role.toUpperCase()}
                          </span>
                        </td>
                        <td className="p-3 text-right space-x-2">
                          <button
                            onClick={() => setEditingUser(u)}
                            className="p-1.5 text-sky-600 hover:bg-sky-50 rounded"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          {u.username !== 'admin' && (
                            <button
                              onClick={() => deleteUser(u.id)}
                              className="p-1.5 text-rose-600 hover:bg-rose-50 rounded"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      )}
    </div>
  );
}