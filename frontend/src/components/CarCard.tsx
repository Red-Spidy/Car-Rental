'use client';

import Link from 'next/link';
import type { Car } from '@/types';

export default function CarCard({ car }: { car: Car }) {
  const ratingStars = Math.round(car.rating || 0);
  const isAvailable = car.is_available ?? car._is_available ?? true;
  const imageUrl = car.image_url || car.images?.[0]?.image_url;

  return (
    <div className="group bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-200 card-hover flex flex-col">
      {/* Image */}
      <div className="relative h-52 w-full overflow-hidden bg-gradient-to-br from-slate-100 to-slate-200">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={car.make_model}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="text-6xl">🚗</span>
          </div>
        )}
        {/* Availability badge */}
        {!isAvailable && (
          <div className="absolute top-3 right-3 bg-red-600/90 backdrop-blur-sm text-white text-xs font-bold px-3 py-1.5 rounded-full uppercase tracking-wide shadow-lg">
            Booked
          </div>
        )}
        {/* Car type badge */}
        <div className="absolute bottom-3 left-3 bg-white/90 backdrop-blur-sm text-slate-700 text-xs font-semibold px-3 py-1.5 rounded-full shadow">
          {car.car_type}
        </div>
      </div>

      {/* Content */}
      <div className="p-5 flex flex-col flex-grow">
        <div className="flex justify-between items-start mb-1">
          <h2 className="text-lg font-bold text-slate-900 leading-tight">{car.make_model}</h2>
          <p className="text-xl font-black text-blue-700 whitespace-nowrap ml-2">
            ${Number(car.price_per_day)}
            <span className="text-xs font-medium text-slate-500">/day</span>
          </p>
        </div>

        <p className="text-sm text-slate-500 mb-3 flex items-center gap-1">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          {car.location}
        </p>

        {/* Rating */}
        <div className="flex items-center gap-1 mb-3">
          {[...Array(5)].map((_, i) => (
            <svg key={i} className={`w-3.5 h-3.5 ${i < ratingStars ? 'text-amber-400' : 'text-slate-200'}`} fill="currentColor" viewBox="0 0 20 20">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
          ))}
          <span className="text-xs text-slate-500 ml-1">{car.rating || 0}</span>
        </div>

        {/* Specs */}
        <div className="flex gap-3 text-xs text-slate-500 mb-5 bg-slate-50 p-2.5 rounded-lg">
          <span className="flex items-center gap-1">💺 {car.specs?.seats || 5}</span>
          <span className="text-slate-300">|</span>
          <span className="flex items-center gap-1">⚙️ {car.specs?.transmission || 'Auto'}</span>
          <span className="text-slate-300">|</span>
          <span className="flex items-center gap-1">⛽ {car.specs?.fuel || 'Petrol'}</span>
        </div>

        {/* CTA */}
        <div className="mt-auto">
          <Link
            href={`/cars/${car.id}`}
            className={`block text-center font-semibold px-5 py-3 rounded-xl text-sm transition duration-200 ${
              isAvailable
                ? 'bg-blue-50 text-blue-700 hover:bg-blue-700 hover:text-white hover:shadow-lg hover:shadow-blue-200'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed pointer-events-none'
            }`}
          >
            {isAvailable ? 'View & Book →' : 'Currently Unavailable'}
          </Link>
        </div>
      </div>
    </div>
  );
}
