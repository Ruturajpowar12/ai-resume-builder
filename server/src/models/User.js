import mongoose from 'mongoose';

const profileSchema = new mongoose.Schema({
  fullName: { type: String, default: '', trim: true, maxlength: 80 },
  email: { type: String, default: '', trim: true, lowercase: true, maxlength: 254 },
  phone: { type: String, default: '', trim: true, maxlength: 40 },
  location: { type: String, default: '', trim: true, maxlength: 120 },
  profession: { type: String, default: '', trim: true, maxlength: 160 },
  linkedin: { type: String, default: '', trim: true, maxlength: 500 },
  website: { type: String, default: '', trim: true, maxlength: 500 },
}, { _id: false });

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    password: {
      type: String,
      required: true,
      minlength: 8,
      select: false,
    },
    passwordResetTokenHash: { type: String, select: false },
    passwordResetExpiresAt: { type: Date, select: false },
    profile: { type: profileSchema, default: () => ({}) },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_document, value) {
        delete value.password;
        delete value.__v;
        return value;
      },
    },
  },
);

const User = mongoose.model('User', userSchema);

export default User;
