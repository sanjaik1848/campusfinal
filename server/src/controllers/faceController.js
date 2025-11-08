const User = require('../models/User');

// NOTE: In production, you would compute embeddings from the provided image.
// Here we accept an embedding array directly to keep scope manageable.

exports.enroll = async (req, res) => {
  const { embedding } = req.body; // array of numbers
  if (!Array.isArray(embedding) || embedding.length === 0) {
    return res.status(400).json({ message: 'Invalid embedding' });
  }
  const user = await User.findByIdAndUpdate(req.user.id, { faceEmbedding: embedding }, { new: true });
  res.json({ message: 'Face enrolled', hasEmbedding: !!user.faceEmbedding });
};

exports.verify = async (req, res) => {
  const { embedding, threshold = 0.8 } = req.body;
  if (!Array.isArray(embedding) || embedding.length === 0) {
    return res.status(400).json({ message: 'Invalid embedding' });
  }
  const user = await User.findById(req.user.id);
  if (!user?.faceEmbedding) return res.status(404).json({ message: 'No enrolled face' });

  // Cosine similarity
  const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  const norm = (a) => Math.sqrt(a.reduce((s, v) => s + v * v, 0));
  const sim = dot(embedding, user.faceEmbedding) / (norm(embedding) * norm(user.faceEmbedding));
  const matched = sim >= threshold;
  res.json({ matched, confidence: sim });
};