import React, { useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  Calendar,
  Check,
  CloudSun,
  DoorOpen,
  Globe,
  Heart,
  LayoutGrid,
  LogIn,
  LogOut,
  Plus,
  Shirt,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  TrendingUp,
  Wand2,
} from 'lucide-react';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase.js';
import {
  CATEGORY_LABELS,
  CITIES,
  DEMO_LOGS,
  DEMO_WARDROBE,
  OCCASION_LABELS,
  SEASON_LABELS,
  STYLE_LABELS,
  generateRecommendations,
  getOffsetDate,
} from './data/wardrobeData.js';
import {
  CURRENCIES,
  LOCALES,
  TRANSLATIONS,
  formatPrice,
  formatTemp,
  formatTempNumber,
} from './i18n/translations.js';
import { GarmentIllustration } from './components/GarmentIllustration.jsx';
import { ClosetView } from './components/ClosetView.jsx';
import { LookbookPanel } from './components/LookbookPanel.jsx';
import { PackingPlanner } from './components/PackingPlanner.jsx';
import { AddItemModal } from './components/AddItemModal.jsx';
import { TryOnStudio } from './components/TryOnStudio.jsx';
import { ProfileCard } from './components/ProfileCard.jsx';
import { CalendarView } from './components/CalendarView.jsx';
import { AccountComplianceCard } from './components/AccountComplianceCard.jsx';
import { LegalModal } from './components/LegalModal.jsx';

const DEMO_SAVED_OUTFITS = [
  {
    id: 'demo-outfit-1',
    title: '暖驼静奢通勤 Look',
    occasion: 'commute',
    styleTag: 'minimalist',
    tempC: 16,
    score: 98,
    itemIds: ['demo-trench', 'demo-cashmere', 'demo-trousers', 'demo-loafers', 'demo-tote'],
    notes: '暖驼双排扣风衣配象牙白山羊绒，层次利落且兼顾早晚温差。',
    createdAt: '2027-01-01T08:00:00.000Z',
    isDemo: true,
  },
  {
    id: 'demo-outfit-2',
    title: '醋酸鼠尾草绿轻约会',
    occasion: 'date',
    styleTag: 'vintage',
    tempC: 21,
    score: 95,
    itemIds: ['demo-blazer', 'demo-silk-shirt', 'demo-skirt', 'demo-loafers', 'demo-tote'],
    notes: '深海军蓝西装压住缎面光泽，适合美术馆与晚餐约会。',
    createdAt: '2026-12-30T10:30:00.000Z',
    isDemo: true,
  },
];

