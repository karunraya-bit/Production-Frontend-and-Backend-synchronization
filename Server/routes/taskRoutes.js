const express = require('express');
const mongoose = require('mongoose');
const Task = require('../model/task');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

const ALLOWED_FIELDS = ['title', 'description', 'isCompleted', 'dueDate'];
const pickFields = (body) => {
    const data = {};
    ALLOWED_FIELDS.forEach((field) => {
        if (body[field] !== undefined) {
            data[field] = body[field];
        }
    });
    return data;
};

// Validation problems return 400, if anything else goes to the global 500 handler.
const handleError = (error, res, next) => {
    if (error.name === 'ValidationError') {
        return res.status(400).json({
            message: 'Validation failed',
            errors: Object.values(error.errors).map((e) => e.message)
        });
    }

    if (error.name === 'CastError') {
        return res.status(400).json({
            message: `Invalid value for ${error.path}`
        });
    }

    next(error);
};

// Reject malformed IDs before they reach the database.
router.param('id', (req, res, next, id) => {
    if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ message: 'Invalid task ID' });
    }
    next();
});

// Create a task
router.post('/', async (req, res, next) => {
    try {
        const task = await Task.create({
            ...pickFields(req.body || {}),
            user: req.user.id
        });
        res.status(201).json(task);
    } catch (error) {
        handleError(error, res, next);
    }
});

// Get all tasks (optional ?completed=true or ?completed=false)
router.get('/', async (req, res, next) => {
    try {
        const filter = { user: req.user.id };

        if (req.query.completed !== undefined) {
            if (!['true', 'false'].includes(req.query.completed)) {
                return res.status(400).json({
                    message: 'completed must be true or false'
                });
            }
            filter.isCompleted = req.query.completed === 'true';
        }

        const tasks = await Task.find(filter).sort({ createdAt: -1 });
        res.status(200).json(tasks);
    } catch (error) {
        handleError(error, res, next);
    }
});

// Get task by ID
router.get('/:id', async (req, res, next) => {
    try {
        const task = await Task.findOne({ _id: req.params.id, user: req.user.id });

        if (!task) {
            return res.status(404).json({
                message: 'Task not found'
            });
        }

        res.status(200).json(task);
    } catch (error) {
        handleError(error, res, next);
    }
});

// Update a task
router.patch('/:id', async (req, res, next) => {
    try {
        const updates = pickFields(req.body || {});

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                message: `Provide at least one field to update: ${ALLOWED_FIELDS.join(', ')}`
            });
        }

        const task = await Task.findOneAndUpdate(
            { _id: req.params.id, user: req.user.id },
            updates,
            {
                new: true,
                runValidators: true
            }
        );

        if (!task) {
            return res.status(404).json({
                message: 'Task not found'
            });
        }

        res.status(200).json(task);
    } catch (error) {
        handleError(error, res, next);
    }
});

// Delete a task
router.delete('/:id', async (req, res, next) => {
    try {
        const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user.id });

        if (!task) {
            return res.status(404).json({
                message: 'Task not found'
            });
        }

        res.status(204).end();
    } catch (error) {
        handleError(error, res, next);
    }
});

module.exports = router;