import mongoose from 'mongoose';

const trackSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  originalName: { type: String, required: true },
  storageName: { type: String, required: true, unique: true },
  mimeType: { type: String, required: true },
  size: { type: Number, required: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
}, { timestamps: true });

export const Track = mongoose.model('Track', trackSchema);
