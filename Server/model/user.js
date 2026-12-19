const mongoose=require('mongoose');
const bcrypt=require('bcrypt');

const UserSchema = new mongoose.Schema({
    username: {
        type: String,
        required: [true, 'Username is required'],
        trim: true,
        minlength: [3, 'Username must be at least 3 characters'],
        maxlength: [30, 'Username must not be more than 30 characters'],
        match: [/^[a-zA-Z0-9_]+$/, 'Username may contain only letters, numbers, and underscores'],
        unique: true
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        trim: true,
        lowercase: true,
        match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
        unique: true
    },
    password: {
        type: String,
        required: [true, 'Password is required'],
        minlength: [8, 'Password must be at least 8 characters'],
        select: false
    },
});

// Hash password before save
UserSchema.pre('save', async function () {
    if(!this.isModified('password')) return;
    this.password=await bcrypt.hash(this.password,10);
    
});

// compare password
UserSchema.methods.comparePassword=function(candidate){
    return bcrypt.compare(candidate, this.password);
};

module.exports=mongoose.model('User', UserSchema);