
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, I18nManager } from 'react-native';
import { Accelerometer } from 'expo-sensors';
import { StatusBar } from 'expo-status-bar';
import { CATEGORIES } from './words';

I18nManager.allowRTL(true);

const ROUND_SECONDS = 60;
const TILT_THRESHOLD = 0.6;
const COOLDOWN_MS = 1100;

export default function App() {
  const [started, setStarted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(ROUND_SECONDS);
  const [score, setScore] = useState(0);
  const [category, setCategory] = useState(Object.keys(CATEGORIES)[0]);
  const [words, setWords] = useState(shuffle([...CATEGORIES[Object.keys(CATEGORIES)[0]]]));
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const lastTrigger = useRef(0);

  useEffect(() => {
    if (!started || paused) return;
    const t = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(t);
          stopSensors();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [started, paused]);

  useEffect(() => {
    if (!started) return;
    Accelerometer.setUpdateInterval(100);
    const sub = Accelerometer.addListener(({ x }) => {
      const now = Date.now();
      if (now - lastTrigger.current < COOLDOWN_MS) return;
      if (x > TILT_THRESHOLD) { lastTrigger.current = now; onCorrect(); }
      else if (x < -TILT_THRESHOLD) { lastTrigger.current = now; onPass(); }
    });
    return () => sub && sub.remove();
  }, [started, idx, score]);

  function stopSensors() { try { Accelerometer.removeAllListeners(); } catch (e) {} }

  function shuffle(list) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function onCorrect() { setScore((s) => s + 1); nextCard(); }
  function onPass() { nextCard(); }

  function nextCard() {
    setIdx((i) => {
      const next = i + 1;
      if (next >= words.length) { setWords((prev) => shuffle(prev)); return 0; }
      return next;
    });
  }

  function resetGame() {
    setStarted(false); setPaused(false);
    setSecondsLeft(ROUND_SECONDS); setScore(0); setIdx(0); stopSensors();
  }

  function startGame() {
    setSecondsLeft(ROUND_SECONDS); setScore(0); setIdx(0); setStarted(true); setPaused(false);
  }

  function changeCategory(name) {
    setCategory(name); setWords(shuffle([...CATEGORIES[name]])); setIdx(0);
  }

  const isOver = secondsLeft <= 0;

  return (
    <View style={styles.container}>
      <StatusBar style="auto" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>טריוויה על המצח</Text>
        <Text style={styles.meta}>
          קטגוריה: <Text style={styles.metaBold}>{category}</Text> • ניקוד: <Text style={styles.metaBold}>{score}</Text>
        </Text>
        <Text style={[styles.timer, isOver && styles.timerOver]}>
          {isOver ? "סיום!" : `${secondsLeft}s`}
        </Text>
      </View>

      {!started && (
        <View style={styles.cardBox}>
          <Text style={styles.cardWord}>מוכן?</Text>
          <Text style={styles.helper}>החזק את הטלפון על המצח. הטה ימינה = נכון, שמאלה = דילוג.</Text>
          <View style={styles.row}>
            {Object.keys(CATEGORIES).map((name) => (
              <TouchableOpacity key={name} style={[styles.smallBtn, category === name && styles.smallBtnActive]} onPress={() => changeCategory(name)}>
                <Text style={[styles.smallBtnText, category === name && styles.smallBtnTextActive]}>{name}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity style={styles.bigBtn} onPress={startGame}>
            <Text style={styles.bigBtnText}>התחל סיבוב</Text>
          </TouchableOpacity>
        </View>
      )}

      {started && !isOver && (
        <View style={styles.cardBox}>
          <Text style={styles.cardWord}>{words[idx]}</Text>
          <View style={styles.row}>
            <TouchableOpacity style={styles.controlBtn} onPress={() => setPaused((p) => !p)}>
              <Text style={styles.controlBtnText}>{paused ? "המשך" : "השהה"}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.controlBtn} onPress={onPass}>
              <Text style={styles.controlBtnText}>דלג</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.controlBtn} onPress={onCorrect}>
              <Text style={styles.controlBtnText}>נכון</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {isOver && (
        <View style={styles.cardBox}>
          <Text style={styles.cardWord}>כל הכבוד!</Text>
          <Text style={styles.helper}>הניקוד שלך: {score}</Text>
          <TouchableOpacity style={styles.bigBtn} onPress={resetGame}>
            <Text style={styles.bigBtnText}>שחק שוב</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0c0f14', alignItems: 'center', justifyContent: 'flex-start', paddingTop: 60 },
  header: { alignItems: 'center', marginBottom: 20 },
  headerTitle: { color: '#fff', fontSize: 24, fontWeight: '700', marginBottom: 6 },
  meta: { color: '#cfd8e3' },
  metaBold: { fontWeight: '700', color: '#fff' },
  timer: { marginTop: 8, fontSize: 22, color: '#a2facf' },
  timerOver: { color: '#ff7675' },
  cardBox: { flex: 1, width: '90%', backgroundColor: '#121622', borderRadius: 16, alignItems: 'center', justifyContent: 'center', padding: 20, gap: 16, borderWidth: 1, borderColor: '#1f2a44' },
  cardWord: { color: '#fff', fontSize: 36, fontWeight: '800', textAlign: 'center' },
  helper: { color: '#96a3b3', textAlign: 'center' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  smallBtn: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: '#2a3550' },
  smallBtnActive: { backgroundColor: '#1e2a44', borderColor: '#3c4f7a' },
  smallBtnText: { color: '#cfd8e3' },
  smallBtnTextActive: { color: '#fff', fontWeight: '700' },
  bigBtn: { backgroundColor: '#4f46e5', paddingVertical: 14, paddingHorizontal: 22, borderRadius: 14, marginTop: 10 },
  bigBtnText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  controlBtn: { backgroundColor: '#243049', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 12 },
  controlBtnText: { color: '#fff', fontWeight: '700' }
});
