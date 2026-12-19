require('dotenv').config();
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 characters.');
}
const express = require('express');
const connectDB = require('./config/db');
const taskRoutes = require('./routes/taskRoutes');
const authRouter = require('./routes/authRouter');
const cors = require('cors');

const app = express();
app.use(cors({
    origin: process.env.UI_URI || 'http://localhost:5173',
}));

app.use(express.json());

app.get('/', (req, res) => {
    res.send('API is running...');
});

app.use('/api/tasks', taskRoutes);
app.use('/api/auth', authRouter);

app.use((req, res) => {
    res.status(404).json({ message: 'Route not found' });
});

// Global error handler
app.use((err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ message: 'Invalid JSON payload' });
    }

    console.error(err.stack || err);
    return res.status(500).json({ message: 'Internal Server Error' });
});

const PORT = process.env.PORT || 4005;

const startServer = async () => {
    await connectDB();
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
};

startServer();
