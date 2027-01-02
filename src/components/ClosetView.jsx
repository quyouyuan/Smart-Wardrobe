import React, { useState } from 'react';
import { DoorOpen, DoorClosed, Lightbulb, Sparkles, Plus, ChevronDown, ChevronUp } from 'lucide-react';
import { GarmentIllustration } from './GarmentIllustration.jsx';
import { formatPrice } from '../i18n/translations.js';

const CLOSET_THEMES = [
  { id: 'walnut', swatch: '#563e2c' },
  { id: 'oak', swatch: '#b79066' },
  { id: 'cream', swatch: '#ebe4d8' },
];

function HangerHook() {
  return (
    <svg viewBox="0 0 120 34" className="closet-hanger-svg" aria-hidden="true">
      <path
        d="M60 12 C60 4, 67 2, 67 7 C67 10, 62 11, 60 14 L60 18"
        fill="none"
        stroke="#C9A25E"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M14 31 Q60 12 106 31"
        fill="none"
        stroke="#7D5B3E"
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      <path
        d="M18 30 Q60 14 102 30"
        fill="none"
        stroke="#A47D59"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}

function TrouserClip() {
  return (
    <svg viewBox="0 0 100 22" className="closet-clip-svg" aria-hidden="true">
      <line x1="12" y1="8" x2="88" y2="8" stroke="#C9A25E" strokeWidth="3.2" strokeLinecap="round" />
      <rect x="22" y="6" width="8" height="12" rx="2" fill="#5D442F" />
      <rect x="70" y="6" width="8" height="12" rx="2" fill="#5D442F" />
    </svg>
  );
}

export function ClosetView({
  items,
  allItems = [],
  currency = 'CNY',
  locale = 'zh-CN',
  t,
  onSelectItem,
  onTryOnItem,
  onAddItem,
}) {
  const [doorsOpen, setDoorsOpen] = useState(true);
  const [lightsOn, setLightsOn] = useState(true);
  const [theme, setTheme] = useState('walnut'); // 'walnut' | 'oak' | 'cream'
  const [openDrawer, setOpenDrawer] = useState(null); // null | 'knits' | 'accessories' | 'archived'

  const tc = t.closet;
  const sourceAll = allItems.length > 0 ? allItems : items;

  const longGarments = items.filter((i) => i.category === 'outerwear' || i.category === 'dress');
  const topGarments = items.filter((i) => i.category === 'top');
  const bottomGarments = items.filter((i) => i.category === 'bottom');
  const shoeItems = items.filter((i) => i.category === 'shoes');
  const accessoryItems = items.filter((i) => i.category === 'accessory');

  const drawerDefs = [
    {
      id: 'knits',
      label: tc.drawerKnits,
      items: sourceAll.filter((i) => !i.archived && i.category === 'top'),
    },
    {
      id: 'accessories',
      label: tc.drawerAccessories,
      items: sourceAll.filter((i) => !i.archived && (i.category === 'accessory' || i.category === 'shoes')),
    },
    {
      id: 'archived',
      label: tc.drawerArchived,
      items: sourceAll.filter((i) => Boolean(i.archived)),
    },
  ];

  const activeDrawerObj = drawerDefs.find((d) => d.id === openDrawer) || null;

  const renderGarmentPiece = (item, variant = 'hanging') => (
    <div
      key={item.id}
      className={`closet-piece closet-piece--${variant} ${item.archived ? 'is-archived' : ''}`}
      onClick={() => onSelectItem(item)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelectItem(item);
        }
      }}
      title={`${item.name} · ${item.colorName}`}
    >
      {variant === 'hanging' && <HangerHook />}
      {variant === 'bottom' && <TrouserClip />}

      <div className="closet-piece-visual">
        <GarmentIllustration
          silhouette={item.silhouette}
          colorHex={item.colorHex}
          imageUrl={item.imageUrl}
          alt={item.name}
          hideShadow={variant === 'hanging' || variant === 'bottom'}
          className="closet-garment-svg"
        />
      </div>

      <div className="closet-piece-tag">
        <span className="color-dot" style={{ background: item.colorHex, width: 7, height: 7 }} />
        <span className="closet-piece-name">{item.name}</span>
      </div>

      <div className="closet-piece-hover-bar">
        <span className="closet-piece-price">{formatPrice(item.price || 0, currency)}</span>
        <button
          type="button"
          className="closet-tryon-mini"
          onClick={(e) => {
            e.stopPropagation();
            onTryOnItem(item);
          }}
        >
          <Sparkles size={11} />
          {tc.quickTryOn}
        </button>
      </div>
    </div>
  );

  const renderEmptyBay = (hint) => (
    <button type="button" className="closet-empty-bay" onClick={onAddItem}>
      <Plus size={16} />
      <span>{hint}</span>
    </button>
  );

  return (
    <div
      className={`closet-cabinet closet-theme--${theme} ${lightsOn ? 'lights-on' : 'lights-off'} ${doorsOpen ? 'is-open' : 'is-closed'}`}
    >
      {/* Top Crown Header */}
      <div className="closet-crown">
        <div className="closet-crown-brand">
          <span className="closet-brass-plaque">{tc.plaque}</span>
          <span className="closet-crown-count">{tc.itemCount(items.length)}</span>
        </div>

        <div className="closet-crown-controls">
          {/* 3 Cabinet Wood Finishes */}
          <div className="closet-theme-picker" role="group" aria-label="Closet wood finish">
            {CLOSET_THEMES.map((th) => (
              <button
                key={th.id}
                type="button"
                id={`btn-closet-theme-${th.id}`}
                className={`closet-theme-btn ${theme === th.id ? 'active' : ''}`}
                onClick={() => setTheme(th.id)}
              >
                <span className="closet-theme-dot" style={{ background: th.swatch }} />
                <span>{tc.themes?.[th.id] || th.id}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            id="btn-closet-light"
            className={`closet-ctrl-btn ${lightsOn ? 'active' : ''}`}
            onClick={() => setLightsOn((v) => !v)}
          >
            <Lightbulb size={13} />
            <span>{lightsOn ? tc.lightOn : tc.lightOff}</span>
          </button>
          <button
            type="button"
            id="btn-closet-door"
            className="closet-ctrl-btn"
            onClick={() => setDoorsOpen((v) => !v)}
          >
            {doorsOpen ? <DoorClosed size={13} /> : <DoorOpen size={13} />}
            <span>{doorsOpen ? tc.closeDoors : tc.openDoors}</span>
          </button>
        </div>
      </div>

      {/* Main Cabinet Stage with 3D Animated Double Doors */}
      <div className="closet-viewport">
        <div className="closet-interior">
          <div className="closet-row closet-row--upper">
            <div className="closet-bay closet-bay--long">
              <div className="closet-led-strip" />
              <div className="closet-bay-label">{tc.zoneOuterwear}</div>
              <div className="closet-rail" />
              <div className="closet-rail-items">
                {longGarments.length > 0
                  ? longGarments.map((item) => renderGarmentPiece(item, 'hanging'))
                  : renderEmptyBay(tc.emptyBay)}
              </div>
            </div>

            <div className="closet-bay closet-bay--tops">
              <div className="closet-led-strip" />
              <div className="closet-bay-label">{tc.zoneTops}</div>
              <div className="closet-rail" />
              <div className="closet-rail-items">
                {topGarments.length > 0
                  ? topGarments.map((item) => renderGarmentPiece(item, 'hanging'))
                  : renderEmptyBay(tc.emptyBay)}
              </div>
            </div>
          </div>

          <div className="closet-row closet-row--lower">
            <div className="closet-bay closet-bay--bottoms">
              <div className="closet-led-strip" />
              <div className="closet-bay-label">{tc.zoneBottoms}</div>
              <div className="closet-rail closet-rail--trouser" />
              <div className="closet-rail-items">
                {bottomGarments.length > 0
                  ? bottomGarments.map((item) => renderGarmentPiece(item, 'bottom'))
                  : renderEmptyBay(tc.emptyBay)}
              </div>
            </div>

            <div className="closet-bay closet-bay--shelves">
              <div className="closet-shelf-block">
                <div className="closet-led-strip" />
                <div className="closet-bay-label">{tc.zoneShoes}</div>
                <div className="closet-shelf-items">
                  {shoeItems.length > 0
                    ? shoeItems.map((item) => renderGarmentPiece(item, 'shelf'))
                    : renderEmptyBay(tc.emptyBay)}
                </div>
                <div className="closet-wood-plank" />
              </div>

              <div className="closet-shelf-block">
                <div className="closet-led-strip" />
                <div className="closet-bay-label">{tc.zoneAccessories}</div>
                <div className="closet-shelf-items">
                  {accessoryItems.length > 0
                    ? accessoryItems.map((item) => renderGarmentPiece(item, 'shelf'))
                    : renderEmptyBay(tc.emptyBay)}
                </div>
                <div className="closet-wood-plank" />
              </div>
            </div>
          </div>
        </div>

        {/* 3D Animated Fluted Double Doors */}
        <div
          className={`closet-doors-overlay ${doorsOpen ? 'open' : 'closed'}`}
          onClick={() => {
            if (!doorsOpen) setDoorsOpen(true);
          }}
          aria-hidden={doorsOpen}
        >
          <div className="closet-door closet-door--left">
            <div className="closet-door-fluting" />
            <div className="closet-door-handle closet-door-handle--left" />
          </div>
          <div className="closet-door closet-door--right">
            <div className="closet-door-fluting" />
            <div className="closet-door-handle closet-door-handle--right" />
          </div>
          {!doorsOpen && (
            <button
              type="button"
              className="closet-door-cta"
              onClick={(e) => {
                e.stopPropagation();
                setDoorsOpen(true);
              }}
            >
              <DoorOpen size={16} />
              <span>{tc.tapToOpen}</span>
            </button>
          )}
        </div>
      </div>

      {/* Interactive Pull-Out Bottom Drawers */}
      <div className="closet-drawers">
        {drawerDefs.map((dr) => {
          const isOpen = openDrawer === dr.id;
          return (
            <button
              key={dr.id}
              type="button"
              id={`btn-closet-drawer-${dr.id}`}
              className={`closet-drawer ${isOpen ? 'is-pulled' : ''}`}
              onClick={() => setOpenDrawer((prev) => (prev === dr.id ? null : dr.id))}
            >
              <span className="closet-drawer-pull" />
              <span className="closet-drawer-tag">
                {dr.label} ({dr.items.length})
                {isOpen ? (
                  <ChevronUp size={12} style={{ marginLeft: 4, verticalAlign: '-2px' }} />
                ) : (
                  <ChevronDown size={12} style={{ marginLeft: 4, verticalAlign: '-2px' }} />
                )}
              </span>
            </button>
          );
        })}
      </div>

      {activeDrawerObj && (
        <div className="closet-drawer-tray" role="region" aria-label={activeDrawerObj.label}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <span className="closet-bay-label" style={{ marginBottom: 0 }}>
              {activeDrawerObj.label} · {activeDrawerObj.items.length}
            </span>
            <button
              type="button"
              className="btn-ghost"
              style={{ padding: '3px 10px', fontSize: 11.5 }}
              onClick={() => setOpenDrawer(null)}
            >
              {tc.closeDrawer}
            </button>
          </div>
          {activeDrawerObj.items.length === 0 ? (
            <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', padding: '12px 4px' }}>
              {tc.emptyDrawer}
            </div>
          ) : (
            <div className="closet-drawer-items">
              {activeDrawerObj.items.map((item) => renderGarmentPiece(item, 'shelf'))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
