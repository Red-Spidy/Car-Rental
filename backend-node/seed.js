/**
 * Seed script to populate the MongoDB database with sample cars for demo.
 * Run: node seed.js (while the server is running on port 8000)
 */
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

// We'll seed via the API since the DB is in-memory on the server process
const API = 'http://localhost:8000/api';

async function seed() {
  // 1. Register an admin user
  console.log('Creating admin user...');
  let adminRes = await fetch(`${API}/auth/register/`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@swift.com', password: 'Admin123!', full_name: 'Admin User', role: 'admin' })
  });
  let adminData = await adminRes.json();
  const adminToken = adminData.tokens?.access;
  console.log('  Admin token:', adminToken ? '✅' : '❌');

  // 2. Register an owner user
  console.log('Creating owner user...');
  let ownerRes = await fetch(`${API}/auth/register/`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'owner@swift.com', password: 'Owner123!', full_name: 'Raj Sharma', role: 'owner' })
  });
  let ownerData = await ownerRes.json();
  const ownerToken = ownerData.tokens?.access;
  console.log('  Owner token:', ownerToken ? '✅' : '❌');

  // 3. Register a renter user
  console.log('Creating renter user...');
  await fetch(`${API}/auth/register/`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'renter@swift.com', password: 'Renter123!', full_name: 'Priya Singh', role: 'renter' })
  });

  // 4. The owner lists cars (with images!)
  const cars = [
    {
      make_model: 'Toyota Camry 2024', car_type: 'Sedan', location: 'Mumbai',
      price_per_day: 65, description: 'Smooth and fuel-efficient sedan, perfect for city travel.',
      condition: 'Excellent',
      specs: { seats: 5, transmission: 'Automatic', fuel: 'Petrol', mileage: '18 km/l', year: 2024 },
      coordinates: { lat: 19.0760, lng: 72.8777 },
      images: [{ image_url: '/media/cars/toyota-camry.png', caption: 'Toyota Camry 2024', order: 0 }]
    },
    {
      make_model: 'Hyundai Creta 2024', car_type: 'SUV', location: 'Delhi',
      price_per_day: 75, description: 'Popular SUV with spacious interiors and great AC.',
      condition: 'Good',
      specs: { seats: 5, transmission: 'Manual', fuel: 'Diesel', mileage: '16 km/l', year: 2024 },
      coordinates: { lat: 28.6139, lng: 77.2090 },
      images: [{ image_url: '/media/cars/hyundai-creta.png', caption: 'Hyundai Creta 2024', order: 0 }]
    },
    {
      make_model: 'Maruti Swift 2023', car_type: 'Hatchback', location: 'Bangalore',
      price_per_day: 40, description: 'Compact, zippy, and easy to park. Great for daily drives.',
      condition: 'Good',
      specs: { seats: 5, transmission: 'Manual', fuel: 'Petrol', mileage: '22 km/l', year: 2023 },
      coordinates: { lat: 12.9716, lng: 77.5946 },
      images: [{ image_url: '/media/cars/maruti-swift.png', caption: 'Maruti Swift 2023', order: 0 }]
    },
    {
      make_model: 'BMW 3 Series 2024', car_type: 'Luxury', location: 'Mumbai',
      price_per_day: 180, description: 'Premium luxury sedan with cutting-edge technology.',
      condition: 'Excellent',
      specs: { seats: 5, transmission: 'Automatic', fuel: 'Petrol', mileage: '14 km/l', year: 2024 },
      coordinates: { lat: 19.0596, lng: 72.8295 },
      images: [{ image_url: '/media/cars/bmw-3-series.png', caption: 'BMW 3 Series 2024', order: 0 }]
    },
    {
      make_model: 'Mahindra Thar 2024', car_type: 'SUV', location: 'Jaipur',
      price_per_day: 90, description: 'Off-road beast ready for adventure.',
      condition: 'Excellent',
      specs: { seats: 4, transmission: 'Manual', fuel: 'Diesel', mileage: '15 km/l', year: 2024 },
      coordinates: { lat: 26.9124, lng: 75.7873 },
      images: [{ image_url: '/media/cars/mahindra-thar.png', caption: 'Mahindra Thar 2024', order: 0 }]
    },
    {
      make_model: 'Honda City 2024', car_type: 'Sedan', location: 'Chennai',
      price_per_day: 55, description: 'Trusted sedan with premium features and reliability.',
      condition: 'Good',
      specs: { seats: 5, transmission: 'Automatic', fuel: 'Petrol', mileage: '17 km/l', year: 2024 },
      coordinates: { lat: 13.0827, lng: 80.2707 },
      images: [{ image_url: '/media/cars/honda-city.png', caption: 'Honda City 2024', order: 0 }]
    },
    {
      make_model: 'Tata Nexon EV 2024', car_type: 'SUV', location: 'Hyderabad',
      price_per_day: 70, description: 'Electric SUV with 312km range and zero emissions.',
      condition: 'Excellent',
      specs: { seats: 5, transmission: 'Automatic', fuel: 'Electric', mileage: '312 km range', year: 2024 },
      coordinates: { lat: 17.3850, lng: 78.4867 },
      images: [{ image_url: '/media/cars/tata-nexon-ev.png', caption: 'Tata Nexon EV 2024', order: 0 }]
    },
    {
      make_model: 'Mercedes GLA 2024', car_type: 'Luxury', location: 'Pune',
      price_per_day: 200, description: 'Compact luxury SUV with panoramic sunroof.',
      condition: 'Excellent',
      specs: { seats: 5, transmission: 'Automatic', fuel: 'Petrol', mileage: '12 km/l', year: 2024 },
      coordinates: { lat: 18.5204, lng: 73.8567 },
      images: [{ image_url: '/media/cars/mercedes-gla.png', caption: 'Mercedes GLA 2024', order: 0 }]
    },
  ];

  console.log('\nListing cars as owner...');
  const carIds = [];
  for (const car of cars) {
    const res = await fetch(`${API}/cars/owner/`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify(car)
    });
    const data = await res.json();
    carIds.push(data.id);
    console.log(`  ✅ ${car.make_model} → ${data.id}`);
  }

  // 5. Admin approves all cars
  console.log('\nAdmin approving all cars...');
  for (const id of carIds) {
    await fetch(`${API}/cars/admin/${id}/approve/`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ action: 'approve' })
    });
    console.log(`  ✅ Car ${id} approved`);
  }

  console.log('\n🎉 Seed complete! Admin: admin@swift.com / Owner: owner@swift.com / Renter: renter@swift.com (all passwords: *123!)');
}

seed().catch(console.error);
