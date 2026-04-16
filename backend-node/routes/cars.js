const express = require('express');
const multer = require('multer');
const Car = require('../models/Car');
const Booking = require('../models/Booking');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

require('fs').mkdirSync('./media', { recursive: true });
const storage = multer.diskStorage({
  destination: function(req, file, cb) { cb(null, './media/'); },
  filename: function(req, file, cb) { cb(null, Date.now() + '-' + file.originalname); }
});
const upload = multer({ storage: storage });

// ─── Public Endpoints ────────────────────────────────────
// GET /api/cars/ — List approved cars (Redis Cached)
router.get('/', async (req, res) => {
  try {
    const queryKey = 'cars:' + JSON.stringify(req.query);
    if (global.redisClient) {
      const cached = await global.redisClient.get(queryKey);
      if (cached) return res.json(JSON.parse(cached));
    }

    const { location, car_type, min_price, max_price } = req.query;
    const filter = { is_active: true, approval_status: 'approved' };
    if (location) filter.location = new RegExp(location, 'i');
    if (car_type && car_type !== 'All') filter.car_type = car_type;
    
    if (min_price || max_price) {
      filter.price_per_day = {};
      if (min_price) filter.price_per_day.$gte = Number(min_price);
      if (max_price) filter.price_per_day.$lte = Number(max_price);
    }

    let cars = await Car.find(filter).populate('owner');
    const formatted = cars.map(c => {
      const j = c.toJSON();
      j.is_available = true;
      j._is_available = true;
      j._total_bookings = 0;
      return j;
    });

    if (global.redisClient) {
      await global.redisClient.set(queryKey, JSON.stringify(formatted), 'EX', 10);
    }

    res.json(formatted);
  } catch (err) {
    res.status(500).json({ detail: err.message });
  }
});

// ─── Owner Endpoints ─────────────────────────────────────
// Frontend calls: /api/cars/owner/ and /api/cars/owner/:id/
router.get('/owner/', protect, async (req, res) => {
  if (req.user.role !== 'owner') return res.status(403).json({ detail: 'Owner only' });
  const cars = await Car.find({ owner: req.user._id });
  res.json(cars);
});

router.post('/owner/', protect, async (req, res) => {
  if (req.user.role !== 'owner') return res.status(403).json({ detail: 'Owner only' });
  const car = await Car.create({ ...req.body, owner: req.user._id, approval_status: 'pending' });
  res.status(201).json(car);
});

router.route('/owner/:id/')
  .get(protect, async (req, res) => {
    const car = await Car.findOne({ _id: req.params.id, owner: req.user._id });
    if (!car) return res.status(404).json({ detail: 'Not found' });
    res.json(car);
  })
  .put(protect, async (req, res) => {
    const car = await Car.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { $set: req.body }, { new: true }
    );
    if (!car) return res.status(404).json({ detail: 'Not found' });
    res.json(car);
  })
  .delete(protect, async (req, res) => {
    await Car.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    res.status(204).send();
  });

router.post('/owner/:id/images/', protect, upload.array('images', 10), async (req, res) => {
  const car = await Car.findOne({ _id: req.params.id, owner: req.user._id });
  if (!car) return res.status(404).json({ detail: 'Not found' });

  if (req.files) {
    req.files.forEach((f, i) => {
      car.images.push({ image_url: `/media/${f.filename}`, caption: '', order: car.images.length + i });
    });
    await car.save();
  }
  res.status(201).json(car.images);
});

router.delete('/owner/:id/images/:imageId/', protect, async (req, res) => {
  const car = await Car.findOne({ _id: req.params.id, owner: req.user._id });
  if (!car) return res.status(404).json({ detail: 'Not found' });
  car.images = car.images.filter(x => x._id.toString() !== req.params.imageId);
  await car.save();
  res.status(204).send();
});

// ─── Admin Endpoints ─────────────────────────────────────
// Frontend calls: /api/cars/admin/ and /api/cars/admin/:id/
router.get('/admin/', protect, adminOnly, async (req, res) => {
  const filter = {};
  if (req.query.approval_status) filter.approval_status = req.query.approval_status;
  const cars = await Car.find(filter).populate('owner');
  res.json(cars);
});

router.post('/admin/', protect, adminOnly, async (req, res) => {
  const car = await Car.create(req.body);
  res.status(201).json(car);
});

router.route('/admin/:id/')
  .get(protect, adminOnly, async (req, res) => {
    const car = await Car.findById(req.params.id).populate('owner');
    if (!car) return res.status(404).json({ detail: 'Not found' });
    res.json(car);
  })
  .put(protect, adminOnly, async (req, res) => {
    const car = await Car.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
    if (!car) return res.status(404).json({ detail: 'Not found' });
    res.json(car);
  })
  .delete(protect, adminOnly, async (req, res) => {
    await Car.findByIdAndDelete(req.params.id);
    res.status(204).send();
  });

router.post('/admin/:id/approve/', protect, adminOnly, async (req, res) => {
  const car = await Car.findById(req.params.id);
  if (!car) return res.status(404).json({ detail: 'Not found' });
  if (req.body.action === 'approve') car.approval_status = 'approved';
  else if (req.body.action === 'reject') car.approval_status = 'rejected';
  else return res.status(400).json({ detail: 'Action must be "approve" or "reject".' });
  await car.save();
  res.json({ detail: `Car listing ${car.approval_status}.`, approval_status: car.approval_status });
});

// ─── Public Detail ───────────────────────────────────────
// GET /api/cars/:id/ — must be LAST to avoid catching /owner, /admin
router.get('/:id/', async (req, res) => {
  try {
    const car = await Car.findOne({ _id: req.params.id, is_active: true, approval_status: 'approved' }).populate('owner');
    if (!car) return res.status(404).json({ detail: 'Not found' });
    const c = car.toJSON();
    c.is_available = true;
    c._is_available = true;
    c._total_bookings = 0;
    res.json(c);
  } catch(e) { res.status(404).json({ detail: 'Not found' }); }
});

module.exports = router;
