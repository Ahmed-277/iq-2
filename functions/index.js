const functions = require("firebase-functions");
const admin = require("firebase-admin");
admin.initializeApp();

const db = admin.firestore();

exports.onGameCreated = functions.firestore
  .document('games/{gameId}')
  .onCreate(async (snap, context) => {
    const game = snap.data();
    if (!game || !game.category) return null;

    const category = String(game.category);
    const score = Number(game.score || 0);
    const userId = game.userId || null;
    const displayName = game.displayName || null;
    const createdAt = game.createdAt ? (game.createdAt._seconds ? admin.firestore.Timestamp.fromMillis(game.createdAt._seconds * 1000) : admin.firestore.Timestamp.now()) : admin.firestore.Timestamp.now();

    // update leaderboards/{category}
    const lbRef = db.collection('leaderboards').doc(category);
    await db.runTransaction(async tx => {
      const lbDoc = await tx.get(lbRef);
      let top = [];
      let gamesCount = 0;
      if (lbDoc.exists) {
        const d = lbDoc.data();
        top = Array.isArray(d.top) ? d.top.slice() : [];
        gamesCount = Number(d.gamesCount || 0);
      }

      gamesCount += 1;

      if (userId) {
        const idx = top.findIndex(t => t.userId === userId);
        if (idx >= 0) {
          if ((top[idx].bestScore || 0) < score) {
            top[idx].bestScore = score;
            top[idx].lastPlayed = createdAt;
          }
        } else {
          top.push({ userId, displayName, bestScore: score, lastPlayed: createdAt });
        }
      } else {
        top.push({ userId: null, displayName: displayName || "زائر", bestScore: score, lastPlayed: createdAt });
      }

      top.sort((a, b) => (b.bestScore || 0) - (a.bestScore || 0));
      if (top.length > 200) top = top.slice(0, 200);

      tx.set(lbRef, { top, gamesCount, updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
    });

    // Update user aggregates (totalScore, bestScore)
    if (userId) {
      const userRef = db.collection('users').doc(userId);
      await db.runTransaction(async tx => {
        const userSnap = await tx.get(userRef);
        const prev = userSnap.exists ? userSnap.data() : { totalScore: 0, bestScore: 0 };
        const newTotal = (Number(prev.totalScore || 0) + score);
        const newBest = Math.max(Number(prev.bestScore || 0), score);
        tx.set(userRef, { totalScore: newTotal, bestScore: newBest, lastPlayed: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
      });
    }

    return null;
  });
