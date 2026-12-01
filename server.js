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
app.use('/api/plans', require('./routes/plans'));
app.use('/api/classes', require('./routes/classes'));
app.use('/api/trainers', require('./routes/trainers'));
app.use('/api/contact', require('./routes/contact'));

const PORT = process.env.PORT || 3000;

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
}

module.exports = app;