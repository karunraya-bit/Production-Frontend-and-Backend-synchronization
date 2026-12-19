const jwt = require('jsonwebtoken');

module.exports = function (req, res, next) {
    const authHeader = req.get('authorization');
    if (!authHeader) {
        return res.status(401).json({ message: 'Authentication required' });
    }

    const [scheme, token, ...extra] = authHeader.trim().split(/\s+/);
    if (scheme !== 'Bearer' || !token || extra.length > 0) {
        return res.status(401).json({ message: 'A valid Bearer token is required' });
    }

    if (!process.env.JWT_SECRET) {
        return next(new Error('JWT_SECRET is not configured'));
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (!decoded || typeof decoded !== 'object' || !decoded.id) {
            return res.status(401).json({ message: 'Invalid authentication token' });
        }
        req.user = decoded;
        return next();
    } catch {
        return res.status(401).json({ message: 'Invalid or expired authentication token' });
    }
};