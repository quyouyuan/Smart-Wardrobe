import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Pencil, Trash2, Check, X } from 'lucide-react';
import { OCCASION_LABELS, STYLE_LABELS, getOffsetDate } from '../data/wardrobeData.js';
import { GarmentIllustration } from './GarmentIllustration.jsx';

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];
const MOODS = ['从容自信', '清爽利落', '温柔优雅', '松弛舒适'];

function formatDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function CalendarView({
  logs,
  items,
  cloudOutfits,
  selectedDate,
  onSelectDate,
  logMood,
  onLogMoodChange,
  logNote,
  onLogNoteChange,
  weather,
  prefs,
  tryOnSlots,
  onLogOutfit,
  onUpdateLog,
  onDeleteLog,
}) {
  const todayStr = getOffsetDate(0);
  const initialDate = useMemo(() => new Date(`${selectedDate || todayStr}T00:00:00`), [selectedDate, todayStr]);
  const [viewMode, setViewMode] = useState('month'); // 'month' | 'week'
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth()); // 0-indexed

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ outfitTitle: '', mood: '从容自信', occasion: 'commute', notes: '' });

  const itemMap = useMemo(() => {
    const m = {};
    items.forEach((i) => {
      m[i.id] = i;
    });
    return m;
  }, [items]);

  // Full month calendar cells including leading/trailing padding days
  const monthCells = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const startWeekday = first.getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells = [];

    for (let i = 0; i < startWeekday; i++) {
      cells.push({ empty: true, key: `pad-start-${i}` });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = formatDate(new Date(viewYear, viewMonth, day));
      const dayLogs = logs.filter((l) => l.date === dateStr);
      cells.push({ empty: false, key: dateStr, dateStr, dayNum: day, logs: dayLogs });
    }
    return cells;
  }, [viewYear, viewMonth, logs]);

  // 7-day strip centered around selectedDate (Sun..Sat)
  const weekCells = useMemo(() => {
    const anchor = new Date(`${selectedDate}T00:00:00`);
    const sunday = new Date(anchor);
    sunday.setDate(anchor.getDate() - anchor.getDay());
    return Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(sunday);
      d.setDate(sunday.getDate() + idx);
      const dateStr = formatDate(d);
      return {
        dateStr,
        dayNum: d.getDate(),
        monthNum: d.getMonth() + 1,
        weekday: WEEKDAYS[d.getDay()],
        logs: logs.filter((l) => l.date === dateStr),
      };
    });
  }, [selectedDate, logs]);

  const selectedDayLogs = logs.filter((l) => l.date === selectedDate);

  const shiftMonth = (delta) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const goToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    onSelectDate(todayStr);
  };

  const startEdit = (log) => {
    setEditingId(log.id);
    setEditForm({
      outfitTitle: log.outfitTitle || '',
      mood: log.mood || '从容自信',
      occasion: log.occasion || 'commute',
      notes: log.notes || '',
    });
  };

  const saveEdit = async (log) => {
    if (!editForm.outfitTitle.trim()) return;
    await onUpdateLog(log.id, {
      outfitTitle: editForm.outfitTitle.trim().slice(0, 80),
      mood: editForm.mood,
      occasion: editForm.occasion,
      notes: (editForm.notes || '').trim().slice(0, 300),
    });
    setEditingId(null);
  };

  return (
    <div className="calendar-layout">
      <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 14,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button type="button" className="btn-ghost" onClick={() => shiftMonth(-1)} aria-label="上个月">
              <ChevronLeft size={16} />
            </button>
            <strong style={{ fontFamily: 'var(--font-display)', fontSize: 22, minWidth: 112, textAlign: 'center' }}>
              {viewYear} 年 {viewMonth + 1} 月
            </strong>
            <button type="button" className="btn-ghost" onClick={() => shiftMonth(1)} aria-label="下个月">
              <ChevronRight size={16} />
            </button>
            <button type="button" className="btn-ghost" onClick={goToday} style={{ fontSize: 12.5 }}>
              回到今天
            </button>
          </div>

          <div className="pill-group">
            <button
              type="button"
              id="cal-view-month"
              className={`filter-pill ${viewMode === 'month' ? 'active' : ''}`}
              onClick={() => setViewMode('month')}
            >
              月视图
            </button>
            <button
              type="button"
              id="cal-view-week"
              className={`filter-pill ${viewMode === 'week' ? 'active' : ''}`}
              onClick={() => setViewMode('week')}
            >
              一周预览
            </button>
          </div>
        </div>

        {viewMode === 'month' ? (
          <div className="calendar-grid">
            {WEEKDAYS.map((w) => (
              <div key={w} className="cal-day-head">
                周{w}
              </div>
            ))}
            {monthCells.map((cell) =>
              cell.empty ? (
                <div key={cell.key} style={{ minHeight: 74 }} />
              ) : (
                <button
                  key={cell.key}
                  type="button"
                  className={`cal-cell ${selectedDate === cell.dateStr ? 'selected' : ''} ${cell.logs.length ? 'has-log' : ''}`}
                  style={cell.dateStr === todayStr ? { outline: '1px dashed var(--accent)' } : undefined}
                  onClick={() => onSelectDate(cell.dateStr)}
                >
                  <span className="cal-date-num">
                    {cell.dayNum}
                    {cell.dateStr === todayStr && (
                      <span style={{ fontSize: 10, color: 'var(--accent)', marginLeft: 4 }}>今</span>
                    )}
                  </span>
                  {cell.logs[0] && (
                    <>
                      <span style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 500, lineHeight: 1.2 }}>
                        {cell.logs[0].outfitTitle.slice(0, 6)}
                      </span>
                      <div style={{ display: 'flex', gap: 3, marginTop: 2, alignItems: 'center' }}>
                        {(cell.logs[0].itemIds || []).slice(0, 3).map((id) => {
                          const it = itemMap[id];
                          return it ? (
                            <div
                              key={id}
                              style={{
                                width: 20,
                                height: 22,
                                borderRadius: 4,
                                background: 'var(--surface)',
                                border: '1px solid var(--border)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                overflow: 'hidden',
                              }}
                              title={it.name}
                            >
                              <GarmentIllustration
                                silhouette={it.silhouette}
                                colorHex={it.colorHex}
                                imageUrl={it.imageUrl}
                                alt={it.name}
                              />
                            </div>
                          ) : null;
                        })}
                      </div>
                    </>
                  )}
                  <div className="cal-dot-row">
                    {cell.logs.map((l) => (
                      <span key={l.id} style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--sage)' }} />
                    ))}
                  </div>
                </button>
              )
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {weekCells.map((day) => (
              <button
                key={day.dateStr}
                type="button"
                className={`cal-cell ${selectedDate === day.dateStr ? 'selected' : ''} ${day.logs.length ? 'has-log' : ''}`}
                style={{
                  minHeight: 76,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 16px',
                  background: selectedDate === day.dateStr ? 'var(--surface)' : 'var(--bg)',
                }}
                onClick={() => onSelectDate(day.dateStr)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ minWidth: 58 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>
                      {day.monthNum}/{day.dayNum}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>周{day.weekday}</div>
                  </div>
                  <div>
                    {day.logs.length > 0 ? (
                      <>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{day.logs[0].outfitTitle}</div>
                        <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                          {day.logs[0].weatherLabel} · {day.logs[0].mood || '轻松自在'}
                          {day.logs.length > 1 ? `（共 ${day.logs.length} 条）` : ''}
                        </div>
                      </>
                    ) : (
                      <span style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>未规划穿搭</span>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {(day.logs[0]?.itemIds || []).slice(0, 5).map((id) => {
                    const it = itemMap[id];
                    return it ? (
                      <div
                        key={id}
                        style={{
                          width: 38,
                          height: 44,
                          borderRadius: 8,
                          background: 'var(--surface)',
                          border: '1px solid var(--border)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: 2,
                          overflow: 'hidden',
                        }}
                        title={it.name}
                      >
                        <GarmentIllustration
                          silhouette={it.silhouette}
                          colorHex={it.colorHex}
                          imageUrl={it.imageUrl}
                          alt={it.name}
                        />
                      </div>
                    ) : null;
                  })}
                </div>
              </button>
            ))}
          </div>
        )}

        {cloudOutfits.length > 0 && (
          <div className="insight-card" style={{ marginTop: 20 }}>
            <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>我的收藏搭配 ({cloudOutfits.length})</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {cloudOutfits.map((o) => (
                <div
                  key={o.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    background: 'var(--bg)',
                    borderRadius: 12,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{o.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                      {OCCASION_LABELS[o.occasion] || o.occasion} · {STYLE_LABELS[o.styleTag] || o.styleTag} · 匹配 {o.score}%
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => onLogOutfit({ date: selectedDate, title: o.title, itemIds: o.itemIds })}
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
          {selectedDayLogs.length ? `已有 ${selectedDayLogs.length} 条记录，支持编辑或删除。` : '这一天还没有穿搭记录，可立即添加。'}
        </p>

        {selectedDayLogs.map((log) => (
          <div key={log.id} style={{ background: 'var(--bg)', borderRadius: 14, padding: 14, marginBottom: 14 }}>
            {editingId === log.id ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <input
                  className="form-input"
                  value={editForm.outfitTitle}
                  maxLength={80}
                  onChange={(e) => setEditForm({ ...editForm, outfitTitle: e.target.value })}
                  placeholder="搭配标题"
                />
                <div style={{ display: 'flex', gap: 8 }}>
                  <select
                    className="form-select"
                    style={{ flex: 1 }}
                    value={editForm.occasion}
                    onChange={(e) => setEditForm({ ...editForm, occasion: e.target.value })}
                  >
                    {Object.entries(OCCASION_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                  <select
                    className="form-select"
                    style={{ flex: 1 }}
                    value={editForm.mood}
                    onChange={(e) => setEditForm({ ...editForm, mood: e.target.value })}
                  >
                    {MOODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  rows={2}
                  maxLength={300}
                  className="form-textarea"
                  value={editForm.notes}
                  onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                  placeholder="备注"
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                  <button type="button" className="btn-ghost" onClick={() => setEditingId(null)}>
                    <X size={13} />
                    取消
                  </button>
                  <button type="button" className="btn-primary" style={{ padding: '6px 14px', fontSize: 12.5 }} onClick={() => saveEdit(log)}>
                    <Check size={13} />
                    保存
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14.5 }}>{log.outfitTitle}</div>
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>
                      {log.weatherLabel} · 心情：{log.mood || '轻松自在'}
                    </div>
                  </div>
                  {!log.isDemo && (
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        type="button"
                        className="btn-ghost"
                        style={{ padding: '4px 8px' }}
                        aria-label="编辑记录"
                        onClick={() => startEdit(log)}
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        className="btn-ghost"
                        style={{ padding: '4px 8px', color: 'var(--danger)' }}
                        aria-label="删除记录"
                        onClick={() => onDeleteLog(log)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  )}
                </div>
                {log.itemIds && log.itemIds.length > 0 && (
                  <div
                    className="outfit-items-strip"
                    style={{
                      marginTop: 10,
                      padding: 8,
                      gridTemplateColumns: 'repeat(auto-fill, minmax(60px, 1fr))',
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    {log.itemIds.map((id) => {
                      const it = itemMap[id];
                      if (!it) return null;
                      return (
                        <div key={id} className="outfit-mini-item" title={it.name}>
                          <div className="outfit-mini-box" style={{ height: 60, background: 'var(--bg)' }}>
                            <GarmentIllustration
                              silhouette={it.silhouette}
                              colorHex={it.colorHex}
                              imageUrl={it.imageUrl}
                              alt={it.name}
                            />
                          </div>
                          <span className="outfit-mini-name" style={{ maxWidth: 62 }}>
                            {it.colorName}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
                {log.notes && <p style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 8 }}>{log.notes}</p>}
              </>
            )}
          </div>
        ))}

        <div className="form-field" style={{ marginTop: 14 }}>
          <label htmlFor="log-mood">今日心情</label>
          <select id="log-mood" className="form-select" value={logMood} onChange={(e) => onLogMoodChange(e.target.value)}>
            {MOODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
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
            onChange={(e) => onLogNoteChange(e.target.value)}
          />
        </div>

        <button
          type="button"
          className="btn-primary"
          style={{ width: '100%', marginTop: 14 }}
          onClick={() =>
            onLogOutfit({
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
  );
}
