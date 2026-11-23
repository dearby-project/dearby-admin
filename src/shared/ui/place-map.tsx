'use client';

import { useEffect, useRef } from 'react';
import type { Map as LeafletMap, Marker, TileLayer } from 'leaflet';
import 'leaflet/dist/leaflet.css';

// 장소 지도 미리보기(Leaflet). 브라우저에서만 돌아서 부르는 쪽이 next/dynamic(ssr: false)으로 가져온다.
// 타일은 브이월드 Base(NEXT_PUBLIC_VWORLD_KEY가 있을 때, 화면에 보여 주는 데만 쓴다), 없거나 오류가 나면 OpenStreetMap이다.
// 브이월드 키는 발급할 때 등록한 도메인에서만 동작한다

const VWORLD_KEY = process.env.NEXT_PUBLIC_VWORLD_KEY?.trim() ?? '';
const OSM_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const OSM_CREDIT =
  '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap 기여자</a>';
const VWORLD_CREDIT =
  '© <a href="https://www.vworld.kr" target="_blank" rel="noopener noreferrer">VWorld(국토교통부)</a>';

/** 핀이 없을 때 보이는 한국 전체 */
const KOREA: [number, number] = [36.4, 127.8];
const KOREA_ZOOM = 6;
const PIN_ZOOM = 16;
/** 브이월드 타일이 이만큼 오류를 내고 하나도 못 받으면 OSM으로 바꾼다 */
const VWORLD_FAIL_LIMIT = 3;

// 기본 마커 이미지는 번들러에서 경로가 깨져서 쓰지 않고, 디자인 시스템 청록(--primary)의 SVG 핀을 그린다
const PIN_HTML = `<svg width="32" height="40" viewBox="0 0 32 40" aria-hidden="true" style="display:block;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.3))"><path d="M16 1C8.3 1 2 7.2 2 14.9 2 25 16 39 16 39s14-14 14-24.1C30 7.2 23.7 1 16 1z" style="fill:var(--primary);stroke:var(--primary-foreground);stroke-width:2"/><circle cx="16" cy="15" r="5" style="fill:var(--primary-foreground)"/></svg>`;

export type PlaceMapProps = {
  lat: number | null;
  lng: number | null;
  /** 지도를 누르거나 핀을 끌어 놓은 자리 */
  onPick: (lat: number, lng: number) => void;
  /** 화면 읽기용 이름 */
  label: string;
  className?: string;
};

export default function PlaceMap({
  lat,
  lng,
  onPick,
  label,
  className,
}: PlaceMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const api = useRef<{
    sync: (lat: number | null, lng: number | null) => void;
  } | null>(null);
  const latest = useRef({ lat, lng, onPick });
  useEffect(() => {
    latest.current = { lat, lng, onPick };
  });

  useEffect(() => {
    const node = container.current;
    if (!node) return;
    let disposed = false;
    let map: LeafletMap | undefined;
    let observer: ResizeObserver | undefined;
    void import('leaflet').then((L) => {
      if (disposed) return;
      map = L.map(node, {
        center: KOREA,
        zoom: KOREA_ZOOM,
        zoomControl: true,
        attributionControl: true,
        // 시트 안에서 휠로 지도만 확대되어 스크롤이 막히지 않게, 지도를 한 번 누른 뒤에만 휠 확대
        scrollWheelZoom: false,
      });
      map.attributionControl.setPrefix(false);
      map.on('focus', () => map?.scrollWheelZoom.enable());
      map.on('blur', () => map?.scrollWheelZoom.disable());

      const osm = (): TileLayer =>
        L.tileLayer(OSM_URL, { maxZoom: 19, attribution: OSM_CREDIT });
      let layer: TileLayer;
      if (VWORLD_KEY) {
        // 장소 좌표가 OSM에서 온 것일 수 있어 출처 줄에는 OSM을 늘 함께 적는다
        layer = L.tileLayer(
          `https://api.vworld.kr/req/wmts/1.0.0/${VWORLD_KEY}/Base/{z}/{y}/{x}.png`,
          {
            maxZoom: 19,
            attribution: `${VWORLD_CREDIT} · ${OSM_CREDIT}`,
          },
        );
        let failed = 0;
        let loaded = false;
        layer.on('tileload', () => {
          loaded = true;
        });
        layer.on('tileerror', () => {
          failed += 1;
          if (loaded || failed < VWORLD_FAIL_LIMIT || !map) return;
          map.removeLayer(layer);
          layer = osm().addTo(map);
        });
      } else {
        layer = osm();
      }
      layer.addTo(map);

      let marker: Marker | undefined;
      const place = (nextLat: number, nextLng: number) => {
        if (!map) return;
        if (marker) marker.setLatLng([nextLat, nextLng]);
        else {
          marker = L.marker([nextLat, nextLng], {
            draggable: true,
            keyboard: true,
            title: '장소 핀(끌어서 옮길 수 있어요)',
            icon: L.divIcon({
              className: 'place-pin',
              html: PIN_HTML,
              iconSize: [32, 40],
              iconAnchor: [16, 40],
            }),
          }).addTo(map);
          marker.on('dragend', () => {
            const at = marker?.getLatLng();
            if (at) latest.current.onPick(at.lat, at.lng);
          });
        }
      };
      api.current = {
        sync: (nextLat, nextLng) => {
          if (!map) return;
          if (nextLat === null || nextLng === null) {
            if (marker) {
              marker.remove();
              marker = undefined;
            }
            map.setView(KOREA, KOREA_ZOOM);
            return;
          }
          const had = Boolean(marker);
          place(nextLat, nextLng);
          // 처음 찍거나 보이는 곳 밖으로 옮길 때만 그 자리로 간다. 핀을 끌거나 지도를 눌러 옮긴 것은 이미 그 자리를 보고 있다
          if (!had || !map.getBounds().contains([nextLat, nextLng]))
            map.setView([nextLat, nextLng], PIN_ZOOM);
        },
      };
      map.on('click', (e) => latest.current.onPick(e.latlng.lat, e.latlng.lng));
      // 시트가 열리는 중에 크기가 정해지거나 바뀌어도 타일이 어긋나지 않게
      observer = new ResizeObserver(() => map?.invalidateSize());
      observer.observe(node);
      const first = latest.current;
      if (first.lat !== null && first.lng !== null) {
        place(first.lat, first.lng);
        map.setView([first.lat, first.lng], PIN_ZOOM);
      }
    });
    return () => {
      disposed = true;
      api.current = null;
      observer?.disconnect();
      map?.remove();
    };
  }, []);

  useEffect(() => {
    api.current?.sync(lat, lng);
  }, [lat, lng]);

  return (
    <div
      ref={container}
      role="application"
      aria-label={label}
      className={className}
    />
  );
}
