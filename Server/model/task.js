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
            trim: true
        },
        isCompleted: {
            type: Boolean,
            default: false
        },
        dueDate: {
            type: Date
        }
    },
    {
        timestamps: true, // adds createdAt and updatedAt automatically
        toJSON: {
            virtuals: true, // exposes id (string form of _id)
            transform: (document, result) => {
                delete result._id;
                delete result.__v;
                return result;
            }
        }
    }
);

module.exports = mongoose.model('Task', taskSchema);