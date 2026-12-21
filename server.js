const express = require('express');
const path = require('path');

const app = express();

app.use(express.json());

// Don't auto-serve index.html at "/"
app.use(express.static(path.join(__dirname, 'public'), { index: false }));

// Root URL shows the login page first
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/attendance', require('./routes/attendance'));
app.use('/api/plans', require('./routes/plans'));
app.use('/api/subscriptions', require('./routes/subscriptions'));
app.use('/api/classes', require('./routes/classes'));
app.use('/api/bookings', require('./routes/bookings')); 
app.use('/api/trainers', require('./routes/trainers'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api/contact', require('./routes/contact'));
app.use('/api/progress', require('./routes/progress'));

if (require.main === module) {
    require('dotenv').config({ quiet: true });
    const connectDB = require('./config/db');

    // Don't accept requests until the database is ready
    (async () => {
        if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is missing, see .env.example');
        await connectDB();
        app.listen(process.env.PORT || 3000, () => {
            console.log(`Server running on http://localhost:${process.env.PORT || 3000}`);
        });
    })().catch(err => {
        console.error('Could not start:', err.message);
        process.exit(1);
    });
}

module.exports = app;