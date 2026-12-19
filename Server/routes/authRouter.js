const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../model/user');

//signup
router.post('/signup', async (req,res,next) => {
    try{
        const { username, email, password } = req.body || {};
        if (typeof username !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
            return res.status(400).json({ message: 'Username, email, and password are required.' });
        }

        await User.create({
            username: username.trim(),
            email: email.trim().toLowerCase(),
            password
        });
        res.status(201).json({message: 'User created successfully'});
    }
    catch(err){
        if (err.code === 11000) {
            const field = Object.keys(err.keyPattern || {})[0] || 'Account';
            return res.status(409).json({
                message: `${field === 'email'
                    ? 'An account with that email already exists.'
                    : field === 'username'
                        ? 'That username is already taken.'
                        : 'An account with those details already exists.'}`
            });
        }
        if (err.name === 'ValidationError') {
            return res.status(400).json({
                message: 'Unable to create account',
                errors: Object.values(err.errors).map((error) => error.message)
            });
        }
        next(err);
    }
});

//login
router.post('/login', async (req, res, next) => {
    try{
        const {identifier, email, password} = req.body || {};
        const loginIdentifier = identifier || email;
        if (typeof loginIdentifier !== 'string' || !loginIdentifier.trim()
            || typeof password !== 'string' || !password) {
            return res.status(400).json({ message: 'Username/email and password are required.' });
        }

        const normalizedIdentifier = loginIdentifier.trim();
        const user = await User.findOne({
            $or:[{email: normalizedIdentifier.toLowerCase()}, {username: normalizedIdentifier}]
        }).select('+password');
        if(!user || !(await user.comparePassword(password))){
            return res.status(401).json({message: 'Invalid credentials'});
    }
    const token = jwt.sign({
        id: user._id, email: user.email, username: user.username
    }, process.env.JWT_SECRET, {expiresIn: '1h'});

    res.json({token});
    }
catch(err){
    next(err);
    }
});
module.exports = router;