const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, 'Title is required'],
            trim: true,
            maxlength: [100, 'Title must not be more than 100 characters']
        },
        description: {
            type: String,
            trim: true,
            maxlength: [1000, 'Description must not be more than 1000 characters']
        },
        isCompleted: {
            type: Boolean,
            default: false
        },
        dueDate: {
            type: Date
        },
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        }
    },
    {
        timestamps: true, // adds createdAt and updatedAt automatically
        toJSON: {
            virtuals: true, // exposes id (string form of _id)
            transform: (document, result) => {
                delete result._id;
                delete result.__v;
                delete result.user;
                return result;
            }
        }
    }
);

module.exports = mongoose.model('Task', taskSchema);