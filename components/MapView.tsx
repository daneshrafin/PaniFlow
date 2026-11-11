'use client';

import {useEffect, useRef, useState, useMemo} from 'react';
import {reportKindLabel, type ReportKind} from '@/lib/reportKinds';
import {usePreferences, t} from '@/lib/preferences';
import type {Incident} from '@/lib/store';
import {displayText} from './displayText';

type LeafletMap = {
  setView: (coords: [number, number], zoom: number) => LeafletMap;
  remove: () => void;
  fitBounds: (bounds: [number, number][], options?: object) => LeafletMap;
  getZoom: () => number;
  on: (event: string, fn: () => void) => LeafletMap;
  off: (event: string, fn: () => void) => LeafletMap;
};

type Leaflet = {
  map: (el: HTMLElement) => LeafletMap;
  tileLayer: (url: string, options: object) => {addTo: (map: LeafletMap) => void};
  divIcon: (options: object) => object;
  marker: (coords: [number, number], options: object) => {
    addTo: (map: LeafletMap) => {
      bindPopup: (html: string, options?: object) => any;
      on: (event: string, fn: () => void) => any;
      remove: () => void;
    };
  };
};

declare global {
  interface Window {
    L?: Leaflet;
  }
}

let scriptPromise: Promise<void> | null = null;
function loadLeaflet() {
  if (window.L) return Promise.resolve();
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve, reject) => {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = '/vendor/leaflet/leaflet.css';
    document.head.appendChild(css);
    const script = document.createElement('script');
    script.src = '/vendor/leaflet/leaflet.js';
    script.onload = () => resolve();
    script.onerror = () => reject(Error('Map library unavailable'));
    document.head.appendChild(script);
  });
  return scriptPromise;
}

