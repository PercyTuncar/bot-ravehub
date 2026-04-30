// src/database/Group.js
import mongoose from 'mongoose'

const groupSchema = new mongoose.Schema({
  jid:             { type: String, required: true, unique: true, index: true },
  name:            { type: String, default: '' },
  prefixOverride:  { type: String, default: null },
  antiLink:        { type: Boolean, default: false },
  antiSpam:        { type: Boolean, default: false },
  welcomeMsg:      { type: String, default: null },
  active:          { type: Boolean, default: true },  // true = bot activo en el grupo
  createdAt:       { type: Date, default: Date.now }
})

export default mongoose.model('Group', groupSchema)