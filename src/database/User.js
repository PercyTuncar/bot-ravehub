// src/database/User.js
import mongoose from 'mongoose'

// Sub-esquema para un warn individual
const warnSchema = new mongoose.Schema({
  reason:   { type: String, default: 'Sin motivo especificado' },
  adminJid: { type: String, required: true },
  chatJid:  { type: String, required: true },
  date:     { type: Date,   default: Date.now }
}, { _id: true })

const userSchema = new mongoose.Schema({
  jid:        { type: String, required: true, unique: true, index: true },
  jidAlt:     { type: String, default: null, index: true },
  pushName:   { type: String, default: '' },
  msgCount:   { type: Number, default: 0 },
  wallet:     { type: Number, default: 1000 },
  life:       { type: Number, default: 100 },
  maxLife:    { type: Number, default: 100 },
  level:      { type: Number, default: 1 },
  xp:         { type: Number, default: 0 },
  warns:      { type: [warnSchema], default: [] },
  isBanned:   { type: Boolean, default: false },
  createdAt:  { type: Date, default: Date.now },
  updatedAt:  { type: Date, default: Date.now }
})

userSchema.index({ msgCount: -1 })

userSchema.pre('save', function (next) {
  this.updatedAt = new Date()
  next()
})

export default mongoose.model('User', userSchema)