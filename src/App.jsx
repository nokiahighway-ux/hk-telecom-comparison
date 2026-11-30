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
  Table as TableIcon,
  Clock,
  Ban,
  Download,
  Store,
  ArrowUp,
  ArrowDown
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
const SALES_CHANNELS = ['門市', '直銷', '網上商店'];

// Helper: Format Timestamp cleanly (YYYY-MM-DD HH:mm)
const formatDateTime = (isoString) => {
  if (!isoString) return '-';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '-';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
};

// Helper: Escape HTML for clean Excel XML/HTML Spreadsheet Export
const escapeHtml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

// Helper: Trigger Download of .xls file compatible with MS Excel / WPS / Numbers
const downloadExcelHtml = (filename, tableHtml) => {
  const fullHtml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns:w="urn:schemas-microsoft-com:office:word"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="UTF-8" />
      <style>
        table { border-collapse: collapse; font-family: Arial, "Microsoft JhengHei", sans-serif; font-size: 11pt; }
        th, td { border: 1px solid #94a3b8; padding: 6px 8px; vertical-align: top; }
        th { background-color: #e2e8f0; font-weight: bold; text-align: center; }
      </style>
    </head>
    <body>${tableHtml}</body>
    </html>
  `;
  const blob = new Blob(['\ufeff', fullHtml], {
    type: 'application/vnd.ms-excel;charset=utf-8'
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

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

  // Front-end Filter State (Req 2: Default channel filtering to 網上商店)
  const [selectedSegmentId, setSelectedSegmentId] = useState('');
  const [selectedOperatorIds, setSelectedOperatorIds] = useState([]);
  const [selectedChannelFilter, setSelectedChannelFilter] = useState('網上商店');

  // Backend Offers Status Filter ('ALL' | 'Active' | 'Expired')
  const [adminStatusFilter, setAdminStatusFilter] = useState('ALL');

  // Pop-up Detail Modal State
  const [detailOffer, setDetailOffer] = useState(null);

  // Quick-Edit Modal State (for editing directly from Result page)
  const [editingOffer, setEditingOffer] = useState(null);
  const [isQuickModalEdit, setIsQuickModalEdit] = useState(false);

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
  // LOAD DATA FROM SUPABASE (RESPECTING SORT ORDER)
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

      // Sort Operators by sort_order ascending
      const sortedOperators = [...(opRes.data || [])]
        .map((op, idx) => ({
          ...op,
          sort_order: op.sort_order !== null && op.sort_order !== undefined ? Number(op.sort_order) : idx + 1
        }))
        .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));

      // Sort Segments by sort_order ascending
      const sortedSegments = [...(segRes.data || [])]
        .map((seg, idx) => ({
          ...seg,
          sort_order: seg.sort_order !== null && seg.sort_order !== undefined ? Number(seg.sort_order) : idx + 1
        }))
        .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));

      setUsers(uRes.data || []);
      setOperators(sortedOperators);
      setSegments(sortedSegments);
      setOffers(
        (offRes.data || []).map((o) => ({
          ...o,
          status: o.status || 'Active',
          sales_channel: SALES_CHANNELS.includes(o.sales_channel) ? o.sales_channel : '網上商店'
        }))
      );

      if (!rangeRes.error && rangeRes.data && rangeRes.data.length > 0) {
        setPriceRanges(
          [...rangeRes.data]
            .map((r) => ({ ...r, label: String(r.label || '').replace(/\\/g, '') }))
            .sort((a, b) => Number(a.sort_order) - Number(b.sort_order))
        );
      }

      if (sortedSegments.length > 0 && !selectedSegmentId) {
        setSelectedSegmentId(sortedSegments[0].id);
      }
      if (sortedOperators.length > 0 && selectedOperatorIds.length === 0) {
        setSelectedOperatorIds(sortedOperators.map((o) => o.id));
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
  // FRONT-END MATRIX COMPUTATION (ACTIVE OFFERS ONLY)
  // ==========================================
  const activeOperators = useMemo(() => {
    // Operators array is already sorted by sort_order
    return operators.filter((op) => selectedOperatorIds.includes(op.id));
  }, [operators, selectedOperatorIds]);

  const filteredOffers = useMemo(() => {
    return offers
      .filter((off) => {
        if ((off.status || 'Active') !== 'Active') return false;
        if (selectedSegmentId && off.segment_id !== selectedSegmentId) return false;
        if (!selectedOperatorIds.includes(off.operator_id)) return false;
        if (
          selectedChannelFilter !== 'ALL' &&
          (off.sales_channel || '網上商店') !== selectedChannelFilter
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => Number(a.min_fee) - Number(b.min_fee));
  }, [offers, selectedSegmentId, selectedOperatorIds, selectedChannelFilter]);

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
  // EXCEL EXPORT HANDLERS
  // ==========================================

  // Export Result Page Matrix to Excel (Extra Premium styled same as promo_red)
  const exportResultMatrixToExcel = () => {
    const segObj = segments.find((s) => s.id === selectedSegmentId);
    const segName = segObj ? segObj.name : 'All_Segments';
    const dateStamp = new Date().toISOString().slice(0, 10);

    let html = `
      <table>
        <tr>
          <th colspan="${1 + activeOperators.length * 2}" style="background-color:#0f172a;color:#ffffff;font-size:13pt;text-align:left;">
            HK Mobile Plan Matrix — Target Segment: ${escapeHtml(segName)} (Channel: ${escapeHtml(
      selectedChannelFilter === 'ALL' ? '全部渠道' : selectedChannelFilter
    )}) | 匯出日期: ${dateStamp}
          </th>
        </tr>
        <tr>
          <th rowspan="2">Range (由平至貴)</th>
          ${activeOperators
            .map(
              (op) =>
                `<th colspan="2" style="background-color:${escapeHtml(
                  op.color || '#e2e8f0'
                )};">${escapeHtml(op.name)}</th>`
            )
            .join('')}
        </tr>
        <tr>
          ${activeOperators
            .map(
              (op) => `
              <th style="background-color:${escapeHtml(op.color || '#f1f5f9')};">Monthly Fee</th>
              <th style="background-color:${escapeHtml(op.color || '#f1f5f9')};">Entitlement</th>
            `
            )
            .join('')}
        </tr>
    `;

    matrixRows.forEach((row) => {
      const maxStack = Math.max(
        1,
        ...activeOperators.map((op) => (row.byOperator[op.id] || []).length)
      );

      for (let stackIdx = 0; stackIdx < maxStack; stackIdx++) {
        html += '<tr>';
        if (stackIdx === 0) {
          html += `<td rowspan="${maxStack}" style="font-weight:bold;text-align:center;vertical-align:middle;background-color:#f8fafc;">${escapeHtml(
            row.label
          )}</td>`;
        }

        activeOperators.forEach((op) => {
          const offer = (row.byOperator[op.id] || [])[stackIdx];
          if (!offer) {
            html += '<td></td><td></td>';
            return;
          }

          const feeText =
            Number(offer.min_fee) === Number(offer.max_fee)
              ? `$${offer.min_fee}`
              : `$${offer.min_fee}-$${offer.max_fee}`;

          const bgStyle = offer.is_highlighted ? 'background-color:#fde047;' : '';

          const feeCellLines = [
            `<strong>${escapeHtml(feeText)}</strong>`,
            offer.fee_note_red
              ? `<span style="color:#dc2626;font-weight:bold;">${escapeHtml(
                  offer.fee_note_red
                )}</span>`
              : ''
          ].filter(Boolean);

          const entLines = [
            offer.is_pool ? '<strong>[POOL DATA]</strong>' : '',
            `<strong>${escapeHtml(offer.local_data)} (${escapeHtml(offer.network_type)})${
              offer.fup_speed ? ` ${escapeHtml(offer.fup_speed)}` : ''
            }</strong>`,
            offer.cba_data ? escapeHtml(offer.cba_data) : '',
            offer.apac_data ? escapeHtml(offer.apac_data) : '',
            offer.vas && offer.vas.length > 0 ? escapeHtml(offer.vas.join(' / ')) : '',
            ...(offer.premium_options || []).map((p, i) =>
              `<span style="color:#dc2626;font-weight:bold;">${
                offer.premium_options.length > 1 ? `${i + 1}. ${escapeHtml(p)}` : escapeHtml(p)
              }</span>`
            ),
            offer.promo_red
              ? `<span style="color:#dc2626;font-weight:bold;">${escapeHtml(
                  offer.promo_red
                )}</span>`
              : ''
          ].filter(Boolean);

          html += `<td style="${bgStyle}">${feeCellLines.join('<br/>')}</td>`;
          html += `<td style="${bgStyle}">${entLines.join('<br/>')}</td>`;
        });

        html += '</tr>';
      }
    });

    html += '</table>';
    downloadExcelHtml(`HK_Mobile_Matrix_${segName}_${dateStamp}.xls`, html);
  };

  // Export Backend Offers List to Excel
  const exportBackendOffersToExcel = () => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    const listToExport = offers
      .filter((o) =>
        adminStatusFilter === 'ALL' ? true : (o.status || 'Active') === adminStatusFilter
      )
      .sort((a, b) => Number(a.min_fee) - Number(b.min_fee));

    let html = `
      <table>
        <tr>
          <th>Offer ID</th>
          <th>Status</th>
          <th>電訊商 (Operator)</th>
          <th>Target Segment</th>
          <th>原始客群備註</th>
          <th>銷售渠道 (Sales Channel)</th>
          <th>最低平均月費 ($)</th>
          <th>最高平均月費 ($)</th>
          <th>月費紅字備註</th>
          <th>月費計算明細</th>
          <th>合約期</th>
          <th>網絡制式</th>
          <th>本地數據</th>
          <th>FUP 速度</th>
          <th>中澳漫遊</th>
          <th>亞太/國際漫遊</th>
          <th>Pool Data</th>
          <th>Included VAS</th>
          <th>Extra Premium</th>
          <th>促銷紅字重點</th>
          <th>黃底重點</th>
          <th>Create Date</th>
          <th>Modify Date</th>
          <th>Expired Date</th>
        </tr>
    `;

    listToExport.forEach((off) => {
      const op = operators.find((o) => o.id === off.operator_id);
      const seg = segments.find((s) => s.id === off.segment_id);
      const isExpired = (off.status || 'Active') === 'Expired';
      const statusStyle = isExpired
        ? 'background-color:#fee2e2;color:#b91c1c;font-weight:bold;'
        : 'background-color:#dcfce7;color:#15803d;font-weight:bold;';

      html += `
        <tr>
          <td>${escapeHtml(off.id)}</td>
          <td style="${statusStyle}">${escapeHtml(off.status || 'Active')}</td>
          <td>${escapeHtml(op?.name || off.operator_id)}</td>
          <td>${escapeHtml(seg?.name || off.segment_id)}</td>
          <td>${escapeHtml(off.operator_segment_name || '')}</td>
          <td>${escapeHtml(off.sales_channel || '網上商店')}</td>
          <td>${escapeHtml(off.min_fee)}</td>
          <td>${escapeHtml(off.max_fee)}</td>
          <td>${escapeHtml(off.fee_note_red || '')}</td>
          <td>${escapeHtml(off.fee_details || '')}</td>
          <td>${escapeHtml(formatContracts(off))}</td>
          <td>${escapeHtml(off.network_type || '')}</td>
          <td>${escapeHtml(off.local_data || '')}</td>
          <td>${escapeHtml(off.fup_speed || '')}</td>
          <td>${escapeHtml(off.cba_data || '')}</td>
          <td>${escapeHtml(off.apac_data || '')}</td>
          <td>${off.is_pool ? 'Yes' : 'No'}</td>
          <td>${escapeHtml((off.vas || []).join(' / '))}</td>
          <td>${escapeHtml((off.premium_options || []).join(' ; '))}</td>
          <td>${escapeHtml(off.promo_red || '')}</td>
          <td>${off.is_highlighted ? 'Yes' : 'No'}</td>
          <td>${escapeHtml(formatDateTime(off.created_at))}</td>
          <td>${escapeHtml(formatDateTime(off.updated_at))}</td>
          <td>${escapeHtml(formatDateTime(off.expired_at))}</td>
        </tr>
      `;
    });

    html += '</table>';
    downloadExcelHtml(`HK_Mobile_Offers_Master_${dateStamp}.xls`, html);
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

  // --- 2A. OPERATORS (WITH MANUAL SORT ORDER - REQ 1) ---
  const [editingOperator, setEditingOperator] = useState(null);
  const saveOperator = async (opData) => {
    if (!opData.name.trim()) {
      alert('請輸入電訊商名稱');
      return;
    }
    setIsLoading(true);
    try {
      const isNew = !opData.id;
      const newId = opData.id || `op_${Date.now()}`;
      const payload = {
        id: newId,
        name: opData.name.trim(),
        color: opData.color || '#93c5fd',
        notes: opData.notes || '',
        sort_order: Number(opData.sort_order) || operators.length + 1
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

  const moveOperatorOrder = async (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= operators.length) return;
    setIsLoading(true);
    try {
      const reordered = [...operators];
      const [moved] = reordered.splice(index, 1);
      reordered.splice(targetIndex, 0, moved);

      const updates = reordered.map((item, idx) => ({
        id: item.id,
        name: item.name,
        color: item.color,
        notes: item.notes || '',
        sort_order: idx + 1
      }));
      const { error } = await supabase.from('operators').upsert(updates);
      if (error) throw error;
      await fetchAllData();
    } catch (err) {
      alert('調整排序失敗：' + err.message);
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

  // --- 2B. SEGMENTS (WITH MANUAL SORT ORDER - REQ 1) ---
  const [editingSegment, setEditingSegment] = useState(null);
  const saveSegment = async (segData) => {
    if (!segData.name.trim()) {
      alert('請輸入統一客群名稱');
      return;
    }
    setIsLoading(true);
    try {
      const payload = {
        id: segData.id || `seg_${Date.now()}`,
        name: segData.name.trim(),
        sort_order: Number(segData.sort_order) || segments.length + 1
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

  const moveSegmentOrder = async (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= segments.length) return;
    setIsLoading(true);
    try {
      const reordered = [...segments];
      const [moved] = reordered.splice(index, 1);
      reordered.splice(targetIndex, 0, moved);

      const updates = reordered.map((item, idx) => ({
        id: item.id,
        name: item.name,
        sort_order: idx + 1
      }));
      const { error } = await supabase.from('segments').upsert(updates);
      if (error) throw error;
      await fetchAllData();
    } catch (err) {
      alert('調整排序失敗：' + err.message);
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

  const moveRangeOrder = async (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= priceRanges.length) return;
    setIsLoading(true);
    try {
      const reordered = [...priceRanges];
      const [moved] = reordered.splice(index, 1);
      reordered.splice(targetIndex, 0, moved);

      const updates = reordered.map((item, idx) => ({
        id: item.id,
        label: item.label,
        max_value: Number(item.max_value),
        sort_order: idx + 1
      }));
      const { error } = await supabase.from('price_ranges').upsert(updates);
      if (error) throw error;
      await fetchAllData();
    } catch (err) {
      alert('調整排序失敗：' + err.message);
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
  const openNewOfferForm = () => {
    setIsQuickModalEdit(false);
    setEditingOffer({
      operator_id: '',
      segment_id: segments[0]?.id || '',
      operator_segment_name: '',
      sales_channel: '網上商店',
      status: 'Active',
      created_at: null,
      updated_at: null,
      expired_at: null,
      min_fee: '',
      max_fee: '',
      fee_note_red: '',
      fee_details: '',
      contract_options: ['24'],
      other_contract_text: '',
      is_pool: false,
      network_type: '5G',
      local_data: '50GB',
      fup_speed: 'FUP 1Mbps',
      cba_data: '3GB 中澳',
      apac_data: '',
      vas: [],
      premium_options: [],
      promo_red: '',
      is_highlighted: false
    });
  };

  const openEditOfferForm = (off, asQuickModal = false) => {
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

    setIsQuickModalEdit(asQuickModal);
    setEditingOffer({
      ...off,
      status: off.status || 'Active',
      sales_channel: SALES_CHANNELS.includes(off.sales_channel) ? off.sales_channel : '網上商店',
      promo_red: off.promo_red || '',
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
    if (!SALES_CHANNELS.includes(offData.sales_channel)) {
      alert('請選擇銷售渠道（門市 / 直銷 / 網上商店）！');
      return;
    }
    if (offData.min_fee === '' || offData.min_fee === null) {
      alert('請填寫最低平均月費(包括行政費)！');
      return;
    }

    setIsLoading(true);
    try {
      const nowIso = new Date().toISOString();
      const isCreating = !offData.id;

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

      const finalStatus = offData.status || 'Active';
      const createdAt = isCreating ? nowIso : offData.created_at || nowIso;
      const updatedAt = nowIso;
      let expiredAt = offData.expired_at || null;
      if (finalStatus === 'Expired' && !expiredAt) {
        expiredAt = nowIso;
      } else if (finalStatus === 'Active') {
        expiredAt = null;
      }

      const trimmedPromoRed = (offData.promo_red || '').trim();

      const payload = {
        id: offData.id || `off_${Date.now()}`,
        operator_id: offData.operator_id,
        segment_id: offData.segment_id,
        operator_segment_name: offData.operator_segment_name || '',
        sales_channel: offData.sales_channel,
        status: finalStatus,
        created_at: createdAt,
        updated_at: updatedAt,
        expired_at: expiredAt,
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
        promo_red: trimmedPromoRed ? trimmedPromoRed : null,
        is_highlighted: Boolean(offData.is_highlighted)
      };

      const { error } = await supabase.from('offers').upsert(payload);
      if (error) throw error;
      await fetchAllData();
      setEditingOffer(null);
      setIsQuickModalEdit(false);
    } catch (err) {
      alert('儲存服務計劃失敗：' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const markOfferAsExpired = async (off) => {
    if (!window.confirm('確定將此服務計劃設為 Expired（過期）？系統將即時記錄過期時間，並從前端一覽表隱藏。')) {
      return;
    }
    setIsLoading(true);
    try {
      const nowIso = new Date().toISOString();
      const { error } = await supabase
        .from('offers')
        .update({
          status: 'Expired',
          expired_at: nowIso,
          updated_at: nowIso
        })
        .eq('id', off.id);
      if (error) throw error;
      await fetchAllData();
    } catch (err) {
      alert('更新狀態失敗：' + err.message);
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
  // REUSABLE OFFER FORM RENDERER
  // ==========================================
  const renderOfferEditorForm = () => {
    if (!editingOffer) return null;

    return (
      <div className="bg-white rounded-xl shadow-xl border-2 border-sky-500 p-4 sm:p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div>
            <h3 className="font-bold text-base text-slate-900">
              {editingOffer.id ? '編輯服務計劃' : '新增服務計劃'}
            </h3>
            {editingOffer.id && (
              <div className="flex flex-wrap gap-3 text-[11px] text-slate-500 mt-1">
                <span>建立時間: {formatDateTime(editingOffer.created_at)}</span>
                <span>最後修改: {formatDateTime(editingOffer.updated_at)}</span>
                {editingOffer.expired_at && (
                  <span className="text-rose-600 font-semibold">
                    過期時間: {formatDateTime(editingOffer.expired_at)}
                  </span>
                )}
              </div>
            )}
          </div>
          <button
            onClick={() => {
              setEditingOffer(null);
              setIsQuickModalEdit(false);
            }}
            className="text-slate-400 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              計劃狀態 (Status) *
            </label>
            <select
              value={editingOffer.status || 'Active'}
              onChange={(e) => {
                const nextStatus = e.target.value;
                setEditingOffer({
                  ...editingOffer,
                  status: nextStatus,
                  expired_at:
                    nextStatus === 'Expired'
                      ? editingOffer.expired_at || new Date().toISOString()
                      : null
                });
              }}
              className={`w-full border rounded-lg px-3 py-2 font-bold ${
                (editingOffer.status || 'Active') === 'Active'
                  ? 'border-emerald-400 bg-emerald-50 text-emerald-800'
                  : 'border-rose-400 bg-rose-50 text-rose-800'
              }`}
            >
              <option value="Active">Active (有效 - 顯示於一覽表)</option>
              <option value="Expired">Expired (已過期 - 隱藏)</option>
            </select>
          </div>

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
              銷售渠道 (Sales Channel - 限單選) *
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {SALES_CHANNELS.map((ch) => {
                const selected = (editingOffer.sales_channel || '網上商店') === ch;
                return (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setEditingOffer({ ...editingOffer, sales_channel: ch })}
                    className={`py-2 px-1.5 rounded-lg text-xs font-bold border transition text-center ${
                      selected
                        ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {ch}
                  </button>
                );
              })}
            </div>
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

          <div className="md:col-span-2">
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

          <div className="md:col-span-2">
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

          <div className="md:col-span-2">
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

          <div className="md:col-span-4">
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
            <label className="block font-semibold text-slate-700 mb-1">本地數據用量</label>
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

          <div className="md:col-span-2">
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

          <div className="md:col-span-2 flex flex-wrap items-center gap-4 pt-4">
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
              Extra Premium 禮品/多選優惠 (每行一項，紅字顯示)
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

          <div className="md:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">
              促銷紅字重點 (顯示於 Entitlement 底部，留空為 Null)
            </label>
            <textarea
              rows={3}
              placeholder="Null (無特別紅字重點可留空)"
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
            onClick={() => {
              setEditingOffer(null);
              setIsQuickModalEdit(false);
            }}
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
    );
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
                onClick={() => {
                  setActiveView('matrix');
                  setEditingOffer(null);
                  setIsQuickModalEdit(false);
                }}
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
                  onClick={() => {
                    setActiveView('admin');
                    setEditingOffer(null);
                    setIsQuickModalEdit(false);
                  }}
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
          VIEW 2: TRUE FULL-SCREEN 1080P & MOBILE PORTRAIT VIEWER (ACTIVE ONLY)
      ========================================== */}
      {activeView === 'matrix' && (
        <main className="flex-1 w-full px-1.5 sm:px-2.5 py-2 space-y-2">
          {/* SLIM SINGLE-LINE COMPACT FILTER BAR */}
          <div className="w-full bg-white rounded-lg shadow-xs border border-slate-200 px-3 py-2 flex flex-col xl:flex-row xl:items-center justify-between gap-2">
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3.5">
              {/* Target Segment Selector (Sorted by sort_order) */}
              <div className="flex items-center gap-1.5 w-full sm:w-auto">
                <label className="text-xs font-bold uppercase text-slate-500 whitespace-nowrap">
                  Segment:
                </label>
                <select
                  value={selectedSegmentId}
                  onChange={(e) => setSelectedSegmentId(e.target.value)}
                  className="flex-1 sm:flex-initial bg-slate-50 border border-slate-300 text-slate-900 text-xs sm:text-sm font-bold rounded-md px-2.5 py-1 focus:ring-2 focus:ring-sky-500 outline-none sm:min-w-[180px]"
                >
                  {segments.map((seg) => (
                    <option key={seg.id} value={seg.id}>
                      {seg.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Sales Channel Filter (Default = 網上商店 per Req 2) */}
              <div className="flex items-center gap-1.5">
                <label className="text-xs font-bold uppercase text-slate-500 whitespace-nowrap">
                  渠道:
                </label>
                <select
                  value={selectedChannelFilter}
                  onChange={(e) => setSelectedChannelFilter(e.target.value)}
                  className="bg-slate-50 border border-slate-300 text-slate-900 text-xs font-bold rounded-md px-2 py-1 focus:ring-2 focus:ring-sky-500 outline-none"
                >
                  <option value="ALL">全部渠道</option>
                  {SALES_CHANNELS.map((ch) => (
                    <option key={ch} value={ch}>
                      {ch}
                    </option>
                  ))}
                </select>
              </div>

              {/* Multi-Select Operators (Sorted by sort_order) */}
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

            {/* Right Controls: Export Excel, Layout Switcher & Hint */}
            <div className="flex flex-wrap items-center justify-between xl:justify-end gap-2.5 pt-1.5 xl:pt-0 border-t xl:border-t-0 border-slate-100">
              <div className="text-[11px] text-slate-500 hidden 2xl:flex items-center gap-1">
                <Info className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                <span>僅顯示 Active 計劃 • 點擊查看明細</span>
              </div>

              {/* Export Result Page to Excel */}
              <button
                onClick={exportResultMatrixToExcel}
                disabled={matrixRows.length === 0 || activeOperators.length === 0}
                className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-bold px-3 py-1 rounded-md shadow-2xs transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>匯出 Excel</span>
              </button>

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
              此條件下暫無 Active（有效）的服務計劃。
            </div>
          ) : effectiveDisplayMode === 'table' ? (
            /* ==========================================
               100% FULL-SCREEN HIGH-DENSITY MATRIX TABLE
               (REQ 5: MONTHLY FEE WIDTH 2X WIDER -> 36% : 64%)
            ========================================== */
            <div className="w-full bg-white rounded-lg shadow-xs border border-slate-300 overflow-hidden">
              <div className="w-full overflow-x-auto">
                <table className="w-full table-fixed border-collapse text-left min-w-[960px]">
                  <colgroup>
                    <col style={{ width: '4.5%' }} />
                    {activeOperators.map((op) => {
                      const opTotalPct = 95.5 / activeOperators.length;
                      const feePct = (opTotalPct * 0.36).toFixed(2);
                      const entPct = (opTotalPct * 0.64).toFixed(2);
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
                        const feePct = (opTotalPct * 0.36).toFixed(2);
                        const entPct = (opTotalPct * 0.64).toFixed(2);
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
                                  <td className="border-r border-slate-200 px-2 py-1.5 bg-white"></td>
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
                                {/* Monthly Fee Cell (Req 4: Detail icon & Edit icon placed UNDER Monthly Fee) */}
                                <td
                                  onClick={() => setDetailOffer(offer)}
                                  className={`border-r border-slate-200 px-2 py-1.5 align-top cursor-pointer group break-words ${cellBg}`}
                                >
                                  <div
                                    className={`font-extrabold text-xs xl:text-sm leading-tight ${
                                      offer.is_highlighted ? 'text-red-600' : 'text-slate-900'
                                    }`}
                                  >
                                    {feeText}
                                  </div>

                                  {offer.fee_note_red && (
                                    <div className="text-[10px] font-semibold text-red-600 leading-tight mt-0.5">
                                      {offer.fee_note_red}
                                    </div>
                                  )}

                                  {/* Icons row underneath Monthly Fee */}
                                  <div className="flex items-center gap-1.5 mt-1.5 pt-1 border-t border-slate-200/70">
                                    <button
                                      type="button"
                                      title="查看明細"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setDetailOffer(offer);
                                      }}
                                      className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition"
                                    >
                                      <Eye className="w-3 h-3" />
                                    </button>

                                    {canAccessAdmin && (
                                      <button
                                        type="button"
                                        title="快速編輯此計劃"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          openEditOfferForm(offer, true);
                                        }}
                                        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-sky-50 hover:bg-sky-100 text-sky-600 hover:text-sky-800 transition"
                                      >
                                        <Edit2 className="w-3 h-3" />
                                      </button>
                                    )}
                                  </div>
                                </td>

                                {/* Wide Entitlement Cell (Req 3: Extra Premium same font format as 促銷紅字重點) */}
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

                                  {/* Req 3: Extra Premium font format identical to 促銷紅字重點 */}
                                  {offer.premium_options && offer.premium_options.length > 0 && (
                                    <div className="text-[10px] xl:text-[11px] font-bold text-red-600 mt-0.5 leading-tight">
                                      {offer.premium_options.length === 1 ? (
                                        <div>{offer.premium_options[0]}</div>
                                      ) : (
                                        offer.premium_options.map((opt, idx) => (
                                          <div key={idx}>
                                            {idx + 1}. {opt}
                                          </div>
                                        ))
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
               MOBILE PORTRAIT RESPONSIVE CARD STREAM (ACTIVE ONLY)
            ========================================== */
            <div className="w-full space-y-4">
              {matrixRows.map((row) => (
                <section key={row.id} className="space-y-2.5">
                  <div className="sticky top-11 z-10 bg-slate-800 text-white px-3.5 py-2 rounded-lg shadow-xs flex items-center justify-between">
                    <span className="font-extrabold text-sm tracking-wide">
                      價格區間：{row.label}
                    </span>
                    <span className="text-xs text-slate-300">
                      {row.allOffersInBand.length} 個有效方案 (由平至貴)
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
                            <div className="flex items-center gap-2">
                              <div className="text-right">
                                <span
                                  className={`font-black text-lg ${
                                    offer.is_highlighted ? 'text-red-600' : 'text-slate-900'
                                  }`}
                                >
                                  {feeText}
                                </span>
                                <span className="text-xs text-slate-700 ml-0.5">/月</span>
                              </div>
                              {canAccessAdmin && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openEditOfferForm(offer, true);
                                  }}
                                  className="p-1.5 bg-white/80 hover:bg-white rounded-lg text-sky-700"
                                  title="快速編輯此計劃"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                              )}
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

                            {/* Req 3: Extra Premium same font format as 促銷紅字重點 */}
                            {offer.premium_options && offer.premium_options.length > 0 && (
                              <div className="text-xs font-bold text-red-600 pt-0.5 leading-tight">
                                {offer.premium_options.map((opt, idx) => (
                                  <div key={idx}>
                                    {offer.premium_options.length > 1 ? `${idx + 1}. ${opt}` : opt}
                                  </div>
                                ))}
                              </div>
                            )}

                            {offer.promo_red && (
                              <div className="text-xs font-bold text-red-600 pt-0.5 leading-tight">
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
          QUICK EDIT MODAL (WHEN EDITING DIRECTLY FROM RESULT PAGE)
      ========================================== */}
      {editingOffer && isQuickModalEdit && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          onClick={() => {
            setEditingOffer(null);
            setIsQuickModalEdit(false);
          }}
        >
          <div
            className="max-w-5xl w-full my-auto max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {renderOfferEditorForm()}
          </div>
        </div>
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
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-800/80">
                        <span>
                          {op?.name} • {seg?.name}
                        </span>
                        <span className="bg-white/80 text-slate-900 px-2 py-0.5 rounded">
                          渠道: {detailOffer.sales_channel || '網上商店'}
                        </span>
                      </div>
                      <h3 className="text-lg font-black text-slate-900 mt-1">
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
                      <div className="mt-2 text-xs text-slate-700 flex flex-wrap gap-3">
                        <span>
                          可選合約期：<strong>{formatContracts(detailOffer)}</strong>
                        </span>
                        <span>
                          銷售渠道：<strong>{detailOffer.sales_channel || '網上商店'}</strong>
                        </span>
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
                        <ul className="bg-red-50/70 border border-red-200 rounded-xl p-3.5 space-y-1 text-xs text-red-700 font-bold">
                          {detailOffer.premium_options.map((opt, idx) => (
                            <li key={idx}>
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

                    <div className="text-[11px] text-slate-400 border-t border-slate-100 pt-2 flex flex-wrap gap-3">
                      <span>建立: {formatDateTime(detailOffer.created_at)}</span>
                      <span>修改: {formatDateTime(detailOffer.updated_at)}</span>
                    </div>
                  </div>

                  <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
                    {canAccessAdmin ? (
                      <button
                        onClick={() => {
                          const target = detailOffer;
                          setDetailOffer(null);
                          openEditOfferForm(target, true);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-sky-600 text-white text-xs font-bold rounded-lg hover:bg-sky-700"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>編輯此計劃</span>
                      </button>
                    ) : (
                      <div />
                    )}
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
        <main className="flex-1 max-w-[1600px] w-full mx-auto p-3 sm:p-5 space-y-4">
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
                  <span>電訊商設定</span>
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
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-base sm:text-lg font-bold text-slate-900">
                    服務計劃管理 ({offers.length})
                  </h2>

                  {/* Status Filter Pills */}
                  <div className="inline-flex bg-white p-1 rounded-lg border border-slate-200 text-xs">
                    {['ALL', 'Active', 'Expired'].map((st) => (
                      <button
                        key={st}
                        onClick={() => setAdminStatusFilter(st)}
                        className={`px-2.5 py-1 rounded-md font-bold transition ${
                          adminStatusFilter === st
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {st === 'ALL'
                          ? `全部 (${offers.length})`
                          : st === 'Active'
                          ? `Active (${
                              offers.filter((o) => (o.status || 'Active') === 'Active').length
                            })`
                          : `Expired (${
                              offers.filter((o) => o.status === 'Expired').length
                            })`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={exportBackendOffersToExcel}
                    className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold px-3.5 py-2 rounded-lg shadow-sm"
                  >
                    <Download className="w-4 h-4" />
                    <span>匯出 Excel</span>
                  </button>

                  <button
                    onClick={openNewOfferForm}
                    className="inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-bold px-3.5 sm:px-4 py-2 rounded-lg shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                    <span>新增服務計劃 Offer</span>
                  </button>
                </div>
              </div>

              {editingOffer && !isQuickModalEdit && renderOfferEditorForm()}

              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-600">
                    <tr>
                      <th className="p-3">Status</th>
                      <th className="p-3">電訊商</th>
                      <th className="p-3">Segment</th>
                      <th className="p-3">銷售渠道</th>
                      <th className="p-3">平均月費</th>
                      <th className="p-3">數據內容</th>
                      <th className="p-3">日期記錄 (Create / Modify / Expired)</th>
                      <th className="p-3 text-right">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {offers
                      .filter((o) =>
                        adminStatusFilter === 'ALL'
                          ? true
                          : (o.status || 'Active') === adminStatusFilter
                      )
                      .sort((a, b) => Number(a.min_fee) - Number(b.min_fee))
                      .map((off) => {
                        const op = operators.find((o) => o.id === off.operator_id);
                        const seg = segments.find((s) => s.id === off.segment_id);
                        const isExpired = (off.status || 'Active') === 'Expired';

                        return (
                          <tr
                            key={off.id}
                            className={isExpired ? 'bg-slate-50/80 opacity-80' : 'hover:bg-slate-50'}
                          >
                            <td className="p-3 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                  isExpired
                                    ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                    : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                }`}
                              >
                                {isExpired ? 'Expired' : 'Active'}
                              </span>
                            </td>

                            <td className="p-3 font-bold whitespace-nowrap">
                              <span
                                className="px-2.5 py-1 rounded text-xs"
                                style={{ backgroundColor: op?.color || '#e2e8f0' }}
                              >
                                {op?.name || off.operator_id}
                              </span>
                            </td>

                            <td className="p-3 text-slate-700 whitespace-nowrap">{seg?.name}</td>

                            <td className="p-3 whitespace-nowrap">
                              <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-800 border border-slate-300 px-2 py-0.5 rounded text-xs font-semibold">
                                <Store className="w-3 h-3 text-slate-500" />
                                {off.sales_channel || '網上商店'}
                              </span>
                            </td>

                            <td className="p-3 font-bold text-slate-900 whitespace-nowrap">
                              ${off.min_fee}
                              {Number(off.max_fee) > Number(off.min_fee)
                                ? ` - $${off.max_fee}`
                                : ''}
                            </td>

                            <td className="p-3 text-xs text-slate-600">
                              <div className="font-semibold text-slate-800">
                                {off.local_data} ({off.network_type}){' '}
                                {off.cba_data ? `| ${off.cba_data}` : ''}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                合約: {formatContracts(off)}
                              </div>
                            </td>

                            <td className="p-3 text-[11px] text-slate-600 whitespace-nowrap space-y-0.5">
                              <div className="flex items-center gap-1">
                                <Clock className="w-3 h-3 text-slate-400" />
                                <span>建立: {formatDateTime(off.created_at)}</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Clock className="w-3 h-3 text-sky-500" />
                                <span>修改: {formatDateTime(off.updated_at)}</span>
                              </div>
                              {off.expired_at && (
                                <div className="flex items-center gap-1 text-rose-600 font-semibold">
                                  <Ban className="w-3 h-3" />
                                  <span>過期: {formatDateTime(off.expired_at)}</span>
                                </div>
                              )}
                            </td>

                            <td className="p-3 text-right whitespace-nowrap space-x-1.5">
                              {!isExpired && (
                                <button
                                  onClick={() => markOfferAsExpired(off)}
                                  title="設為 Expired 並記錄過期時間"
                                  className="inline-flex items-center gap-1 px-2 py-1 text-xs font-bold text-amber-800 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded transition"
                                >
                                  <Ban className="w-3.5 h-3.5" />
                                  <span>設為 Expired</span>
                                </button>
                              )}

                              <button
                                onClick={() => openEditOfferForm(off, false)}
                                title="編輯計劃 / 修改狀態"
                                className="p-1.5 text-sky-600 hover:bg-sky-50 rounded inline-flex items-center"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>

                              <button
                                onClick={() => deleteOffer(off.id)}
                                title="刪除計劃"
                                className="p-1.5 text-rose-600 hover:bg-rose-50 rounded inline-flex items-center"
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

          {/* TAB B: OPERATORS (WITH MANUAL SORTING - REQ 1) */}
          {adminTab === 'operators' && isAdmin && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">流動電訊商設定</h2>
                  <p className="text-xs text-slate-500">
                    可設定排序順序（由小至大），控制前端篩選列及一覽表由左至右的顯示次序
                  </p>
                </div>
                <button
                  onClick={() =>
                    setEditingOperator({
                      name: '',
                      color: '#bae6fd',
                      notes: '',
                      sort_order: operators.length + 1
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
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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
                    <div>
                      <label className="block font-semibold mb-1">排序順序 (由小至大)</label>
                      <input
                        type="number"
                        value={editingOperator.sort_order ?? operators.length + 1}
                        onChange={(e) =>
                          setEditingOperator({ ...editingOperator, sort_order: e.target.value })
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

              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                    <tr>
                      <th className="p-3 w-28">排序</th>
                      <th className="p-3">電訊商名稱</th>
                      <th className="p-3">代表顏色</th>
                      <th className="p-3">備註 / 市場定位</th>
                      <th className="p-3 text-right">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {operators.map((op, index) => (
                      <tr key={op.id} className="hover:bg-slate-50">
                        <td className="p-3 font-mono text-slate-600">
                          <div className="inline-flex items-center gap-1.5">
                            <span className="w-6 text-center font-bold">{op.sort_order}</span>
                            <div className="flex flex-col">
                              <button
                                type="button"
                                disabled={index === 0}
                                onClick={() => moveOperatorOrder(index, -1)}
                                title="上移"
                                className="p-0.5 text-slate-500 hover:text-slate-900 disabled:opacity-25"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={index === operators.length - 1}
                                onClick={() => moveOperatorOrder(index, 1)}
                                title="下移"
                                className="p-0.5 text-slate-500 hover:text-slate-900 disabled:opacity-25"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </td>
                        <td className="p-3 font-bold text-slate-900">{op.name}</td>
                        <td className="p-3">
                          <span
                            className="inline-block px-3 py-1 rounded text-xs font-bold text-slate-900 border border-slate-300"
                            style={{ backgroundColor: op.color }}
                          >
                            {op.color}
                          </span>
                        </td>
                        <td className="p-3 text-slate-600">{op.notes || '暫無備註'}</td>
                        <td className="p-3 text-right space-x-2">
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
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB C: ALIGNED TARGET SEGMENTS (WITH MANUAL SORTING - REQ 1) */}
          {adminTab === 'segments' && isAdmin && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">統一 Target Segment 分類</h2>
                  <p className="text-xs text-slate-500">
                    用於橫向對齊各台不同名稱的客群，可自訂排序順序（由小至大）控制下拉選單顯示次序
                  </p>
                </div>
                <button
                  onClick={() =>
                    setEditingSegment({ name: '', sort_order: segments.length + 1 })
                  }
                  className="inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold px-4 py-2 rounded-lg"
                >
                  <Plus className="w-4 h-4" />
                  <span>新增統一 Segment</span>
                </button>
              </div>

              {editingSegment && (
                <div className="bg-white rounded-xl shadow-md border-2 border-sky-500 p-5 space-y-4 text-sm">
                  <h3 className="font-bold text-slate-900">
                    {editingSegment.id ? '編輯統一 Segment' : '新增統一 Segment'}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-2">
                      <label className="block font-semibold mb-1">統一客群名稱 *</label>
                      <input
                        type="text"
                        placeholder="輸入統一客群名稱（例：大灣區商務客）"
                        value={editingSegment.name}
                        onChange={(e) =>
                          setEditingSegment({ ...editingSegment, name: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">排序順序 (由小至大)</label>
                      <input
                        type="number"
                        value={editingSegment.sort_order ?? segments.length + 1}
                        onChange={(e) =>
                          setEditingSegment({ ...editingSegment, sort_order: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setEditingSegment(null)}
                      className="px-4 py-2 border border-slate-300 rounded-lg text-sm"
                    >
                      取消
                    </button>
                    <button
                      onClick={() => saveSegment(editingSegment)}
                      className="px-4 py-2 bg-sky-600 text-white text-sm font-bold rounded-lg"
                    >
                      儲存
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                    <tr>
                      <th className="p-3 w-28">排序</th>
                      <th className="p-3">統一 Target Segment 名稱</th>
                      <th className="p-3 text-right">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {segments.map((seg, index) => (
                      <tr key={seg.id} className="hover:bg-slate-50">
                        <td className="p-3 font-mono text-slate-600">
                          <div className="inline-flex items-center gap-1.5">
                            <span className="w-6 text-center font-bold">{seg.sort_order}</span>
                            <div className="flex flex-col">
                              <button
                                type="button"
                                disabled={index === 0}
                                onClick={() => moveSegmentOrder(index, -1)}
                                title="上移"
                                className="p-0.5 text-slate-500 hover:text-slate-900 disabled:opacity-25"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={index === segments.length - 1}
                                onClick={() => moveSegmentOrder(index, 1)}
                                title="下移"
                                className="p-0.5 text-slate-500 hover:text-slate-900 disabled:opacity-25"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </td>
                        <td className="p-3 font-bold text-slate-800">{seg.name}</td>
                        <td className="p-3 text-right space-x-2">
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
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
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
                      <th className="p-3 w-28">排序</th>
                      <th className="p-3">區間顯示標籤 (Range)</th>
                      <th className="p-3">歸類條件</th>
                      <th className="p-3 text-right">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {priceRanges.map((pr, index) => (
                      <tr key={pr.id} className="hover:bg-slate-50">
                        <td className="p-3 font-mono text-slate-500">
                          <div className="inline-flex items-center gap-1.5">
                            <span className="w-6 text-center font-bold">{pr.sort_order}</span>
                            <div className="flex flex-col">
                              <button
                                type="button"
                                disabled={index === 0}
                                onClick={() => moveRangeOrder(index, -1)}
                                title="上移"
                                className="p-0.5 text-slate-500 hover:text-slate-900 disabled:opacity-25"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={index === priceRanges.length - 1}
                                onClick={() => moveRangeOrder(index, 1)}
                                title="下移"
                                className="p-0.5 text-slate-500 hover:text-slate-900 disabled:opacity-25"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </td>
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