const escapeHtml = (s: string) =>
  String(s || '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c] || c));

// Category SVG icon paths (for map marker pins via Leaflet divIcon)
const categorySvgs: Record<string, string> = {
  broken_pump:
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>',
  shortage:
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/></svg>',
  suspected_contamination:
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2v7.31L4.67 18.28A2 2 0 0 0 6.38 21h11.24a2 2 0 0 0 1.71-2.72L14 9.31V2"/><line x1="8.5" y1="2" x2="15.5" y2="2"/><line x1="14" y1="9" x2="10" y2="9"/></svg>',
  sanitation_hygiene:
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 11V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v0"/><path d="M14 10V4a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v2"/><path d="M10 10.5V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg>',
  other:
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>'
};

export interface MapViewProps {
  reports: Incident[];
  allReports?: Incident[];
  totalCount?: number;
  activeStatus?: string;
  onFilterStatus?: (status: string) => void;
  activeKind?: string;
  onFilterKind?: (kind: string) => void;
  searchQuery?: string;
}

export default function MapView({
  reports,
  allReports,
  totalCount,
  activeStatus = 'all',
  onFilterStatus,
  activeKind = 'all',
  onFilterKind,
  searchQuery = ''
}: MapViewProps) {
  const {lang} = usePreferences();
  const tr = (en: string, bn: string) => t(lang, en, bn);

  const node = useRef<HTMLDivElement>(null);
  const instance = useRef<LeafletMap | null>(null);
  const activeMarkers = useRef<any[]>([]);
  const [error, setError] = useState(false);
  const [legendOpen, setLegendOpen] = useState(false);
  const [panelCollapsed, setPanelCollapsed] = useState(false);

  // Auto-collapse panel on mobile screens (<=640px) on initial load
  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth <= 640) {
      setPanelCollapsed(true);
    }
  }, []);

  // Source dataset for panel calculations: full reports (2,343) or passed reports
  const sourceReports = allReports && allReports.length > 0 ? allReports : reports;

  const matchesSearch = (r: Incident) => {
    if (!searchQuery || !searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();
    return `${r.id} ${r.area} ${r.title} ${r.kind} ${reportKindLabel(r.kind, 'en')} ${reportKindLabel(r.kind, 'bn')}`
      .toLowerCase()
      .includes(q);
  };

  // Live status counts (as if status filter were cleared, keeping active kind & search filters)
  const statusCounts = useMemo(() => {
    const counts = {pending: 0, verified: 0, assigned: 0, resolved: 0, rejected: 0};
    for (const r of sourceReports) {
      if (activeKind !== 'all' && r.kind !== activeKind) continue;
      if (!matchesSearch(r)) continue;
      if (r.status in counts) {
        counts[r.status as keyof typeof counts]++;
      }
    }
    return counts;
  }, [sourceReports, activeKind, searchQuery]);

  // Live category type counts (as if kind filter were cleared, keeping active status & search filters)
  const typeCounts = useMemo(() => {
    const counts = {
      broken_pump: 0,
      shortage: 0,
      suspected_contamination: 0,
      sanitation_hygiene: 0,
      other: 0
    };
    for (const r of sourceReports) {
      if (activeStatus !== 'all' && r.status !== activeStatus) continue;
      if (!matchesSearch(r)) continue;
      if (r.kind in counts) {
        counts[r.kind as keyof typeof counts]++;
      } else {
        counts.other++;
      }
    }
    return counts;
  }, [sourceReports, activeStatus, searchQuery]);

  // Total status count across the 4 primary statuses (proportional bar denominator)
  const totalStatusCount = useMemo(() => {
    return statusCounts.pending + statusCounts.verified + statusCounts.assigned + statusCounts.resolved;
  }, [statusCounts]);

  useEffect(() => {
    let alive = true;

    loadLeaflet()
      .then(() => {
        if (!alive || !node.current || !window.L) return;
        instance.current?.remove();
        const L = window.L;

        // Initial view centered on coastal Bangladesh
        const map = L.map(node.current).setView([22.8, 90.2], 8);
        instance.current = map;

        // OpenStreetMap Tile Layer
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 18,
          attribution: '© OpenStreetMap contributors'
        }).addTo(map);

        const validReports = reports.filter(r => Number.isFinite(r.lat) && Number.isFinite(r.lng));

        // Initial bounds fitting
        if (validReports.length === 1) {
          map.setView([validReports[0].lat, validReports[0].lng], 11);
        } else if (validReports.length > 1) {
          const lats = validReports.map(r => r.lat);
          const lngs = validReports.map(r => r.lng);
          const minLat = Math.min(...lats);
          const maxLat = Math.max(...lats);
          const minLng = Math.min(...lngs);
          const maxLng = Math.max(...lngs);
          map.fitBounds(
            [
              [minLat, minLng],
              [maxLat, maxLng]
            ],
            {padding: [40, 40], maxZoom: 10}
          );
        }

        // Render markers based on current map zoom (without refitting bounds)
        function renderMarkers() {
          if (!instance.current) return;

          // Clear previous markers
          activeMarkers.current.forEach(m => {
            try {
              m.remove();
            } catch {}
          });
          activeMarkers.current = [];

          const currentZoom = instance.current.getZoom();

          // Cluster ONLY when zoom <= 9 and markers are dense (> 20)
          if (currentZoom <= 9 && validReports.length > 20) {
            const step = currentZoom <= 7 ? 0.35 : currentZoom === 8 ? 0.2 : 0.1;
            const clusters: Record<string, {latSum: number; lngSum: number; count: number; items: Incident[]}> = {};

            for (const r of validReports) {
              const gx = Math.floor(r.lat / step);
              const gy = Math.floor(r.lng / step);
              const key = `${gx}_${gy}`;
              if (!clusters[key]) {
                clusters[key] = {latSum: 0, lngSum: 0, count: 0, items: []};
              }
              clusters[key].latSum += r.lat;
              clusters[key].lngSum += r.lng;
              clusters[key].count += 1;
              clusters[key].items.push(r);
            }

            for (const key in clusters) {
              const c = clusters[key];
              const cLat = c.latSum / c.count;
              const cLng = c.lngSum / c.count;

              if (c.count === 1) {
                renderSingleMarker(c.items[0], 0);
              } else {
                const clusterIcon = L.divIcon({
                  className: '',
                  html: `<div class="map-cluster-pin" role="button" aria-label="${c.count} clustered reports"><span>${c.count}</span></div>`,
                  iconSize: [38, 38],
                  iconAnchor: [19, 19]
                });

                const m = L.marker([cLat, cLng], {icon: clusterIcon}).addTo(map);
                activeMarkers.current.push(m);

                // Clicking a cluster zooms in to reveal inner pins
                m.on('click', () => {
                  map.setView([cLat, cLng], Math.min(currentZoom + 2, 13));
                });
              }
            }
          } else {
            // At zoom > 9, split into individual pins
            // Handle overlapping pins by adding slight visual offset when identical
            const coordCounts: Record<string, number> = {};
            validReports.forEach(r => {
              const coordKey = `${r.lat.toFixed(4)}_${r.lng.toFixed(4)}`;
              const offsetIndex = coordCounts[coordKey] || 0;
              coordCounts[coordKey] = offsetIndex + 1;
              renderSingleMarker(r, offsetIndex);
            });
          }
        }

        function renderSingleMarker(r: Incident, offsetIndex = 0) {
          const categorySvg = categorySvgs[r.kind] || categorySvgs.other;
          const isPending = r.status === 'pending';
          const isRejected = r.status === 'rejected';

          // Small spiral jitter if multiple markers share exact coordinates at high zoom
          let lat = r.lat;
          let lng = r.lng;
          if (offsetIndex > 0) {
            const angle = offsetIndex * 1.25;
            const dist = 0.00035 * Math.sqrt(offsetIndex);
            lat += Math.sin(angle) * dist;
            lng += Math.cos(angle) * dist;
          }

          const pinHtml = `
            <div class="map-status-pin status-${r.status} ${isPending ? 'is-pending' : ''} ${isRejected ? 'is-rejected' : ''}" role="button" aria-label="${escapeHtml(r.status)}: ${escapeHtml(r.title)}">
              ${categorySvg}
              ${isRejected ? '<span class="strike-line"></span>' : ''}
            </div>
          `;

          const icon = L.divIcon({
            className: '',
            html: pinHtml,
            iconSize: [32, 32],
            iconAnchor: [16, 16]
          });

          const cleanTitle = displayText(r.title);
          const cleanId = displayText(r.id);
          const kindLabel = reportKindLabel(r.kind, lang);
          const dateStr = r.createdAt ? new Date(r.createdAt).toLocaleDateString() : 'Recent';
          const assignedTeam = r.assignedTo || tr('Unassigned', 'দায়িত্বপ্রাপ্ত দল নেই');

          const isSms = Boolean(
            r.title?.startsWith('SMS · ') ||
            r.description?.includes('[SOURCE: SMS]') ||
            r.description?.includes('Location is approximate')
          );
          const smsBadgeHtml = isSms ? `
            <div class="popup-sms-note" style="margin: 6px 0; font-size: 11px; padding: 5px 8px; background: var(--surface-2); border-left: 2px solid var(--accent); color: var(--muted); border-radius: 4px;">
              <strong>SMS · </strong>${escapeHtml(tr('Location is approximate (area centre). No verified GPS.', 'অবস্থানটি আনুমানিক (এলাকার কেন্দ্র)। কোনো যাচাইকৃত জিপিএস নেই।'))}
            </div>
          ` : '';

          const popupContent = `
            <div class="map-popup-card">
              <div class="popup-head">
                <span class="status status-${escapeHtml(r.status)}">${escapeHtml(r.status)}</span>
                <span class="popup-id">${escapeHtml(cleanId)}</span>
              </div>
              <h4 class="popup-title">${escapeHtml(cleanTitle)}</h4>
              <p class="popup-area" style="margin: 4px 0; font-size: 12px; color: var(--muted);">📍 ${escapeHtml(r.area)}</p>
              ${smsBadgeHtml}<p class="popup-meta" style="margin: 4px 0; font-size: 12px;"><strong>${escapeHtml(kindLabel)}</strong> · ${(r.peopleAffected || 0).toLocaleString()} people affected</p>
              <div style="font-size: 11px; color: var(--muted); margin: 6px 0;">
                <div>📅 ${escapeHtml(dateStr)}</div>
                <div>👥 Team: <b>${escapeHtml(assignedTeam)}</b></div>
              </div>
              <div class="popup-links" style="display: flex; gap: 12px; margin-top: 8px; font-size: 12px;">
                <a href="/track?id=${encodeURIComponent(r.id)}" class="map-popup-link" style="color: var(--accent); font-weight: 600;">${tr('Track report', 'রিপোর্ট ট্র্যাক করুন')} →</a>
                <a href="/cases?q=${encodeURIComponent(r.id)}" class="map-popup-link" style="color: var(--accent); font-weight: 600;">${tr('Open in cases', 'কেস দেখুন')} →</a>
              </div>
            </div>
          `;

          const marker = L.marker([lat, lng], {icon}).addTo(map);
          activeMarkers.current.push(marker);
          marker.bindPopup(popupContent, {maxWidth: 290, className: 'map-custom-popup'});

          marker.on('click', () => {
            const row = document.getElementById('report-row-' + r.id);
            if (row) {
              row.scrollIntoView({behavior: 'smooth', block: 'nearest'});
              row.classList.add('highlighted-row');
              setTimeout(() => row.classList.remove('highlighted-row'), 2400);
            }
          });
        }

        map.on('zoomend', renderMarkers);
        map.on('moveend', renderMarkers);

        renderMarkers();
      })
      .catch(() => {
        if (alive) setError(true);
      });

    return () => {
      alive = false;
      instance.current?.remove();
      instance.current = null;
    };
  }, [reports, lang]);

  return (
    <div className="map-shell">
      <div ref={node} className="leaflet-map" aria-label="Interactive map with status and category markers" />

      {error && (
        <div className="map-fallback">
          <b>{tr('Map tiles could not load.', 'মানচিত্র লোড করা যায়নি।')}</b>
          <p>
            {tr(
              'Internet access is required for the OpenStreetMap background. Reports remain fully available in the list below.',
              'ওপেনস্ট্রিটম্যাপ ব্যাকগ্রাউন্ডের জন্য ইন্টারনেট প্রয়োজন। নিচের তালিকায় সব রিপোর্ট পাওয়া যাবে।'
            )}
          </p>
        </div>
      )}

      {/* On-Map Status Panel (Bottom-Left & Mobile Sheet) */}
      {(totalCount ?? reports.length) > 0 && (
        <aside className="map-status-overlay" aria-label={tr('Map report status', 'মানচিত্রের রিপোর্টের অবস্থা')}>
          {panelCollapsed ? (
            <button
              type="button"
              className="map-status-collapsed-btn"
              onClick={() => setPanelCollapsed(false)}
              aria-label={tr('Expand report status panel', 'রিপোর্টের অবস্থা প্যানেল খুলুন')}
            >
              <span>📍 {tr('Report status', 'রিপোর্টের অবস্থা')} ({(totalCount ?? sourceReports.length).toLocaleString()})</span>
              <span aria-hidden="true">↗</span>
            </button>
          ) : (
            <div className="map-status-panel">
              <div className="map-status-header">
                <div className="map-status-title-group">
                  <span className="map-status-title">{tr('Report status', 'রিপোর্টের অবস্থা')}</span>
                  <span className="map-status-count">({(totalCount ?? sourceReports.length).toLocaleString()})</span>
                </div>
                <button
                  type="button"
                  className="map-status-collapse-btn"
                  onClick={() => setPanelCollapsed(true)}
                  aria-label={tr('Collapse panel', 'প্যানেল সংকুচিত করুন')}
                  title={tr('Collapse', 'সংকুচিত করুন')}
                >
                  –
                </button>
              </div>

              {/* 4 Status Rows with Dots, Counts, and Proportional Bars */}
              <div className="map-status-rows" role="group" aria-label={tr('Filter by status', 'অবস্থা অনুযায়ী ফিল্টার')}>
                {[
                  {key: 'pending', en: 'Pending', bn: 'অপেক্ষমাণ', count: statusCounts.pending},
                  {key: 'verified', en: 'Verified', bn: 'যাচাইকৃত', count: statusCounts.verified},
                  {key: 'assigned', en: 'Assigned', bn: 'দায়িত্বপ্রাপ্ত', count: statusCounts.assigned},
                  {key: 'resolved', en: 'Resolved', bn: 'সমাধানকৃত', count: statusCounts.resolved}
                ].map(row => {
                  const maxCount = Math.max(1, totalStatusCount);
                  const pct = Math.round((row.count / maxCount) * 100);
                  const isActive = activeStatus === row.key;
                  return (
                    <button
                      key={row.key}
                      type="button"
                      className={'map-status-row ' + (isActive ? 'active' : '')}
                      onClick={() => onFilterStatus && onFilterStatus(activeStatus === row.key ? 'all' : row.key)}
                      aria-pressed={isActive}
                    >
                      <div className="map-status-row-info">
                        <span className={'map-status-dot ' + row.key} aria-hidden="true" />
                        <span className="map-status-name">{tr(row.en, row.bn)}</span>
                        <span className="map-status-num">{row.count.toLocaleString()}</span>
                      </div>
                      <div className="map-status-bar-track" aria-hidden="true">
                        <div className={'map-status-bar-fill ' + row.key} style={{width: pct + '%'}} />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* 5 Problem Type Chips with live counts */}
              <div className="map-type-chips" role="group" aria-label={tr('Filter by issue category', 'সমস্যার ধরন অনুযায়ী ফিল্টার')}>
                {[
                  {key: 'broken_pump', en: 'Repair', bn: 'মেরামত', count: typeCounts.broken_pump},
                  {key: 'shortage', en: 'Delivery', bn: 'সরবরাহ', count: typeCounts.shortage},
                  {key: 'suspected_contamination', en: 'Quality', bn: 'পানির মান', count: typeCounts.suspected_contamination},
                  {key: 'sanitation_hygiene', en: 'Sanitation', bn: 'স্যানিটেশন', count: typeCounts.sanitation_hygiene},
                  {key: 'other', en: 'Other', bn: 'অন্যান্য', count: typeCounts.other}
                ].map(chip => {
                  const isActive = activeKind === chip.key;
                  return (
                    <button
                      key={chip.key}
                      type="button"
                      className={'map-type-chip ' + (isActive ? 'active' : '')}
                      onClick={() => onFilterKind && onFilterKind(activeKind === chip.key ? 'all' : chip.key)}
                      aria-pressed={isActive}
                    >
                      <span>{tr(chip.en, chip.bn)}</span>
                      <b>{chip.count.toLocaleString()}</b>
                    </button>
                  );
                })}
              </div>

              {/* Marker Cap & Demonstration Label */}
              <div className="map-status-footer">
                <span className="map-cap-line">
                  {tr(
                    'Showing ' + reports.length + ' of ' + (totalCount ?? reports.length).toLocaleString() + ' markers',
                    reports.length + 'টি মার্কার দেখাচ্ছে (মোট ' + (totalCount ?? reports.length).toLocaleString() + 'টি)'
                  )}
                </span>
                <span className="map-synthetic-label">
                  {tr('Synthetic dataset · Demonstration only', 'সিন্থেটিক ডেটাসেট · শুধু প্রদর্শনের জন্য')}
                </span>
              </div>
            </div>
          )}
        </aside>
      )}
    </div>
  );
}
