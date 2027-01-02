import React, { useEffect, useMemo, useState } from 'react';
import { Briefcase, Check, CheckSquare, CloudSun, RotateCcw, Square, Wand2 } from 'lucide-react';
import { CITIES, isNeutralHex } from '../data/wardrobeData.js';
import { GarmentIllustration } from './GarmentIllustration.jsx';
import { formatTemp } from '../i18n/translations.js';

const TRIP_TYPES = ['commute', 'casual', 'date', 'travel'];

export function PackingPlanner({ items, t, tempUnit = 'C', onTryOn }) {
  const tp = t.packing;

  const [cityKey, setCityKey] = useState('tokyo');
  const [days, setDays] = useState(4);
  const [tripType, setTripType] = useState('commute');
  const [destWeather, setDestWeather] = useState({
    cityKey: 'tokyo',
    cityName: '东京',
    tempC: 15,
    humidity: 58,
    windKmh: 11,
    label: '多云',
    tag: 'cloudy',
  });
  const [packedIds, setPackedIds] = useState({});

  useEffect(() => {
    let active = true;
    const cityMeta = CITIES.find((c) => c.key === cityKey);
    if (cityMeta) {
      setDestWeather((prev) => ({ ...prev, cityKey, cityName: cityMeta.label }));
    }
    fetch(`/api/weather?city=${encodeURIComponent(cityKey)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d && typeof d.tempC === 'number') {
          setDestWeather(d);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [cityKey]);

  const plan = useMemo(() => {
    const active = items.filter((i) => !i.archived);
    const outerwear = active.filter((i) => i.category === 'outerwear');
    const tops = active.filter((i) => i.category === 'top');
    const bottoms = active.filter((i) => i.category === 'bottom');
    const dresses = active.filter((i) => i.category === 'dress');
    const shoes = active.filter((i) => i.category === 'shoes');
    const accessories = active.filter((i) => i.category === 'accessory');

    const sortByVersatility = (list) =>
      [...list].sort((a, b) => {
        const aScore = (isNeutralHex(a.colorHex) ? 4 : 0) + (a.styleTag === 'minimalist' || a.styleTag === 'business' ? 2 : 0) + Number(a.wearCount || 0) * 0.05;
        const bScore = (isNeutralHex(b.colorHex) ? 4 : 0) + (b.styleTag === 'minimalist' || b.styleTag === 'business' ? 2 : 0) + Number(b.wearCount || 0) * 0.05;
        return bScore - aScore;
      });

    const coolWeather = destWeather.tempC <= 21 || destWeather.tag === 'rain';
    const pickedOuter = coolWeather ? sortByVersatility(outerwear).slice(0, days >= 5 ? 2 : 1) : [];
    const pickedTops = sortByVersatility(tops).slice(0, Math.min(Math.max(2, days - 1), tops.length));
    const pickedBottoms = sortByVersatility(bottoms).slice(0, Math.min(days >= 4 ? 2 : 1, bottoms.length));
    const pickedDresses = (tripType === 'date' || tripType === 'travel') && dresses.length > 0 ? [dresses[0]] : [];
    const pickedShoes = sortByVersatility(shoes).slice(0, Math.min(days >= 4 ? 2 : 1, shoes.length));
    const pickedAcc = accessories.slice(0, 1);

    const capsuleItems = [
      ...pickedOuter,
      ...pickedTops,
      ...pickedBottoms,
      ...pickedDresses,
      ...pickedShoes,
      ...pickedAcc,
    ];

    const dailyLooks = Array.from({ length: days }, (_, dayIdx) => {
      const lookItems = [];
      const useDress = pickedDresses.length > 0 && dayIdx === days - 1;

      if (pickedOuter.length > 0) {
        lookItems.push(pickedOuter[dayIdx % pickedOuter.length]);
      }
      if (useDress) {
        lookItems.push(pickedDresses[0]);
      } else {
        if (pickedTops.length > 0) lookItems.push(pickedTops[dayIdx % pickedTops.length]);
        if (pickedBottoms.length > 0) lookItems.push(pickedBottoms[Math.floor(dayIdx / 2) % pickedBottoms.length]);
      }
      if (pickedShoes.length > 0) {
        lookItems.push(pickedShoes[dayIdx % pickedShoes.length]);
      }
      if (pickedAcc.length > 0) {
        lookItems.push(pickedAcc[0]);
      }

      const warmth = lookItems.reduce((s, it) => s + Number(it.warmth || 2), 0);
      return {
        day: dayIdx + 1,
        title: tp.dayLookTitle(dayIdx + 1, destWeather.cityName),
        items: lookItems,
        itemIds: lookItems.map((i) => i.id),
        warmth,
      };
    });

    return { capsuleItems, dailyLooks };
  }, [items, destWeather, days, tripType, tp]);

  const packedCount = plan.capsuleItems.filter((i) => packedIds[i.id]).length;
  const packedPct = plan.capsuleItems.length ? Math.round((packedCount / plan.capsuleItems.length) * 100) : 0;

  const togglePacked = (id) => {
    setPackedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const packAll = () => {
    const next = {};
    plan.capsuleItems.forEach((i) => {
      next[i.id] = true;
    });
    setPackedIds(next);
  };

  const resetPacked = () => setPackedIds({});

  return (
    <div className="packing-shell">
      {/* Trip Configuration Bar */}
      <div className="insight-card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Briefcase size={20} color="var(--accent)" />
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 600 }}>{tp.title}</h3>
              <p style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>{tp.desc}</p>
            </div>
          </div>

          <div className="weather-chip" style={{ marginLeft: 'auto' }}>
            <CloudSun size={14} color="var(--accent)" />
            <span>
              {destWeather.cityName} · {destWeather.label} {formatTemp(destWeather.tempC, tempUnit)}
            </span>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 14,
            marginTop: 16,
            paddingTop: 14,
            borderTop: '1px solid var(--border)',
          }}
        >
          <div className="form-field">
            <label htmlFor="packing-city">{tp.destination}</label>
            <select
              id="packing-city"
              className="form-select"
              value={cityKey}
              onChange={(e) => setCityKey(e.target.value)}
            >
              {CITIES.map((c) => (
                <option key={c.key} value={c.key}>{c.label}</option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="packing-days">{tp.duration(days)}</label>
            <input
              id="packing-days"
              type="range"
              min="2"
              max="7"
              step="1"
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
            />
          </div>

          <div className="form-field">
            <label>{tp.tripType}</label>
            <div className="pill-group">
              {TRIP_TYPES.map((typeKey) => (
                <button
                  key={typeKey}
                  type="button"
                  className={`filter-pill ${tripType === typeKey ? 'active' : ''}`}
                  style={{ fontSize: 12, padding: '5px 11px' }}
                  onClick={() => setTripType(typeKey)}
                >
                  {t.occasions[typeKey]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Split: Capsule Checklist (Left) + Daily Outfits (Right) */}
      <div className="packing-grid">
        <div className="insight-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, gap: 8, flexWrap: 'wrap' }}>
            <div>
              <h3 style={{ fontSize: 15.5, fontWeight: 600 }}>{tp.checklistTitle}</h3>
              <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                {tp.capsuleSummary(plan.capsuleItems.length, days)}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="button" id="btn-pack-all" className="btn-ghost" style={{ padding: '5px 10px', fontSize: 12 }} onClick={packAll}>
                <Check size={12} />
                {tp.packAll}
              </button>
              <button type="button" className="btn-ghost" style={{ padding: '5px 10px', fontSize: 12 }} onClick={resetPacked}>
                <RotateCcw size={12} />
                {tp.reset}
              </button>
            </div>
          </div>

          <div className="bar-row" style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
              <span>{tp.progressLabel}</span>
              <span style={{ color: 'var(--sage)', fontWeight: 600 }}>
                {packedCount} / {plan.capsuleItems.length} ({packedPct}%)
              </span>
            </div>
            <div className="bar-track">
              <div className="bar-fill" style={{ width: `${packedPct}%`, background: 'var(--sage)' }} />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {plan.capsuleItems.map((item) => {
              const checked = Boolean(packedIds[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`packing-item-row ${checked ? 'packed' : ''}`}
                  onClick={() => togglePacked(item.id)}
                >
                  {checked ? <CheckSquare size={16} color="var(--sage)" /> : <Square size={16} color="var(--ink-muted)" />}
                  <span className="color-dot" style={{ background: item.colorHex }} />
                  <span className="packing-item-name">{item.name}</span>
                  <span className="packing-item-cat">{t.categories[item.category] || item.category}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="insight-card">
          <h3 style={{ fontSize: 15.5, fontWeight: 600, marginBottom: 14 }}>{tp.itineraryTitle}</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {plan.dailyLooks.map((dayLook) => (
              <div key={dayLook.day} className="packing-day-card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                  <div>
                    <strong style={{ fontSize: 13.5 }}>{dayLook.title}</strong>
                    <span style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginLeft: 8 }}>
                      {tp.warmthBadge(dayLook.warmth)}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ padding: '4px 10px', fontSize: 12 }}
                    onClick={() => onTryOn(dayLook)}
                  >
                    <Wand2 size={12} />
                    {t.recommend.tryOnBtn}
                  </button>
                </div>
                <div className="packing-day-thumbs">
                  {dayLook.items.map((it) => (
                    <div key={it.id} className="outfit-mini-item" style={{ minWidth: 74 }}>
                      <div className="outfit-mini-box">
                        <GarmentIllustration silhouette={it.silhouette} colorHex={it.colorHex} imageUrl={it.imageUrl} alt={it.name} />
                      </div>
                      <span className="outfit-mini-name">{it.colorName}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
