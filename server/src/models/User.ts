import mongoose, { Document, Model, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';

/**
 * User Interface
 */
export interface IUser {
    email: string;
    password: string;
    name: string;
    role: 'admin' | 'viewer';
    isActive: boolean;
    lastLoginAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

/**
 * User Document Interface (includes methods)
 */
export interface IUserDocument extends IUser, Document {
    comparePassword(candidatePassword: string): Promise<boolean>;
}

/**
 * User Model Interface (includes statics)
 */
export interface IUserModel extends Model<IUserDocument> {
    findByEmail(email: string): Promise<IUserDocument | null>;
}

/**
 * User Schema
 */
const userSchema = new Schema<IUserDocument, IUserModel>(
    {
        email: {
            type: String,
            required: [true, 'Email is required'],
            unique: true,
            lowercase: true,
            trim: true,
            match: [/^\S+@\S+\.\S+$/, 'Please use a valid email address'],
        },
        password: {
            type: String,
            required: [true, 'Password is required'],
            minlength: [6, 'Password must be at least 6 characters'],
            select: false, // Don't include password by default in queries
        },
        name: {
            type: String,
            required: [true, 'Name is required'],
            trim: true,
            maxlength: [100, 'Name cannot exceed 100 characters'],
        },
        role: {
            type: String,
            enum: ['admin', 'viewer'],
            default: 'viewer',
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        lastLoginAt: {
            type: Date,
        },
    },
    {
        timestamps: true,
    }
);

/**
 * Pre-save middleware to hash password
 */
userSchema.pre('save', async function (next) {
    // Only hash password if it's modified
    if (!this.isModified('password')) {
        return next();
    }

    try {
        // Generate salt and hash
        const salt = await bcrypt.genSalt(12);
        this.password = await bcrypt.hash(this.password, salt);
        next();
    } catch (error) {
        next(error as Error);
    }
});

/**
 * Instance method to compare passwords
 */
userSchema.methods.comparePassword = async function (
    candidatePassword: string
): Promise<boolean> {
    return bcrypt.compare(candidatePassword, this.password);
};

/**
 * Static method to find user by email
 */
userSchema.statics.findByEmail = function (
    email: string
): Promise<IUserDocument | null> {
    return this.findOne({ email: email.toLowerCase() }).select('+password');
};

// Create indexes
userSchema.index({ email: 1 });
userSchema.index({ role: 1 });

// Export model
export const User = mongoose.model<IUserDocument, IUserModel>('User', userSchema);

export default User;
