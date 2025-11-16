require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const { connectDB } = require('./config/db');

const driversRoutes = require('./routes/drivers');
const ridesRoutes = require('./routes/rides');
const surgeRoutes = require('./routes/surge');
const adminRoutes = require('./routes/admin');
const bookingsRoutes = require('./routes/bookings');

const app = express();

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());
app.use(morgan('dev'));


app.get('/', (req, res) => {
  res.json({ status: 'HackTaxi backend running' });
});

app.use('/api/drivers', driversRoutes);
app.use('/api/rides', ridesRoutes);
app.use('/api/surge', surgeRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/bookings', bookingsRoutes);

const PORT = process.env.PORT || 4000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Backend server listening on http://localhost:${PORT}`);
  });
});
