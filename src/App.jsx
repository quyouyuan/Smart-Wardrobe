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
  Heart,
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
import { GarmentIllustration } from './components/GarmentIllustration.jsx';
import { AddItemModal } from './components/AddItemModal.jsx';
import { TryOnStudio } from './components/TryOnStudio.jsx';
import { ProfileCard } from './components/ProfileCard.jsx';

const TABS = [
  { id: 'wardrobe', label: '智能衣橱', icon: Shirt },
  { id: 'recommend', label: '穿搭推荐', icon: Sparkles },
  { id: 'tryon', label: '虚拟试穿', icon: Wand2 },
  { id: 'calendar', label: '穿搭日历', icon: Calendar },
  { id: 'insights', label: '偏好洞察', icon: TrendingUp },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('wardrobe');
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [authNotice, setAuthNotice] = useState('');
  const [toast, setToast] = useState('');

  // Cloud-synced collections (empty when signed out; demo showcase shown until user signs in)
  const [cloudItems, setCloudItems] = useState([]);
  const [cloudOutfits, setCloudOutfits] = useState([]);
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

  // Keep try-on slots pointing to valid items
  useEffect(() => {
    const hasValid = Object.values(tryOnSlots).some((id) => activeItems.some((i) => i.id === id));
    if (!hasValid && activeItems.length > 0) {
      setTryOnSlots({
        outerwear: activeItems.find((i) => i.category === 'outerwear')?.id || null,
        top: activeItems.find((i) => i.category === 'top')?.id || null,
        bottom: activeItems.find((i) => i.category === 'bottom')?.id || null,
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
    const currentUser = await ensureSignedIn();
    if (!currentUser) return;
    try {
      await addDoc(collection(db, 'outfits'), {
        ownerId: currentUser.uid,
        title: (outfit.title || '今日搭配方案').slice(0, 80),
        occasion: outfit.occasion || occasion,
        weatherTag: weather.tag || 'cloudy',
        tempC: Number(weather.tempC ?? 20),
        styleTag: outfit.styleTag || 'minimalist',
        itemIds: outfit.itemIds || [],
        score: Number(outfit.score ?? 90),
        isFavorite: true,
        liked: 1,
        notes: (outfit.reason || '').slice(0, 300),
        createdAt: new Date().toISOString(),
      });
      showToast(`已收藏搭配「${outfit.title}」`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'outfits');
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
      }),
    [visibleWardrobeItems, weather, occasion, styleFilter, prefs.styleScores]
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
    const next = { outerwear: null, top: null, bottom: null, shoes: null, accessory: null };
    outfit.items.forEach((item) => {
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

        <nav className="nav-tabs" aria-label="主导航">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                id={`tab-${t.id}`}
                className={`nav-tab ${activeTab === t.id ? 'active' : ''}`}
                onClick={() => setActiveTab(t.id)}
              >
                <Icon size={15} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="topbar-right">
          <div className="weather-chip">
            <CloudSun size={14} color="var(--accent)" />
            <span>{weather.cityName} · {weather.label} {weather.tempC}°C</span>
          </div>

          {user ? (
            <button type="button" className="user-pill" onClick={handleSignOut} title="点击退出登录">
              {user.photoURL && <img src={user.photoURL} alt="" className="user-avatar" />}
              <span>{user.displayName?.split(' ')[0] || '已登录'}</span>
              <LogOut size={13} color="var(--ink-muted)" />
            </button>
          ) : (
            <button type="button" className="user-pill" onClick={ensureSignedIn} id="btn-signin">
              <LogIn size={14} />
              <span>Google 登录</span>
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
              <strong>{user ? '你的云端衣橱还是空的' : '当前为精选示例衣橱'}</strong>
              <span style={{ marginLeft: 8 }}>
                {user
                  ? '你可以直接上传衣物照片识别录入，或一键导入 12 件极简基础款开始体验。'
                  : '登录 Google 账号后即可永久保存你的衣物、穿搭收藏与每日 OOTD 日记。'}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn-ghost" onClick={handleSeedWardrobe}>
                一键导入精选示例
              </button>
              {!user && (
                <button type="button" className="btn-primary" onClick={ensureSignedIn}>
                  登录保存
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
                <h1 className="page-title">我的智能衣橱</h1>
                <p className="page-desc">
                  共收录 {visibleWardrobeItems.length} 件在用单品{archivedCount > 0 ? `（另有 ${archivedCount} 件已归档）` : ''}。点击任意单品可查看详情、编辑属性或归档收纳。
                </p>
              </div>
              <button type="button" className="btn-primary" id="btn-add-item" onClick={() => setShowAddModal(true)}>
                <Plus size={16} />
                <span>AI 识别录入单品</span>
              </button>
            </div>

            <div className="filter-bar">
              <div className="pill-group">
                {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    className={`filter-pill ${!showArchived && categoryFilter === k ? 'active' : ''}`}
                    onClick={() => {
                      setShowArchived(false);
                      setCategoryFilter(k);
                    }}
                  >
                    {label}
                  </button>
                ))}
                <button
                  type="button"
                  id="filter-archived"
                  className={`filter-pill ${showArchived ? 'active' : ''}`}
                  onClick={() => setShowArchived((v) => !v)}
                >
                  已归档 ({archivedCount})
                </button>
              </div>
              <input
                type="search"
                className="search-input"
                placeholder="搜索名称、颜色、面料或尺码..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
              />
            </div>

            {filteredItems.length === 0 ? (
              <div className="demo-banner" style={{ justifyContent: 'center', padding: '40px 20px' }}>
                <span>{showArchived ? '暂无已归档的闲置单品。' : '当前筛选条件下没有匹配的单品。'}</span>
              </div>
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
                        {item.archived ? '已归档' : SEASON_LABELS[item.season] || '四季'}
                      </span>
                      <button
                        type="button"
                        className="garment-delete"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteItem(item);
                        }}
                        aria-label={`删除 ${item.name}`}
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
                        <span>{STYLE_LABELS[item.styleTag]}</span>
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
                        <span>保暖 {item.warmth}/5</span>
                      </div>
                      <div className="garment-footer">
                        <span>已穿 {item.wearCount || 0} 次</span>
                        <span>¥{item.price || 0}</span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: RECOMMENDATIONS */}
        {activeTab === 'recommend' && (
          <section>
            <div className="page-header">
              <div>
                <h1 className="page-title">天气与偏好穿搭推荐</h1>
                <p className="page-desc">
                  综合当前气温、色彩和谐度、场合需求以及你的历史点赞偏好，为你生成高匹配度穿搭方案。
                </p>
              </div>
            </div>

            <div className="context-panel">
              <div className="weather-hero">
                <div className="weather-temp">{weather.tempC}°</div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 16 }}>{weather.cityName} · {weather.label}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 2 }}>
                    湿度 {weather.humidity}% · 风速 {weather.windKmh} km/h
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
                  <span style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginRight: 4 }}>场合：</span>
                  {Object.entries(OCCASION_LABELS).map(([k, v]) => (
                    <button
                      key={k}
                      type="button"
                      className={`filter-pill ${occasion === k ? 'active' : ''}`}
                      onClick={() => setOccasion(k)}
                    >
                      {v}
                    </button>
                  ))}
                </div>
                <div className="pill-group">
                  <span style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginRight: 4 }}>风格：</span>
                  <button
                    type="button"
                    className={`filter-pill ${styleFilter === 'all' ? 'active' : ''}`}
                    onClick={() => setStyleFilter('all')}
                  >
                    全部风格
                  </button>
                  {Object.entries(STYLE_LABELS).map(([k, v]) => (
                    <button
                      key={k}
                      type="button"
                      className={`filter-pill ${styleFilter === k ? 'active' : ''}`}
                      onClick={() => setStyleFilter(k)}
                    >
                      {v}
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
                        {OCCASION_LABELS[outfit.occasion]} · {STYLE_LABELS[outfit.styleTag]}
                      </p>
                    </div>
                    <span className="score-badge">
                      <Sparkles size={12} />
                      匹配 {outfit.score}%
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
                      <button type="button" className="btn-ghost" onClick={() => handleRateOutfit(outfit, 1)} title="喜欢此风格">
                        <ThumbsUp size={14} />
                      </button>
                      <button type="button" className="btn-ghost" onClick={() => handleRateOutfit(outfit, -1)} title="减少此类推荐">
                        <ThumbsDown size={14} />
                      </button>
                      <button type="button" className="btn-ghost" onClick={() => handleSaveOutfit(outfit)} title="收藏搭配">
                        <Heart size={14} />
                      </button>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button type="button" className="btn-ghost" onClick={() => handleOpenInTryOn(outfit)}>
                        去试穿
                      </button>
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => handleLogOutfit({ title: outfit.title, itemIds: outfit.itemIds })}
                      >
                        设为今日穿搭
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* TAB 3: VIRTUAL TRY-ON */}
        {activeTab === 'tryon' && (
          <section>
            <div className="page-header">
              <div>
                <h1 className="page-title">AI 虚拟试穿工作室</h1>
                <p className="page-desc">
                  支持自由叠穿不同品类单品，实时查看色彩和谐度与保暖指数，也可上传人像照片预览搭配效果。
                </p>
              </div>
            </div>

            <TryOnStudio
              items={activeItems}
              selectedIds={tryOnSlots}
              onSelectSlot={(slot, id) => setTryOnSlots((prev) => ({ ...prev, [slot]: id }))}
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
                <h1 className="page-title">穿搭日程与每日 OOTD</h1>
                <p className="page-desc">
                  规划未来穿搭、记录每日穿着与心情，自动累计每件衣物的穿着频次。
                </p>
              </div>
            </div>

            <div className="calendar-layout">
              <div>
                <div className="calendar-grid">
                  {calendarDays.map((day) => (
                    <button
                      key={day.dateStr}
                      type="button"
                      className={`cal-cell ${selectedDate === day.dateStr ? 'selected' : ''} ${day.logs.length ? 'has-log' : ''}`}
                      onClick={() => setSelectedDate(day.dateStr)}
                    >
                      <span className="cal-date-num">
                        {day.dayNum} <span style={{ fontWeight: 400, color: 'var(--ink-muted)' }}>周{day.weekday}</span>
                      </span>
                      {day.logs[0] && (
                        <span style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 500, lineHeight: 1.2 }}>
                          {day.logs[0].outfitTitle.slice(0, 7)}
                        </span>
                      )}
                      <div className="cal-dot-row">
                        {day.logs.map((l) => (
                          <span key={l.id} style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--sage)' }} />
                        ))}
                      </div>
                    </button>
                  ))}
                </div>

                {cloudOutfits.length > 0 && (
                  <div className="insight-card" style={{ marginTop: 20 }}>
                    <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>我的收藏搭配 ({cloudOutfits.length})</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {cloudOutfits.map((o) => (
                        <div key={o.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: 'var(--bg)', borderRadius: 12 }}>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 14 }}>{o.title}</div>
                            <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                              {OCCASION_LABELS[o.occasion] || o.occasion} · {STYLE_LABELS[o.styleTag] || o.styleTag} · 匹配 {o.score}%
                            </div>
                          </div>
                          <button
                            type="button"
                            className="btn-ghost"
                            onClick={() => handleLogOutfit({ date: selectedDate, title: o.title, itemIds: o.itemIds })}
                          >
                            安排到 {selectedDate.slice(5)}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <aside className="log-panel">
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 600, marginBottom: 6 }}>
                  {selectedDate} 穿搭记录
                </h3>
                <p style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginBottom: 16 }}>
                  {selectedDayLogs.length ? `已有 ${selectedDayLogs.length} 条记录` : '这一天还没有穿搭记录，可立即添加。'}
                </p>

                {selectedDayLogs.map((log) => (
                  <div key={log.id} style={{ background: 'var(--bg)', borderRadius: 14, padding: 14, marginBottom: 14 }}>
                    <div style={{ fontWeight: 600, fontSize: 14.5 }}>{log.outfitTitle}</div>
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>
                      {log.weatherLabel} · 心情：{log.mood || '轻松自在'}
                    </div>
                    {log.notes && <p style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 6 }}>{log.notes}</p>}
                  </div>
                ))}

                <div className="form-field" style={{ marginTop: 14 }}>
                  <label htmlFor="log-mood">今日心情</label>
                  <select id="log-mood" className="form-select" value={logMood} onChange={(e) => setLogMood(e.target.value)}>
                    <option value="从容自信">从容自信</option>
                    <option value="清爽利落">清爽利落</option>
                    <option value="温柔优雅">温柔优雅</option>
                    <option value="松弛舒适">松弛舒适</option>
                  </select>
                </div>

                <div className="form-field" style={{ marginTop: 12 }}>
                  <label htmlFor="log-note">穿搭备注</label>
                  <textarea
                    id="log-note"
                    rows={3}
                    maxLength={300}
                    className="form-textarea"
                    placeholder="记下今天这套搭配的舒适度或场合反馈..."
                    value={logNote}
                    onChange={(e) => setLogNote(e.target.value)}
                  />
                </div>

                <button
                  type="button"
                  className="btn-primary"
                  style={{ width: '100%', marginTop: 14 }}
                  onClick={() =>
                    handleLogOutfit({
                      date: selectedDate,
                      title: `${weather.cityName}${STYLE_LABELS[prefs.preferredStyles?.[0] || 'minimalist']}穿搭`,
                      itemIds: Object.values(tryOnSlots).filter(Boolean),
                    })
                  }
                >
                  保存当前试穿为当日 OOTD
                </button>
              </aside>
            </div>
          </section>
        )}

        {/* TAB 5: INSIGHTS & PREFERENCE LEARNING */}
        {activeTab === 'insights' && (
          <section>
            <div className="page-header">
              <div>
                <h1 className="page-title">偏好学习与衣橱洞察</h1>
                <p className="page-desc">
                  基于你的点赞反馈、穿搭记录与穿着成本分析，持续进化你的专属 AI 造型模型。
                </p>
              </div>
            </div>

            <div className="stat-row">
              <div className="stat-card">
                <div className="stat-label">衣橱单品总数</div>
                <div className="stat-value">{activeItems.length}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">累计穿着次数</div>
                <div className="stat-value">{totalWears}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">平均单次成本</div>
                <div className="stat-value">¥{avgCpw}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">已学习偏好反馈</div>
                <div className="stat-value">{Number(prefs.likeCount || 0) + Number(prefs.dislikeCount || 0)}</div>
              </div>
            </div>

            <ProfileCard prefs={prefs} onSave={handleSaveProfile} />

            <div className="insights-grid">
              <div className="insight-card">
                <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>风格偏好权重分布</h3>
                {styleBreakdown.map((s) => (
                  <div key={s.key} className="bar-row">
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                      <span>{s.label}</span>
                      <span style={{ color: 'var(--ink-muted)' }}>{s.count} 件 · 权重 {s.weight >= 0 ? `+${s.weight}` : s.weight}</span>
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
                <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>高频穿着单品 Top 5</h3>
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
                            单次成本 ¥{item.wearCount ? Math.round((item.price || 0) / item.wearCount) : item.price || 0}
                          </div>
                        </div>
                      </div>
                      <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--sage)' }}>{item.wearCount || 0} 次</span>
                    </div>
                  ))}
              </div>

              <div className="insight-card">
                <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 14 }}>衣橱结构补全建议</h3>
                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13.5, color: 'var(--ink-secondary)' }}>
                  <li style={{ display: 'flex', gap: 8 }}>
                    <Check size={16} color="var(--sage)" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>你的中性色基础款占比健康，可轻松组合出 18+ 套不重样通勤穿搭。</span>
                  </li>
                  <li style={{ display: 'flex', gap: 8 }}>
                    <Sparkles size={16} color="var(--accent)" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>建议补充 1 件亮色丝巾或针织披肩作为点缀，提升极简造型的层次记忆点。</span>
                  </li>
                  <li style={{ display: 'flex', gap: 8 }}>
                    <Sparkles size={16} color="var(--accent)" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>雨季穿搭建议增加防水短靴或防泼水长风衣，提高 12–18°C 阴雨天的匹配度。</span>
                  </li>
                </ul>
              </div>
            </div>
          </section>
        )}
      </main>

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

      {toast && (
        <div className="toast" role="status">
          <Check size={15} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
