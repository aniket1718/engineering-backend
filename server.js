import dns from 'node:dns';
dns.setDefaultResultOrder('ipv4first'); // Fix for hotspot connection issues

import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';

const app = express(); // <--- THIS WAS MISSING
app.use(cors());
app.use(express.json());

// 1. DATABASE CONNECTION
const MONGO_URI = "mongodb://aniketkaware57_db_user:9850600442@ac-3fzzl8y-shard-00-00.sfn5mvk.mongodb.net:27017,ac-3fzzl8y-shard-00-01.sfn5mvk.mongodb.net:27017,ac-3fzzl8y-shard-00-02.sfn5mvk.mongodb.net:27017/EduCompare?ssl=true&replicaSet=atlas-6biola-shard-0&authSource=admin&appName=Cluster0";

mongoose.connect(MONGO_URI)
  .then(() => console.log("✅ MongoDB Connected"))
  .catch(err => console.error("❌ Connection Error:", err.message));

// 2. MODELS
const Branch = mongoose.models.Branches || mongoose.model('Branches', new mongoose.Schema({}, { strict: false }), 'branches');
const User = mongoose.models.Users || mongoose.model('Users', new mongoose.Schema({}, { strict: false, timestamps: true }), 'users');

// 3. COMPARISON ROUTE
app.post('/api/compare', async (req, res) => {
  try {
    const { branch1, branch2 } = req.body;

    const [b1, b2] = await Promise.all([
      Branch.findOne({ name: branch1 }).lean(),
      Branch.findOne({ name: branch2 }).lean()
    ]);

    if (!b1 || !b2) {
      return res.status(404).json({ error: 'Select valid branches' });
    }

    const formatAllFields = (obj, parentKey = '') => {
      let fields = [];
      for (const [key, value] of Object.entries(obj)) {
        if (['_id', '__v', 'name', 'branch_id'].includes(key)) continue;

        const label = (parentKey + key)
          .replace(/_/g, ' ')
          .replace(/\b\w/g, l => l.toUpperCase());

        if (Array.isArray(value)) {
          fields.push(`🔹 **${label}**: ${value.join(', ')}`);
        } 
        else if (value && typeof value === 'object') {
          fields = fields.concat(formatAllFields(value, key + ' '));
        } 
        else {
          fields.push(`🔹 **${label}**: ${value}`);
        }
      }
      return fields;
    };

    const result = `
🏆 **${b1.name.toUpperCase()}**
${formatAllFields(b1).join('\n')}

-------------------------------------------

🏆 **${b2.name.toUpperCase()}**
${formatAllFields(b2).join('\n')}
    `.trim();

    res.json({ result });

  } catch (err) {
    res.status(500).json({ error: "Server Error: " + err.message });
  }
});

// 4. OTHER ROUTES
app.get('/api/branches', async (req, res) => {
  try {
    const data = await Branch.find({}, { name: 1 });
    res.json(data);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/save-user', async (req, res) => {
  try {
    await User.create(req.body);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

const PORT = 8000;
app.listen(PORT, '0.0.0.0', () => console.log(`🚀 Server active on port ${PORT}`));