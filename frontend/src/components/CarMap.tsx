'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import type { Car } from '@/types';
import Link from 'next/link';
import type { Map as LeafletMap, Marker, Polyline } from 'leaflet';

let L: typeof import('leaflet') | null = null;

interface CarMapProps {
  cars: Car[];
  height?: string;
}

// Haversine formula: calculate distance between two coordinates in km
function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function CarMap({ cars, height = '600px' }: CarMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<LeafletMap | null>(null);
  const userMarkerRef = useRef<Marker | null>(null);
  const routeLayerRef = useRef<Polyline | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const watchIdRef = useRef<number | null>(null);

  const [isReady, setIsReady] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedCar, setSelectedCar] = useState<Car | null>(null);
  const [routeInfo, setRouteInfo] = useState<{ distance: string; duration: string } | null>(null);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [sortedCars, setSortedCars] = useState<(Car & { distance?: number })[]>([]);


  // Import Leaflet
  useEffect(() => {
    Promise.all([
      import('leaflet'),
      import('leaflet/dist/leaflet.css')
    ]).then(([leaflet]) => {
      L = leaflet.default || leaflet;
      setIsReady(true);
    });
  }, []);

  // Watch user's GPS location in real-time
  useEffect(() => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser.');
      return;
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(loc);
        setLocationError(null);
      },
      (err) => {
        console.warn('Geolocation error:', err);
        // Fallback to a default location (Delhi)
        setUserLocation({ lat: 28.6139, lng: 77.2090 });
        setLocationError('Using approximate location. Enable GPS for accuracy.');
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  // Sort cars by distance when user location changes
  useEffect(() => {
    if (!userLocation) return;
    const withDistance = cars
      .filter(c => c.coordinates?.lat && c.coordinates?.lng)
      .map(c => ({
        ...c,
        distance: haversineDistance(userLocation.lat, userLocation.lng, c.coordinates!.lat, c.coordinates!.lng)
      }))
      .sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
    setSortedCars(withDistance);
  }, [cars, userLocation]);

  // Initialize map
  useEffect(() => {
    if (!isReady || !L || !mapRef.current || mapInstanceRef.current) return;

    const center: [number, number] = userLocation
      ? [userLocation.lat, userLocation.lng]
      : [20.5937, 78.9629];

    const map = L.map(mapRef.current, {
      zoomControl: false,
      scrollWheelZoom: true,
    }).setView(center, userLocation ? 10 : 5);

    // Dark premium tiles
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>',
      maxZoom: 19,
    }).addTo(map);

    // Add zoom control to bottom right
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [isReady, userLocation]);

  // Update user location marker with pulsing animation
  useEffect(() => {
    if (!isReady || !L || !mapInstanceRef.current || !userLocation) return;
    const map = mapInstanceRef.current;

    if (userMarkerRef.current) {
      userMarkerRef.current.setLatLng([userLocation.lat, userLocation.lng]);
    } else {
      const userIcon = L.divIcon({
        className: 'user-location-marker',
        html: `<div class="user-dot">
          <div class="user-dot-pulse"></div>
          <div class="user-dot-core"></div>
        </div>`,
        iconSize: [40, 40],
        iconAnchor: [20, 20],
      });
      userMarkerRef.current = L.marker([userLocation.lat, userLocation.lng], {
        icon: userIcon,
        zIndexOffset: 1000,
      }).addTo(map);
    }
  }, [userLocation, isReady]);

  // Draw route from user to selected car using OSRM
  const drawRoute = useCallback(async (car: Car) => {
    if (!userLocation || !car.coordinates || !L || !mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    setLoadingRoute(true);
    setRouteInfo(null);

    // Remove previous route
    if (routeLayerRef.current) {
      map.removeLayer(routeLayerRef.current);
      routeLayerRef.current = null;
    }

    try {
      // Use OSRM public routing API (free, no key needed)
      const url = `https://router.project-osrm.org/route/v1/driving/${userLocation.lng},${userLocation.lat};${car.coordinates.lng},${car.coordinates.lat}?overview=full&geometries=geojson`;
      const res = await fetch(url);
      const data = await res.json();

      if (data.routes && data.routes.length > 0) {
        const route = data.routes[0];
        const coords = route.geometry.coordinates.map((c: number[]) => [c[1], c[0]] as [number, number]);

        // Animated route polyline
        const routeLine = L!.polyline([], {
          color: '#3b82f6',
          weight: 5,
          opacity: 0.9,
          dashArray: '10, 8',
          lineCap: 'round',
        }).addTo(map);

        // Animate the route drawing
        let idx = 0;
        const step = Math.max(1, Math.floor(coords.length / 80)); // ~80 animation frames
        const animate = () => {
          if (idx < coords.length) {
            routeLine.addLatLng(coords[idx]);
            idx += step;
            requestAnimationFrame(animate);
          } else {
            // Ensure the full route is drawn
            routeLine.setLatLngs(coords);
          }
        };
        animate();

        routeLayerRef.current = routeLine;

        // Distance and duration
        const distKm = (route.distance / 1000).toFixed(1);
        const durMin = Math.ceil(route.duration / 60);
        setRouteInfo({
          distance: `${distKm} km`,
          duration: durMin >= 60 ? `${Math.floor(durMin / 60)}h ${durMin % 60}m` : `${durMin} min`
        });

        // Fit map to show both user and car
        const bounds = L!.latLngBounds([
          [userLocation.lat, userLocation.lng],
          [car.coordinates.lat, car.coordinates.lng]
        ]);
        map.fitBounds(bounds, { padding: [80, 80] });
      }
    } catch {
      // Fallback: draw straight line
      const straightLine = L!.polyline(
        [[userLocation.lat, userLocation.lng], [car.coordinates.lat, car.coordinates.lng]],
        { color: '#3b82f6', weight: 3, dashArray: '8, 12', opacity: 0.7 }
      ).addTo(map);
      routeLayerRef.current = straightLine;

      const dist = haversineDistance(userLocation.lat, userLocation.lng, car.coordinates.lat, car.coordinates.lng);
      setRouteInfo({ distance: `~${dist.toFixed(1)} km`, duration: `~${Math.ceil(dist / 40 * 60)} min` });
    } finally {
      setLoadingRoute(false);
    }
  }, [userLocation]);

  // Draw car markers with distance badges
  useEffect(() => {
    if (!isReady || !L || !mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];

    sortedCars.forEach(car => {
      const isSelected = selectedCar && String(car.id) === String(selectedCar.id);
      const distStr = car.distance !== undefined
        ? car.distance < 1 ? `${Math.round(car.distance * 1000)}m` : `${car.distance.toFixed(1)}km`
        : '';

      const icon = L!.divIcon({
        className: 'custom-marker',
        html: `<div class="car-pin ${isSelected ? 'car-pin-selected' : ''} ${car.car_type === 'Luxury' ? 'car-pin-luxury' : ''}">
          <span>$${Number(car.price_per_day)}</span>
          ${distStr ? `<div class="car-pin-distance">${distStr}</div>` : ''}
        </div>`,
        iconSize: [70, 50],
        iconAnchor: [35, 50],
      });

      const marker = L!.marker([car.coordinates!.lat, car.coordinates!.lng], { icon }).addTo(map);

      marker.on('click', () => {
        setSelectedCar(car);
        drawRoute(car);
      });

      markersRef.current.push(marker);
    });
  }, [sortedCars, selectedCar, isReady, drawRoute]);

  // Clear route
  const clearRoute = useCallback(() => {
    if (routeLayerRef.current && mapInstanceRef.current) {
      mapInstanceRef.current.removeLayer(routeLayerRef.current);
      routeLayerRef.current = null;
    }
    setSelectedCar(null);
    setRouteInfo(null);


    // Re-fit to show all
    if (mapInstanceRef.current && L && sortedCars.length > 0 && userLocation) {
      const allPoints = sortedCars.map(c => [c.coordinates!.lat, c.coordinates!.lng] as [number, number]);
      allPoints.push([userLocation.lat, userLocation.lng]);
      mapInstanceRef.current.fitBounds(L.latLngBounds(allPoints), { padding: [50, 50] });
    }
  }, [sortedCars, userLocation]);

  // Recenter on user
  const recenterOnUser = () => {
    if (mapInstanceRef.current && userLocation) {
      mapInstanceRef.current.flyTo([userLocation.lat, userLocation.lng], 12, { duration: 1 });
    }
  };

  if (!isReady) {
    return (
      <div style={{ height }} className="bg-slate-900 rounded-2xl flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin h-8 w-8 border-4 border-blue-400 border-t-transparent rounded-full mx-auto mb-3" />
          <p className="text-slate-400 text-sm font-medium">Loading map...</p>
        </div>
      </div>
    );
  }

  const selectedCarImage = selectedCar?.image_url || selectedCar?.images?.[0]?.image_url || '';

  return (
    <div className="relative" style={{ height }}>
      <div ref={mapRef} style={{ height: '100%', width: '100%' }} className="rounded-2xl overflow-hidden z-0" />

      {/* Top-left: legend + GPS status */}
      <div className="absolute top-3 left-3 z-[1000] space-y-2">
        <div className="bg-white/95 backdrop-blur-sm rounded-xl px-4 py-3 shadow-lg border border-slate-200">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Live Tracking</p>
          <div className="flex items-center gap-2 text-xs text-slate-600 mb-1">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-600"></span>
            </span>
            {userLocation ? 'GPS Active' : 'Acquiring GPS...'}
          </div>
          <div className="flex flex-col gap-1 text-[10px] text-slate-500">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-600"></span> Standard</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500"></span> Luxury</span>
          </div>
        </div>
        {locationError && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-[10px] text-amber-700 font-medium max-w-[200px]">
            ⚠ {locationError}
          </div>
        )}
      </div>

      {/* Top-right: recenter button */}
      <div className="absolute top-3 right-3 z-[1000] flex flex-col gap-2">
        <button onClick={recenterOnUser}
          className="w-10 h-10 bg-white rounded-xl shadow-lg border border-slate-200 flex items-center justify-center hover:bg-blue-50 transition"
          title="Center on my location">
          <svg className="w-5 h-5 text-blue-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 2a10 10 0 110 20 10 10 0 010-20zm0 6a4 4 0 100 8 4 4 0 000-8z" />
          </svg>
        </button>
      </div>

      {/* Route info bar */}
      {routeInfo && selectedCar && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[1000] animate-slide-up">
          <div className="bg-blue-700 text-white rounded-2xl px-6 py-3 shadow-2xl flex items-center gap-6">
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
              </svg>
              <span className="text-sm font-bold">{routeInfo.distance}</span>
            </div>
            <div className="w-px h-6 bg-blue-400"></div>
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-sm font-bold">{routeInfo.duration}</span>
            </div>
            <div className="w-px h-6 bg-blue-400"></div>
            <span className="text-xs font-medium opacity-80 max-w-[120px] truncate">{selectedCar.make_model}</span>
            <button onClick={clearRoute} className="ml-2 w-6 h-6 bg-white/20 rounded-full flex items-center justify-center hover:bg-white/30 transition text-xs">✕</button>
          </div>
        </div>
      )}

      {loadingRoute && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[1000]">
          <div className="bg-white rounded-xl px-4 py-2 shadow-lg flex items-center gap-2">
            <div className="animate-spin h-4 w-4 border-2 border-blue-400 border-t-transparent rounded-full" />
            <span className="text-xs font-bold text-slate-700">Calculating route...</span>
          </div>
        </div>
      )}

      {/* Selected car detail panel */}
      {selectedCar && (
        <div className="absolute bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:w-80 z-[1000] animate-slide-up">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="relative">
              {selectedCarImage ? (
                <img src={selectedCarImage} alt={selectedCar.make_model} className="w-full h-32 object-cover" />
              ) : (
                <div className="w-full h-32 bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center">
                  <span className="text-4xl">🚗</span>
                </div>
              )}
              {routeInfo && (
                <div className="absolute top-2 left-2 bg-blue-700 text-white text-[10px] font-bold px-2 py-1 rounded-lg">
                  {routeInfo.distance} • {routeInfo.duration} drive
                </div>
              )}
            </div>
            <div className="p-4">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">{selectedCar.make_model}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">📍 {selectedCar.location}</p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-black text-blue-700">${Number(selectedCar.price_per_day)}</p>
                  <p className="text-[10px] text-slate-400">/day</p>
                </div>
              </div>
              <div className="flex gap-2 mt-3 text-[10px] font-bold text-slate-500 flex-wrap">
                <span className="bg-slate-100 px-2 py-1 rounded-full">{selectedCar.car_type}</span>
                <span className="bg-slate-100 px-2 py-1 rounded-full">{selectedCar.specs?.transmission}</span>
                <span className="bg-slate-100 px-2 py-1 rounded-full">{selectedCar.specs?.fuel}</span>
                <span className="bg-slate-100 px-2 py-1 rounded-full">{selectedCar.condition}</span>
              </div>
              <div className="flex gap-2 mt-3">
                <Link href={`/cars/${selectedCar.id}`}
                  className="flex-1 text-center bg-blue-700 text-white text-xs font-bold py-2.5 rounded-xl hover:bg-blue-800 transition">
                  Book Now →
                </Link>
                {userLocation && selectedCar?.coordinates && (
                  <a href={`https://www.google.com/maps/dir/?api=1&origin=${userLocation.lat},${userLocation.lng}&destination=${selectedCar.coordinates.lat},${selectedCar.coordinates.lng}&travelmode=driving`}
                    target="_blank" rel="noopener noreferrer"
                    className="px-4 py-2.5 bg-slate-100 text-blue-700 text-xs font-bold rounded-xl hover:bg-slate-200 transition text-center flex items-center">
                    Navigate
                  </a>
                )}
                <button onClick={clearRoute}
                  className="px-4 py-2.5 bg-slate-100 text-slate-600 text-xs font-bold rounded-xl hover:bg-slate-200 transition">
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}



      {/* Bottom: Nearby cars sorted by distance */}
      {!selectedCar && sortedCars.length > 0 && (
        <div className="absolute bottom-4 left-4 right-4 z-[1000]">
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl border border-slate-200 p-3">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 px-1">Nearest Cars</p>
            <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-hide">
              {sortedCars.slice(0, 6).map(car => (
                <button key={String(car.id)}
                  onClick={() => { setSelectedCar(car); drawRoute(car); }}
                  className="flex-shrink-0 bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 rounded-xl p-3 text-left transition min-w-[160px] group"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-slate-900 truncate max-w-[100px] group-hover:text-blue-700">{car.make_model}</span>
                    <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded-full">
                      {car.distance !== undefined
                        ? car.distance < 1 ? `${Math.round(car.distance * 1000)}m` : `${car.distance.toFixed(0)}km`
                        : '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-500">📍 {car.location}</span>
                    <span className="text-xs font-black text-emerald-600">${Number(car.price_per_day)}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
