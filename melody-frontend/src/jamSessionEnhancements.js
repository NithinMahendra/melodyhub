// jamSessionEnhancements.js
// 🔧 Enhancements for MelodyHub Jam Sessions
// Includes: Playback sync, host throttling, fallback logic, song requests, queue deduplication
// Note: functions that interact with Firestore expect a `db` parameter so this module
// doesn't assume where your Firebase is initialized. Pass the `db` from your app (e.g. the `db` from `App.jsx`).

import { useEffect, useRef, useState } from 'react';
import { doc, updateDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';

// 🕒 1. Playback Sync Drift Correction
export const usePlaybackSync = (playerRef, jamState) => {
  useEffect(() => {
    const syncInterval = setInterval(() => {
      if (!playerRef?.current || !jamState || !jamState.lastSync) return;
      const currentTime = typeof playerRef.current.getCurrentTime === 'function'
        ? playerRef.current.getCurrentTime()
        : 0;
      // lastSync may be a Firestore Timestamp or a millis number
      const lastSyncMillis = jamState.lastSync && jamState.lastSync.toMillis ? jamState.lastSync.toMillis() : jamState.lastSync;
      const expectedTime = (Date.now() - lastSyncMillis) / 1000 + (jamState.currentTime || 0);
      const drift = Math.abs(currentTime - expectedTime);
      if (drift > 0.5 && typeof playerRef.current.seekTo === 'function') {
        // Some players use seekTo(seconds, allowSeekAhead)
        try {
          playerRef.current.seekTo(expectedTime, true);
        } catch (e) {
          // Fallback: try numeric seek (some players expose different methods)
          if (typeof playerRef.current.seek === 'function') {
            playerRef.current.seek(expectedTime);
          }
        }
      }
    }, 5000); // sync every 5s

    return () => clearInterval(syncInterval);
  }, [jamState, playerRef]);
};

// 🧠 2. Host Action Throttling with Queue
export const useHostActionQueue = () => {
  const hostActionQueue = useRef([]);
  const [isProcessingAction, setIsProcessingAction] = useState(false);

  const processHostAction = async (actionFn) => {
    if (isProcessingAction) {
      hostActionQueue.current.push(actionFn);
      return;
    }
    setIsProcessingAction(true);
    try {
      await actionFn();
    } catch (err) {
      console.error('Host action failed', err);
    }
    setTimeout(() => {
      setIsProcessingAction(false);
      if (hostActionQueue.current.length > 0) {
        const next = hostActionQueue.current.shift();
        processHostAction(next);
      }
    }, 1000); // throttle window
  };

  return processHostAction;
};

// 🧑‍🎤 3. Host Fallback Logic
// sessionId: string, participants: array, db: Firestore
export const assignNewHost = async (sessionId, participants, db) => {
  if (!db) throw new Error('Firestore `db` is required for assignNewHost');
  const activeUsers = (participants || []).filter(p => Date.now() - (p.lastActive || 0) < 30000);
  if (activeUsers.length > 0) {
    try {
      await updateDoc(doc(db, 'jamSessions', sessionId), { hostId: activeUsers[0].id });
    } catch (err) {
      console.error('Failed to assign new host', err);
    }
  }
};

// 🎶 4. Song Request Queue for Participants
// sessionId: string, song: object|string, userId: string, db: Firestore
export const requestSong = async (sessionId, song, userId, db) => {
  if (!db) throw new Error('Firestore `db` is required for requestSong');
  try {
    await addDoc(collection(db, 'jamSessions', sessionId, 'requests'), {
      song,
      requestedBy: userId,
      timestamp: serverTimestamp()
    });
  } catch (err) {
    console.error('Failed to request song', err);
  }
};

// 🧹 5. Queue Deduplication with Timestamp
// sessionId: string, song: { id, ... }, queue: array, db: Firestore
export const addToQueue = async (sessionId, song, queue = [], db) => {
  if (!db) throw new Error('Firestore `db` is required for addToQueue');
  try {
    const existing = (queue || []).find(q => q.id === song.id);
    if (!existing || Date.now() - (existing.addedAt || 0) > 60000) {
      await addDoc(collection(db, 'jamSessions', sessionId, 'queue'), {
        ...song,
        addedAt: Date.now()
      });
    }
  } catch (err) {
    console.error('Failed to add to queue', err);
  }
};

export default {
  usePlaybackSync,
  useHostActionQueue,
  assignNewHost,
  requestSong,
  addToQueue
};