const TABS = [
  { id: 'wardrobe', icon: Shirt },
  { id: 'recommend', icon: Sparkles },
  { id: 'tryon', icon: Wand2 },
  { id: 'calendar', icon: Calendar },
  { id: 'insights', icon: TrendingUp },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('wardrobe');
  const [stylingSubTab, setStylingSubTab] = useState('daily'); // 'daily' | 'saved' | 'packing'
  const [locale, setLocale] = useState('zh-CN');
  const [currency, setCurrency] = useState('CNY');
  const [tempUnit, setTempUnit] = useState('C');
  const [legalModal, setLegalModal] = useState(null); // null | 'privacy' | 'terms'
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [authNotice, setAuthNotice] = useState('');
  const [toast, setToast] = useState('');

  const t = TRANSLATIONS[locale] || TRANSLATIONS['zh-CN'];

  const handleLocaleChange = (nextCode) => {
    setLocale(nextCode);
    const meta = LOCALES.find((l) => l.code === nextCode);
    if (meta) {
      setCurrency(meta.defaultCurrency);
      setTempUnit(meta.defaultTempUnit);
    }
  };

  // Cloud-synced collections (empty when signed out; demo showcase shown until user signs in)
  const [cloudItems, setCloudItems] = useState([]);
  const [cloudOutfits, setCloudOutfits] = useState([]);
  const [demoOutfits, setDemoOutfits] = useState(DEMO_SAVED_OUTFITS);
  const [cloudLogs, setCloudLogs] = useState([]);
  const [prefs, setPrefs] = useState({
    city: 'taipei',
    heightCm: 168,
    weightKg: 56,
    clothingSize: 'M',
    skinTone: 'neutral',
    fitPreference: 'regular',
    avoidColors: [],
    avoidElements: '',
    preferredStyles: ['minimalist', 'business'],
    preferredColors: ['暖驼色', '象牙白', '炭灰色'],
    warmthBias: 0,
    likeCount: 0,
    dislikeCount: 0,
    styleScores: { minimalist: 3, business: 2, casual: 1, vintage: 1, street: 0, sporty: 0 },
  });

  // UI state
  const [wardrobeView, setWardrobeView] = useState('closet'); // 'closet' | 'grid'
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchText, setSearchText] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [showArchived, setShowArchived] = useState(false);
  const [occasion, setOccasion] = useState('commute');
  const [styleFilter, setStyleFilter] = useState('all');
  const [weather, setWeather] = useState({
    cityKey: 'taipei',
    cityName: '台北',
    tempC: 21,
    humidity: 60,
    windKmh: 12,
    label: '多云',
    tag: 'cloudy',
  });
  const [tryOnSlots, setTryOnSlots] = useState({
    outerwear: 'demo-trench',
    top: 'demo-cashmere',
    bottom: 'demo-trousers',
    shoes: 'demo-loafers',
    accessory: 'demo-tote',
  });
  const [selectedDate, setSelectedDate] = useState(getOffsetDate(0));
  const [logNote, setLogNote] = useState('');
  const [logMood, setLogMood] = useState('从容自信');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((t) => (t === msg ? '' : t)), 2800);
  };

  // Normalize 127.0.0.1 -> localhost for Firebase Auth popup authorization
  const standaloneUrl = useMemo(() => {
    const u = new URL(window.location.href);
    if (u.hostname === '127.0.0.1') {
      u.hostname = 'localhost';
    }
    return u.toString();
  }, []);

  useEffect(() => {
    if (window.location.hostname === '127.0.0.1') {
      window.location.replace(standaloneUrl);
    }
  }, [standaloneUrl]);

  // Auth listener & scoped Firestore subscriptions
  useEffect(() => {
    let unsubItems = null;
    let unsubOutfits = null;
    let unsubLogs = null;
    let unsubPrefs = null;

    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      unsubItems?.();
      unsubOutfits?.();
      unsubLogs?.();
      unsubPrefs?.();
      setUser(currentUser);
      setAuthReady(true);

      if (!currentUser) {
        setCloudItems([]);
        setCloudOutfits([]);
        setCloudLogs([]);
        return;
      }

      setAuthNotice('');
      const uid = currentUser.uid;

      unsubItems = onSnapshot(
        query(collection(db, 'wardrobeItems'), where('ownerId', '==', uid)),
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          setCloudItems(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'wardrobeItems')
      );

      unsubOutfits = onSnapshot(
        query(collection(db, 'outfits'), where('ownerId', '==', uid)),
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          setCloudOutfits(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'outfits')
      );

      unsubLogs = onSnapshot(
        query(collection(db, 'outfitLogs'), where('ownerId', '==', uid)),
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
          setCloudLogs(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'outfitLogs')
      );

      unsubPrefs = onSnapshot(
        doc(db, 'userPreferences', uid),
        (snap) => {
          if (snap.exists()) {
            setPrefs((prev) => ({ ...prev, ...snap.data() }));
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, `userPreferences/${uid}`)
      );
    });

    return () => {
      unsubAuth();
      unsubItems?.();
      unsubOutfits?.();
      unsubLogs?.();
      unsubPrefs?.();
    };
  }, []);

  // Load weather from server proxy
  useEffect(() => {
    fetch(`/api/weather?city=${encodeURIComponent(prefs.city || 'taipei')}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setWeather(data);
      })
      .catch(() => {});
  }, [prefs.city]);

  const activeItems = user && cloudItems.length > 0 ? cloudItems : DEMO_WARDROBE;
  const activeLogs = user && cloudLogs.length > 0 ? cloudLogs : DEMO_LOGS;
  const activeOutfits = user ? cloudOutfits : demoOutfits;

  // Keep non-empty try-on slots pointing to valid items when switching wardrobes
  useEffect(() => {
    const selectedValues = Object.values(tryOnSlots).filter(Boolean);
    if (selectedValues.length === 0) return;
    const hasValid = selectedValues.some((id) => activeItems.some((i) => i.id === id));
    if (!hasValid && activeItems.length > 0) {
      setTryOnSlots({
        outerwear: activeItems.find((i) => i.category === 'outerwear')?.id || null,
        top: activeItems.find((i) => i.category === 'top')?.id || null,
        bottom: activeItems.find((i) => i.category === 'bottom')?.id || null,
        dress: null,
        shoes: activeItems.find((i) => i.category === 'shoes')?.id || null,
        accessory: activeItems.find((i) => i.category === 'accessory')?.id || null,
      });
    }
  }, [activeItems, tryOnSlots]);

  const ensureSignedIn = async () => {
    if (auth.currentUser) return auth.currentUser;
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      setAuthNotice('');
      showToast(`欢迎回来，${cred.user.displayName || '已登录'}`);
      return cred.user;
    } catch (err) {
      const code = err?.code || '';
      if (
        ['auth/popup-blocked', 'auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/unauthorized-domain'].includes(code) ||
        window.self !== window.top
      ) {
        setAuthNotice('当前环境无法直接弹出登录窗口，请在新标签页打开完整浏览器完成 Google 登录。');
      } else {
        setAuthNotice(`登录暂未完成：${err?.message || '请稍后重试'}`);
      }
      return null;
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    showToast('已退出登录');
  };

  const handleSeedWardrobe = async () => {
    const currentUser = await ensureSignedIn();
    if (!currentUser) return;
    try {
      const now = new Date().toISOString();
      for (const item of DEMO_WARDROBE) {
        const { id, isDemo, ...rest } = item;
        await addDoc(collection(db, 'wardrobeItems'), {
          ...rest,
          ownerId: currentUser.uid,
          imageUrl: '',
          createdAt: now,
          updatedAt: now,
        });
      }
      showToast('已将 12 件精选基础款导入你的云端衣橱');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'wardrobeItems');
    }
  };

  const handleAddItem = async (payload) => {
    const currentUser = await ensureSignedIn();
    if (!currentUser) return;
    try {
      const now = new Date().toISOString();
      await addDoc(collection(db, 'wardrobeItems'), {
        ...payload,
        ownerId: currentUser.uid,
        createdAt: now,
        updatedAt: now,
      });
      showToast(`已收录「${payload.name}」`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'wardrobeItems');
    }
  };

  const handleUpdateItem = async (itemId, payload) => {
    const currentUser = await ensureSignedIn();
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, 'wardrobeItems', itemId), {
        ...payload,
        updatedAt: new Date().toISOString(),
      });
      showToast(`已更新「${payload.name}」`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `wardrobeItems/${itemId}`);
    }
  };

  const handleDeleteItem = async (item) => {
    if (item.isDemo) {
      showToast('示例单品仅供预览，导入云端后可自由增删');
      return;
    }
    const currentUser = await ensureSignedIn();
    if (!currentUser) return;
    try {
      await deleteDoc(doc(db, 'wardrobeItems', item.id));
      showToast(`已移除「${item.name}」`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `wardrobeItems/${item.id}`);
    }
  };

  const handleSaveOutfit = async (outfit) => {
    const newEntry = {
      title: (outfit.title || '今日搭配方案').slice(0, 80),
      occasion: outfit.occasion || occasion,
      weatherTag: weather.tag || 'cloudy',
      tempC: Number(weather.tempC ?? 20),
      styleTag: outfit.styleTag || 'minimalist',
      itemIds: outfit.itemIds || [],
      score: Number(outfit.score ?? 90),
      isFavorite: true,
      liked: 1,
      notes: (outfit.reason || outfit.notes || '').slice(0, 300),
      createdAt: new Date().toISOString(),
    };
    if (!auth.currentUser) {
      setDemoOutfits((prev) => [{ id: `local-outfit-${Date.now()}`, ...newEntry }, ...prev]);
      showToast(`已收藏「${newEntry.title}」至我的搭配收藏（登录后可云端同步）`);
      return;
    }
    try {
      await addDoc(collection(db, 'outfits'), {
        ownerId: auth.currentUser.uid,
        ...newEntry,
      });
      showToast(`已收藏搭配「${newEntry.title}」`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'outfits');
    }
  };

  const handleDeleteOutfit = async (outfit) => {
    if (!auth.currentUser || outfit.isDemo || String(outfit.id || '').startsWith('local-outfit-')) {
      setDemoOutfits((prev) => prev.filter((o) => o.id !== outfit.id));
      showToast(`已移除搭配「${outfit.title}」`);
      return;
    }
    try {
      await deleteDoc(doc(db, 'outfits', outfit.id));
      showToast(`已删除云端搭配「${outfit.title}」`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `outfits/${outfit.id}`);
    }
  };

  const handleRateOutfit = async (outfit, delta) => {
    const currentUser = await ensureSignedIn();
    if (!currentUser) return;
    const styleKey = outfit.styleTag || 'minimalist';
    const nextScores = { ...(prefs.styleScores || {}) };
    nextScores[styleKey] = Math.max(-5, Math.min(20, Number(nextScores[styleKey] || 0) + delta));
    const nextPrefs = {
      ownerId: currentUser.uid,
      city: prefs.city || 'taipei',
      preferredStyles: prefs.preferredStyles || ['minimalist'],
      preferredColors: prefs.preferredColors || ['暖驼色'],
      warmthBias: Number(prefs.warmthBias || 0),
      likeCount: Number(prefs.likeCount || 0) + (delta > 0 ? 1 : 0),
      dislikeCount: Number(prefs.dislikeCount || 0) + (delta < 0 ? 1 : 0),
      styleScores: nextScores,
      updatedAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, 'userPreferences', currentUser.uid), nextPrefs, { merge: true });
      showToast(delta > 0 ? `已学习偏好：提升「${STYLE_LABELS[styleKey]}」权重` : `已记录反馈：减少「${STYLE_LABELS[styleKey]}」推荐`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `userPreferences/${currentUser.uid}`);
    }
  };

  const handleLogOutfit = async ({ date = selectedDate, title, itemIds }) => {
    const currentUser = await ensureSignedIn();
    if (!currentUser) return;
    try {
      await addDoc(collection(db, 'outfitLogs'), {
        ownerId: currentUser.uid,
        date,
        outfitTitle: (title || '今日 OOTD').slice(0, 80),
        itemIds: itemIds || [],
        weatherLabel: `${weather.label} · ${weather.tempC}°C`,
        tempC: Number(weather.tempC ?? 20),
        occasion,
        mood: logMood,
        notes: logNote.slice(0, 300),
        createdAt: new Date().toISOString(),
      });
      // Increment wearCount on owned items
      for (const id of itemIds || []) {
        const target = cloudItems.find((i) => i.id === id);
        if (target) {
          await updateDoc(doc(db, 'wardrobeItems', id), {
            wearCount: Number(target.wearCount || 0) + 1,
            updatedAt: new Date().toISOString(),
          });
        }
      }
      setLogNote('');
      showToast(`已记录 ${date} 的穿搭日记`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'outfitLogs');
    }
  };

  const handleUpdateLog = async (logId, payload) => {
    const currentUser = await ensureSignedIn();
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, 'outfitLogs', logId), payload);
      showToast('已更新穿搭记录');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `outfitLogs/${logId}`);
    }
  };

  const handleDeleteLog = async (log) => {
    if (log.isDemo) {
      showToast('示例记录仅供预览');
      return;
    }
    const currentUser = await ensureSignedIn();
    if (!currentUser) return;
    try {
      await deleteDoc(doc(db, 'outfitLogs', log.id));
      showToast('已删除穿搭记录');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `outfitLogs/${log.id}`);
    }
  };

  const handleSaveProfile = async (profilePayload) => {
    setPrefs((prev) => ({ ...prev, ...profilePayload }));
    const currentUser = await ensureSignedIn();
    if (!currentUser) return;
    try {
      await setDoc(
        doc(db, 'userPreferences', currentUser.uid),
        {
          ownerId: currentUser.uid,
          city: prefs.city || 'taipei',
          ...profilePayload,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      showToast('已保存个人身型与风格档案，推荐权重已同步更新');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `userPreferences/${currentUser.uid}`);
    }
  };

  const trackEvent = (event, detail = '') => {
    fetch('/api/telemetry/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event, detail }),
    }).catch(() => {});
  };

  const handleExportData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      account: user ? { uid: user.uid, displayName: user.displayName || null } : { mode: 'demo' },
      wardrobeItems: activeItems,
      outfits: cloudOutfits,
      outfitLogs: activeLogs,
      userPreferences: prefs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smart-wardrobe-export-${getOffsetDate(0)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    trackEvent('data_export', user ? 'cloud' : 'demo');
    showToast('个人衣橱数据已导出为 JSON 文件');
  };

  const handleEraseData = async () => {
    const currentUser = await ensureSignedIn();
    if (!currentUser) return;
    try {
      for (const item of cloudItems) {
        await deleteDoc(doc(db, 'wardrobeItems', item.id));
      }
      for (const outfit of cloudOutfits) {
        await deleteDoc(doc(db, 'outfits', outfit.id));
      }
      for (const log of cloudLogs) {
        await deleteDoc(doc(db, 'outfitLogs', log.id));
      }
      await deleteDoc(doc(db, 'userPreferences', currentUser.uid));
      trackEvent('data_erase', 'completed');
      showToast('已彻底清除你在云端保存的全部衣橱与个人档案数据');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `userPreferences/${currentUser.uid}`);
    }
  };

  const archivedCount = useMemo(
    () => activeItems.filter((item) => Boolean(item.archived)).length,
    [activeItems]
  );

  const visibleWardrobeItems = useMemo(
    () => activeItems.filter((item) => !item.archived),
    [activeItems]
  );

  const filteredItems = useMemo(() => {
    return activeItems.filter((item) => {
      const archiveOk = showArchived ? Boolean(item.archived) : !item.archived;
      const catOk = categoryFilter === 'all' || item.category === categoryFilter;
      const q = searchText.trim().toLowerCase();
      const textOk =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.colorName.toLowerCase().includes(q) ||
        (item.fabric || '').toLowerCase().includes(q) ||
        (item.size || '').toLowerCase().includes(q);
      return archiveOk && catOk && textOk;
    });
  }, [activeItems, showArchived, categoryFilter, searchText]);

  const recommendations = useMemo(
    () =>
      generateRecommendations(visibleWardrobeItems, {
        tempC: weather.tempC,
        weatherTag: weather.tag,
        occasion,
        styleFilter,
        styleScores: prefs.styleScores || {},
        warmthBias: prefs.warmthBias || 0,
        skinTone: prefs.skinTone || 'neutral',
        fitPreference: prefs.fitPreference || 'regular',
        avoidColors: prefs.avoidColors || [],
        avoidElements: prefs.avoidElements || '',
        locale,
        tempUnit,
      }),
    [
      visibleWardrobeItems,
      weather,
      occasion,
      styleFilter,
      prefs.styleScores,
      prefs.warmthBias,
      prefs.skinTone,
      prefs.fitPreference,
      prefs.avoidColors,
      prefs.avoidElements,
      locale,
      tempUnit,
    ]
  );

  // Build 14-day calendar window around today
  const calendarDays = useMemo(() => {
    return Array.from({ length: 14 }, (_, idx) => {
      const dateStr = getOffsetDate(idx - 6);
      const d = new Date(`${dateStr}T00:00:00`);
      const logs = activeLogs.filter((l) => l.date === dateStr);
      return { dateStr, dayNum: d.getDate(), weekday: ['日', '一', '二', '三', '四', '五', '六'][d.getDay()], logs };
    });
  }, [activeLogs]);

  const selectedDayLogs = activeLogs.filter((l) => l.date === selectedDate);

  // Analytics metrics
  const totalWears = activeItems.reduce((s, i) => s + Number(i.wearCount || 0), 0);
  const totalValue = activeItems.reduce((s, i) => s + Number(i.price || 0), 0);
  const avgCpw = totalWears ? Math.round(totalValue / totalWears) : 0;
  const styleBreakdown = useMemo(() => {
    const map = {};
    activeItems.forEach((i) => {
      map[i.styleTag] = (map[i.styleTag] || 0) + 1;
    });
    return Object.entries(STYLE_LABELS).map(([key, label]) => ({
      key,
      label,
      count: map[key] || 0,
      weight: Number(prefs.styleScores?.[key] || 0),
    }));
  }, [activeItems, prefs.styleScores]);

  const handleOpenInTryOn = (outfit) => {
    const next = { outerwear: null, top: null, bottom: null, dress: null, shoes: null, accessory: null };
    (outfit.items || []).forEach((item) => {
      if (next[item.category] !== undefined) next[item.category] = item.id;
    });
    setTryOnSlots(next);
    setActiveTab('tryon');
  };

  const handleRandomTryOn = () => {
    const pick = (cat) => {
      const pool = activeItems.filter((i) => i.category === cat);
      return pool.length ? pool[Math.floor(Math.random() * pool.length)].id : null;
    };
    setTryOnSlots({
      outerwear: pick('outerwear'),
      top: pick('top'),
      bottom: pick('bottom'),
      shoes: pick('shoes'),
      accessory: pick('accessory'),
    });
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">Smart Wardrobe</span>
          <span className="brand-sub">AI Atelier</span>
        </div>

        <nav className="nav-tabs" aria-label="Primary navigation">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                id={`tab-${tab.id}`}
                className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                <Icon size={15} />
                <span>{t.nav[tab.id]}</span>
              </button>
            );
          })}
        </nav>

        <div className="topbar-right">
          <div
            className="weather-chip"
            style={{ padding: '4px 8px', gap: 6 }}
            aria-label="Language and units"
          >
            <Globe size={13} color="var(--ink-muted)" />
            <select
              id="select-locale"
              aria-label="Language"
              value={locale}
              onChange={(e) => handleLocaleChange(e.target.value)}
              style={{ border: 'none', background: 'transparent', fontSize: 12, fontWeight: 500, cursor: 'pointer', outline: 'none' }}
            >
              {LOCALES.map((loc) => (
                <option key={loc.code} value={loc.code}>
                  {loc.short}
                </option>
              ))}
            </select>
            <select
              id="select-currency"
              aria-label="Currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              style={{ border: 'none', background: 'transparent', fontSize: 12, cursor: 'pointer', outline: 'none', color: 'var(--ink-secondary)' }}
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.symbol}
                </option>
              ))}
            </select>
            <button
              type="button"
              id="toggle-temp-unit"
              onClick={() => setTempUnit((u) => (u === 'C' ? 'F' : 'C'))}
              style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent)', padding: '0 2px' }}
              title="°C / °F"
            >
              °{tempUnit}
            </button>
          </div>

          <div className="weather-chip">
            <CloudSun size={14} color="var(--accent)" />
            <span>{weather.cityName} · {weather.label} {formatTemp(weather.tempC, tempUnit)}</span>
          </div>

          {user ? (
            <button type="button" className="user-pill" onClick={handleSignOut} title="Sign out">
              {user.photoURL && <img src={user.photoURL} alt="" className="user-avatar" />}
              <span>{user.displayName?.split(' ')[0] || t.auth.signedInFallback}</span>
              <LogOut size={13} color="var(--ink-muted)" />
            </button>
          ) : (
            <button type="button" className="user-pill" onClick={ensureSignedIn} id="btn-signin">
              <LogIn size={14} />
              <span>{t.auth.signIn}</span>
            </button>
          )}
        </div>
      </header>

      <main className="main-container">
        {authNotice && (
          <div className="auth-alert" role="alert">
            <span>{authNotice}</span>
            <a href={standaloneUrl} target="_blank" rel="noopener noreferrer" className="btn-primary" style={{ padding: '6px 14px', fontSize: 12.5 }}>
              Open in Browser to Sign In
            </a>
          </div>
        )}

        {(!user || cloudItems.length === 0) && activeTab === 'wardrobe' && (
          <div className="demo-banner">
            <div>
              <strong>{user ? t.auth.emptyCloudTitle : t.auth.demoTitle}</strong>
              <span style={{ marginLeft: 8 }}>
                {user ? t.auth.emptyCloudDesc : t.auth.demoDesc}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn-ghost" onClick={handleSeedWardrobe}>
                {t.auth.importDemo}
              </button>
              {!user && (
                <button type="button" className="btn-primary" onClick={ensureSignedIn}>
                  {t.auth.signInSave}
                </button>
              )}
            </div>
          </div>
        )}

        {/* TAB 1: WARDROBE */}
        {activeTab === 'wardrobe' && (
          <section>
            <div className="page-header">
              <div>
                <h1 className="page-title">{t.wardrobe.title}</h1>
                <p className="page-desc">
                  {t.wardrobe.desc(visibleWardrobeItems.length, archivedCount)}
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div className="view-mode-switch" role="group" aria-label="Wardrobe view mode">
                  <button
                    type="button"
                    id="btn-view-closet"
                    className={`view-mode-btn ${wardrobeView === 'closet' ? 'active' : ''}`}
                    onClick={() => setWardrobeView('closet')}
                  >
                    <DoorOpen size={14} />
                    <span>{t.wardrobe.viewCloset}</span>
                  </button>
                  <button
                    type="button"
                    id="btn-view-grid"
                    className={`view-mode-btn ${wardrobeView === 'grid' ? 'active' : ''}`}
                    onClick={() => setWardrobeView('grid')}
                  >
                    <LayoutGrid size={14} />
                    <span>{t.wardrobe.viewGrid}</span>
                  </button>
                </div>
                <button type="button" className="btn-primary" id="btn-add-item" onClick={() => setShowAddModal(true)}>
                  <Plus size={16} />
                  <span>{t.wardrobe.addBtn}</span>
                </button>
              </div>
            </div>

            <div className="filter-bar">
              <div className="pill-group">
                {Object.keys(CATEGORY_LABELS).map((k) => (
                  <button
                    key={k}
                    type="button"
                    className={`filter-pill ${!showArchived && categoryFilter === k ? 'active' : ''}`}
                    onClick={() => {
                      setShowArchived(false);
                      setCategoryFilter(k);
                    }}
                  >
                    {t.categories[k] || CATEGORY_LABELS[k]}
                  </button>
                ))}
                <button
                  type="button"
                  id="filter-archived"
                  className={`filter-pill ${showArchived ? 'active' : ''}`}
                  onClick={() => setShowArchived((v) => !v)}
                >
                  {t.wardrobe.archivedPill(archivedCount)}
                </button>
              </div>
              <input
                type="search"
                className="search-input"
                placeholder={t.wardrobe.searchPlaceholder}
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
              />
            </div>

            {filteredItems.length === 0 ? (
              <div className="demo-banner" style={{ justifyContent: 'center', padding: '40px 20px' }}>
                <span>{showArchived ? t.wardrobe.emptyArchived : t.wardrobe.emptyFiltered}</span>
              </div>
            ) : wardrobeView === 'closet' ? (
              <ClosetView
                items={filteredItems}
                allItems={activeItems}
                currency={currency}
                locale={locale}
                t={t}
                onSelectItem={(item) => setEditingItem(item)}
                onAddItem={() => setShowAddModal(true)}
                onTryOnItem={(item) => {
                  setTryOnSlots((prev) => {
                    if (item.category === 'dress') {
                      return { ...prev, dress: item.id, top: null, bottom: null };
                    }
                    if (item.category === 'top' || item.category === 'bottom') {
                      return { ...prev, [item.category]: item.id, dress: null };
                    }
                    return { ...prev, [item.category]: item.id };
                  });
                  setActiveTab('tryon');
                }}
              />
            ) : (
              <div className="garment-grid">
                {filteredItems.map((item) => (
                  <article
                    key={item.id}
                    className={`garment-card ${item.archived ? 'archived' : ''}`}
                    onClick={() => setEditingItem(item)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setEditingItem(item);
                      }
                    }}
                  >
                    <div className="garment-stage">
                      <span className="garment-badge">
                        {item.archived ? t.wardrobe.archivedBadge : t.seasons[item.season] || SEASON_LABELS[item.season]}
                      </span>
                      <button
                        type="button"
                        className="garment-delete"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteItem(item);
                        }}
                        aria-label={`Delete ${item.name}`}
                      >
                        <Trash2 size={14} />
                      </button>
                      <GarmentIllustration
                        silhouette={item.silhouette}
                        colorHex={item.colorHex}
                        imageUrl={item.imageUrl}
                        alt={item.name}
                      />
                    </div>
                    <div className="garment-body">
                      <div className="garment-title">{item.name}</div>
                      <div className="garment-meta">
                        <span className="color-dot" style={{ background: item.colorHex }} />
                        <span>{item.colorName}</span>
                        <span>·</span>
                        <span>{t.styles[item.styleTag] || STYLE_LABELS[item.styleTag]}</span>
                        {item.size && (
                          <>
                            <span>·</span>
                            <span>{item.size}</span>
                          </>
                        )}
                      </div>
                      <div className="garment-meta" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                        <span>{item.fabric}</span>
                        <span>·</span>
                        <span>{t.wardrobe.warmth(item.warmth)}</span>
                      </div>
                      <div className="garment-footer">
                        <span>{t.wardrobe.worn(item.wearCount || 0)}</span>
                        <span>{formatPrice(item.price || 0, currency)}</span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: RECOMMENDATIONS, LOOKBOOK & TRIP PACKING */}
        {activeTab === 'recommend' && (
          <section>
            <div className="page-header">
              <div>
                <h1 className="page-title">{t.recommend.title}</h1>
                <p className="page-desc">{t.recommend.desc}</p>
              </div>
              <div className="view-mode-switch" role="tablist" aria-label="Styling modes">
                <button
                  type="button"
                  id="subtab-daily"
                  role="tab"
                  aria-selected={stylingSubTab === 'daily'}
                  className={`view-mode-btn ${stylingSubTab === 'daily' ? 'active' : ''}`}
                  onClick={() => setStylingSubTab('daily')}
                >
                  {t.lookbook.tabDaily}
                </button>
                <button
                  type="button"
                  id="subtab-saved"
                  role="tab"
                  aria-selected={stylingSubTab === 'saved'}
                  className={`view-mode-btn ${stylingSubTab === 'saved' ? 'active' : ''}`}
                  onClick={() => setStylingSubTab('saved')}
                >
                  {t.lookbook.tabSaved(activeOutfits.length)}
                </button>
                <button
                  type="button"
                  id="subtab-packing"
                  role="tab"
                  aria-selected={stylingSubTab === 'packing'}
                  className={`view-mode-btn ${stylingSubTab === 'packing' ? 'active' : ''}`}
                  onClick={() => setStylingSubTab('packing')}
                >
                  {t.lookbook.tabPacking}
                </button>
              </div>
            </div>

            {stylingSubTab === 'saved' ? (
              <LookbookPanel
                outfits={activeOutfits}
                items={activeItems}
                t={t}
                tempUnit={tempUnit}
                onTryOn={handleOpenInTryOn}
                onLogToday={(data) => handleLogOutfit(data)}
                onDelete={handleDeleteOutfit}
                onGoTryOnStudio={() => setActiveTab('tryon')}
              />
            ) : stylingSubTab === 'packing' ? (
              <PackingPlanner
                items={activeItems}
                t={t}
                tempUnit={tempUnit}
                onTryOn={handleOpenInTryOn}
              />
            ) : (
              <>
            <div className="context-panel">
              <div className="weather-hero">
                <div className="weather-temp">{formatTempNumber(weather.tempC, tempUnit)}°</div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 16 }}>{weather.cityName} · {weather.label}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 2 }}>
                    {t.recommend.humidity(weather.humidity)} · {t.recommend.wind(weather.windKmh)}
                  </div>
                  <select
                    className="form-select"
                    style={{ marginTop: 8, padding: '4px 10px', fontSize: 12.5 }}
                    value={prefs.city || 'taipei'}
                    onChange={(e) => setPrefs((p) => ({ ...p, city: e.target.value }))}
                  >
                    {CITIES.map((c) => (
                      <option key={c.key} value={c.key}>{c.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, justifyContent: 'center' }}>
                <div className="pill-group">
                  <span style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginRight: 4 }}>{t.recommend.occasionLabel}</span>
                  {Object.keys(OCCASION_LABELS).map((k) => (
                    <button
                      key={k}
                      type="button"
                      className={`filter-pill ${occasion === k ? 'active' : ''}`}
                      onClick={() => setOccasion(k)}
                    >
                      {t.occasions[k] || OCCASION_LABELS[k]}
                    </button>
                  ))}
                </div>
                <div className="pill-group">
                  <span style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginRight: 4 }}>{t.recommend.styleLabel}</span>
                  <button
                    type="button"
                    className={`filter-pill ${styleFilter === 'all' ? 'active' : ''}`}
                    onClick={() => setStyleFilter('all')}
                  >
                    {t.recommend.allStyles}
                  </button>
                  {Object.keys(STYLE_LABELS).map((k) => (
                    <button
                      key={k}
                      type="button"
                      className={`filter-pill ${styleFilter === k ? 'active' : ''}`}
                      onClick={() => setStyleFilter(k)}
                    >
                      {t.styles[k] || STYLE_LABELS[k]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="outfit-grid">
              {recommendations.map((outfit) => (
                <article key={outfit.key} className="outfit-card">
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                    <div>
                      <h3 style={{ fontSize: 17, fontWeight: 600 }}>{outfit.title}</h3>
                      <p style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 3 }}>
                        {t.occasions[outfit.occasion] || OCCASION_LABELS[outfit.occasion]} · {t.styles[outfit.styleTag] || STYLE_LABELS[outfit.styleTag]}
                      </p>
                    </div>
                    <span className="score-badge">
                      <Sparkles size={12} />
                      {t.recommend.matchScore(outfit.score)}
                    </span>
                  </div>

                  <div className="outfit-items-strip">
                    {outfit.items.map((item) => (
                      <div key={item.id} className="outfit-mini-item">
                        <div className="outfit-mini-box">
                          <GarmentIllustration silhouette={item.silhouette} colorHex={item.colorHex} imageUrl={item.imageUrl} alt={item.name} />
                        </div>
                        <span className="outfit-mini-name">{item.colorName}</span>
                      </div>
                    ))}
                  </div>

                  <p style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>{outfit.reason}</p>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingTop: 6 }}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="btn-ghost" onClick={() => handleRateOutfit(outfit, 1)} title="Like">
                        <ThumbsUp size={14} />
                      </button>
                      <button type="button" className="btn-ghost" onClick={() => handleRateOutfit(outfit, -1)} title="Skip">
                        <ThumbsDown size={14} />
                      </button>
                      <button type="button" className="btn-ghost" onClick={() => handleSaveOutfit(outfit)} title="Save">
                        <Heart size={14} />
                      </button>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button type="button" className="btn-ghost" onClick={() => handleOpenInTryOn(outfit)}>
                        {t.recommend.tryOnBtn}
                      </button>
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => handleLogOutfit({ title: outfit.title, itemIds: outfit.itemIds })}
                      >
                        {t.recommend.logTodayBtn}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
              </>
            )}
          </section>
        )}

        {/* TAB 3: VIRTUAL TRY-ON */}
        {activeTab === 'tryon' && (
          <section>
            <div className="page-header">
              <div>
                <h1 className="page-title">{t.tryon.title}</h1>
                <p className="page-desc">{t.tryon.desc}</p>
              </div>
            </div>

            <TryOnStudio
              items={activeItems}
              selectedIds={tryOnSlots}
              onSelectSlot={(slot, id) =>
                setTryOnSlots((prev) => {
                  if (slot === 'dress' && id) {
                    return { ...prev, dress: id, top: null, bottom: null };
                  }
                  if ((slot === 'top' || slot === 'bottom') && id) {
                    return { ...prev, [slot]: id, dress: null };
                  }
                  return { ...prev, [slot]: id };
                })
              }
              onClearAll={() =>
                setTryOnSlots({
                  outerwear: null,
                  top: null,
                  bottom: null,
                  dress: null,
                  shoes: null,
                  accessory: null,
                })
              }
              onRandomize={handleRandomTryOn}
              onSaveOutfit={handleSaveOutfit}
              onLogToday={(data) => handleLogOutfit(data)}
            />
          </section>
        )}

        {/* TAB 4: CALENDAR & LOGS */}
        {activeTab === 'calendar' && (
          <section>
            <div className="page-header">
              <div>
                <h1 className="page-title">{t.calendar.title}</h1>
                <p className="page-desc">{t.calendar.desc}</p>
              </div>
            </div>

            <CalendarView
              logs={activeLogs}
              items={activeItems}
              cloudOutfits={cloudOutfits}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              logMood={logMood}
              onLogMoodChange={setLogMood}
              logNote={logNote}
              onLogNoteChange={setLogNote}
              weather={weather}
              prefs={prefs}
              tryOnSlots={tryOnSlots}
              onLogOutfit={handleLogOutfit}
              onUpdateLog={handleUpdateLog}
              onDeleteLog={handleDeleteLog}
            />
          </section>
        )}

        {/* TAB 5: INSIGHTS & PREFERENCE LEARNING */}
        {activeTab === 'insights' && (
          <section>
            <div className="page-header">
              <div>
                <h1 className="page-title">{t.insights.title}</h1>
                <p className="page-desc">{t.insights.desc}</p>
              </div>
            </div>

            <div className="stat-row">
              <div className="stat-card">
                <div className="stat-label">{t.insights.totalItems}</div>
                <div className="stat-value">{activeItems.length}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">{t.insights.totalWears}</div>
                <div className="stat-value">{totalWears}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">{t.insights.avgCpw}</div>
                <div className="stat-value">{formatPrice(avgCpw, currency)}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">{t.insights.feedbackCount}</div>
                <div className="stat-value">{Number(prefs.likeCount || 0) + Number(prefs.dislikeCount || 0)}</div>
              </div>
            </div>

            <ProfileCard prefs={prefs} onSave={handleSaveProfile} locale={locale} />

            <div className="insights-grid">
              <div className="insight-card">
                <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>{t.insights.styleDist}</h3>
                {styleBreakdown.map((s) => (
                  <div key={s.key} className="bar-row">
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                      <span>{t.styles[s.key] || s.label}</span>
                      <span style={{ color: 'var(--ink-muted)' }}>{s.count} · {s.weight >= 0 ? `+${s.weight}` : s.weight}</span>
                    </div>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{
                          width: `${Math.min(100, Math.max(8, s.count * 18 + s.weight * 8))}%`,
                          background: s.weight >= 2 ? 'var(--sage)' : 'var(--accent)',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="insight-card">
                <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>{t.insights.topWorn}</h3>
                {[...activeItems]
                  .sort((a, b) => (b.wearCount || 0) - (a.wearCount || 0))
                  .slice(0, 5)
                  .map((item) => (
                    <div key={item.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span className="color-dot" style={{ background: item.colorHex }} />
                        <div>
                          <div style={{ fontSize: 13.5, fontWeight: 500 }}>{item.name}</div>
                          <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                            {t.insights.cpw(formatPrice(item.wearCount ? Math.round((item.price || 0) / item.wearCount) : item.price || 0, currency))}
                          </div>
                        </div>
                      </div>
                      <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--sage)' }}>{t.insights.times(item.wearCount || 0)}</span>
                    </div>
                  ))}
              </div>

              <div className="insight-card">
                <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 14 }}>{t.insights.gapsTitle}</h3>
                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13.5, color: 'var(--ink-secondary)' }}>
                  {(t.insights.gaps || []).map((tip, idx) => (
                    <li key={idx} style={{ display: 'flex', gap: 8 }}>
                      {idx === 0 ? (
                        <Check size={16} color="var(--sage)" style={{ flexShrink: 0, marginTop: 2 }} />
                      ) : (
                        <Sparkles size={16} color="var(--accent)" style={{ flexShrink: 0, marginTop: 2 }} />
                      )}
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <AccountComplianceCard
              user={user}
              currency={currency}
              locale={locale}
              itemCount={activeItems.length}
              onExportData={handleExportData}
              onEraseData={handleEraseData}
              onOpenLegal={setLegalModal}
            />
          </section>
        )}
      </main>

      <footer
        style={{
          borderTop: '1px solid var(--border)',
          padding: '18px 28px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          fontSize: 12.5,
          color: 'var(--ink-muted)',
        }}
      >
        <span>{t.footer.copyright}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button type="button" onClick={() => setLegalModal('privacy')} style={{ color: 'var(--ink-secondary)' }}>
            {t.footer.privacy}
          </button>
          <button type="button" onClick={() => setLegalModal('terms')} style={{ color: 'var(--ink-secondary)' }}>
            {t.footer.terms}
          </button>
          <button type="button" onClick={handleExportData} style={{ color: 'var(--ink-secondary)' }}>
            {t.footer.exportData}
          </button>
        </div>
      </footer>

      {showAddModal && (
        <AddItemModal onClose={() => setShowAddModal(false)} onSave={handleAddItem} />
      )}

      {editingItem && (
        <AddItemModal
          initialItem={editingItem}
          onClose={() => setEditingItem(null)}
          onSave={(payload) => handleUpdateItem(editingItem.id, payload)}
          onDelete={handleDeleteItem}
        />
      )}

      {legalModal && <LegalModal mode={legalModal} onClose={() => setLegalModal(null)} />}

      {toast && (
        <div className="toast" role="status">
          <Check size={15} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
