'use client';

import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import CarCard from '@/components/CarCard';
import { CarGridSkeleton } from '@/components/LoadingSkeleton';
import { carsAPI } from '@/lib/api';
import type { Car } from '@/types';

const CarMap = lazy(() => import('@/components/CarMap'));

export default function Home() {
  const [location, setLocation] = useState('');
  const [carType, setCarType] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sort, setSort] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);
  const [searched, setSearched] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');

  const fetchCars = useCallback(async (params?: Record<string, string>) => {
    setLoading(true);
    try {
      const data = await carsAPI.list(params);
      setCars(data);
    } catch {
      setCars([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCars();
  }, [fetchCars]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearched(true);
    const params: Record<string, string> = {};
    if (location) params.location = location;
    if (carType !== 'All') params.car_type = carType;
    if (startDate) params.start_date = startDate;
    if (endDate) params.end_date = endDate;
    if (sort) params.sort = sort;
    if (maxPrice) params.max_price = maxPrice;
    fetchCars(params);
  };

  const clearFilters = () => {
    setLocation('');
    setCarType('All');
    setStartDate('');
    setEndDate('');
    setSort('');
    setMaxPrice('');
    setSearched(false);
    fetchCars();
  };

  const today = new Date().toISOString().split('T')[0];

  return (
    <>
      {/* Hero Section */}
      <section className="hero-gradient text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 right-20 w-72 h-72 bg-blue-400 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-10 left-20 w-96 h-96 bg-cyan-400 rounded-full blur-3xl animate-float" style={{ animationDelay: '1.5s' }} />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="text-center max-w-3xl mx-auto">
            <p className="text-blue-300 text-sm font-semibold tracking-widest uppercase mb-4 animate-slide-up">Premium Car Rental Platform</p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight mb-6 animate-slide-up leading-tight">
              Drive your dreams
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300"> today.</span>
            </h1>
            <p className="text-lg text-slate-300 max-w-xl mx-auto animate-slide-up">
              Find the perfect vehicle for your next adventure. Search, compare, and book premium cars across India.
            </p>
          </div>
        </div>
      </section>

      {/* Search Bar */}
      <section className="max-w-5xl mx-auto px-4 -mt-8 relative z-10 mb-12">
        <div className="bg-white p-6 rounded-2xl shadow-xl border border-slate-100">
          <form onSubmit={handleSearch}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Location</label>
                <input
                  type="text"
                  placeholder="e.g., Chennai, Mumbai"
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500 transition"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Pick-up Date</label>
                <input
                  type="date"
                  min={today}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500 transition"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Drop-off Date</label>
                <input
                  type="date"
                  min={startDate || today}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500 transition"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Vehicle Type</label>
                <select
                  value={carType}
                  onChange={(e) => setCarType(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500 transition cursor-pointer"
                >
                  <option value="All">All Types</option>
                  <option value="Sedan">Sedan</option>
                  <option value="SUV">SUV</option>
                  <option value="Hatchback">Hatchback</option>
                  <option value="Luxury">Luxury</option>
                  <option value="Convertible">Convertible</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex gap-4 flex-wrap items-center">
                <div className="flex items-center gap-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">Sort</label>
                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    className="bg-slate-50 border border-slate-200 text-slate-900 text-xs rounded-lg p-2 outline-none cursor-pointer"
                  >
                    <option value="">Default</option>
                    <option value="price_asc">Price: Low → High</option>
                    <option value="price_desc">Price: High → Low</option>
                    <option value="rating">Top Rated</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">Max Budget</label>
                  <input
                    type="number"
                    placeholder="$/day"
                    className="w-24 bg-slate-50 border border-slate-200 text-slate-900 text-xs rounded-lg p-2 outline-none"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                  />
                </div>
                {searched && (
                  <button type="button" onClick={clearFilters} className="text-xs font-semibold text-red-600 hover:text-red-700 transition">
                    ✕ Clear filters
                  </button>
                )}
              </div>

              <button
                type="submit"
                className="bg-blue-700 hover:bg-blue-800 text-white font-bold py-3 px-8 rounded-xl transition shadow-lg shadow-blue-200 w-full sm:w-auto text-sm"
              >
                🔍 Search Cars
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Results */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-black text-slate-900">
              {searched ? 'Search Results' : 'Available Cars'}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {loading ? 'Searching...' : `${cars.length} vehicle${cars.length !== 1 ? 's' : ''} found`}
            </p>
          </div>
          {/* View mode toggle */}
          <div className="flex bg-slate-100 rounded-xl p-1 gap-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
                viewMode === 'grid' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              ▦ Grid
            </button>
            <button
              onClick={() => setViewMode('map')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
                viewMode === 'map' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              🗺 Map
            </button>
          </div>
        </div>

        {loading ? (
          <CarGridSkeleton count={6} />
        ) : cars.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-slate-200 shadow-sm">
            <div className="text-5xl mb-4">🚗</div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">
              {searched ? 'No cars available for selected dates' : 'No cars found'}
            </h3>
            <p className="text-slate-500 max-w-md mx-auto">
              {searched
                ? 'We couldn\'t find any vehicles matching your criteria. Try adjusting your filters or dates.'
                : 'Please check back later for new additions.'}
            </p>
            {searched && (
              <button onClick={clearFilters} className="mt-6 px-6 py-2.5 bg-blue-50 text-blue-700 font-semibold rounded-xl hover:bg-blue-100 transition">
                View all cars
              </button>
            )}
          </div>
        ) : viewMode === 'map' ? (
          <Suspense fallback={
            <div className="bg-slate-900 rounded-2xl h-[600px] flex items-center justify-center">
              <div className="animate-spin h-8 w-8 border-4 border-blue-400 border-t-transparent rounded-full" />
            </div>
          }>
            <CarMap cars={cars} height="600px" />
          </Suspense>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {cars.map((car) => (
              <CarCard key={car.id} car={car} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}