import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Speech from 'expo-speech';
import { Profile, expensesOf, goalPerMonth, inr, insights, leftOf, nemoReply, safeDaily, savingsRate } from './src/finance';

const C = { bg: '#07131F', card: '#0E2233', card2: '#123049', text: '#F2F8FC', muted: '#9DB8C8', teal: '#2DD4BF', coral: '#FF8A65', gold: '#FFC857', line: '#1D3D55' };
type Tab = 'home' | 'chat' | 'plan';
type Msg = { from: 'nemo' | 'me'; text: string };
const KEY = 'nemo-profile-v1';
const num = (s: string) => Number(s.replace(/[^0-9.]/g, '')) || 0;

function Field({ label, value, onChange, keyboard = 'default', secure = false, placeholder }: any) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput value={value} onChangeText={onChange} keyboardType={keyboard} secureTextEntry={secure}
        placeholder={placeholder} placeholderTextColor="#5E7C90" style={s.input} />
    </View>
  );
}
const Btn = ({ title, onPress, ghost = false }: any) => (
  <Pressable onPress={onPress} style={({ pressed }) => [s.btn, ghost && s.btnGhost, pressed && { opacity: 0.75 }]}>
    <Text style={[s.btnText, ghost && { color: C.teal }]}>{title}</Text>
  </Pressable>
);

export default function App() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [tab, setTab] = useState<Tab>('home');
  const [step, setStep] = useState(0); // 0 auth, 1 about, 2 money, 3 goal
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [authErr, setAuthErr] = useState('');
  const [f, setF] = useState({ name: '', age: '', income: '', rent: '', food: '', travel: '', bills: '', fun: '', other: '', goalName: '', goalAmount: '', goalMonths: '12' });
  const set = (k: string) => (v: string) => setF(prev => ({ ...prev, [k]: v }));
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState('');
  const [listening, setListening] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then(raw => {
      if (raw) { const p = JSON.parse(raw); setProfile(p); setMsgs([{ from: 'nemo', text: nemoReply(p, 'hello') }]); }
    }).finally(() => setLoading(false));
  }, []);

  const finish = async (demo?: Profile) => {
    const p: Profile = demo ?? {
      name: f.name.trim() || 'Friend', age: num(f.age), income: num(f.income),
      rent: num(f.rent), food: num(f.food), travel: num(f.travel), bills: num(f.bills), fun: num(f.fun), other: num(f.other),
      goalName: f.goalName.trim() || 'My goal', goalAmount: num(f.goalAmount), goalMonths: Math.max(1, num(f.goalMonths)),
    };
    await AsyncStorage.setItem(KEY, JSON.stringify(p));
    setProfile(p); setMsgs([{ from: 'nemo', text: nemoReply(p, 'hello') }]); setTab('home');
  };

  const ask = (text: string) => {
    if (!profile || !text.trim()) return;
    const reply = nemoReply(profile, text);
    setMsgs(m => [...m, { from: 'me', text }, { from: 'nemo', text: reply }]);
    setDraft('');
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
    return reply;
  };

  const speak = (text: string) => { Speech.stop(); Speech.speak(text, { rate: 0.98 }); };

  const voice = () => {
    // Real speech recognition on web; on native, guide + speak (Expo Go has no built-in STT).
    const SR = Platform.OS === 'web' ? ((globalThis as any).SpeechRecognition || (globalThis as any).webkitSpeechRecognition) : null;
    if (SR) {
      const rec = new SR(); rec.lang = 'en-IN'; setListening(true);
      rec.onresult = (e: any) => { const t = e.results[0][0].transcript; const r = ask(t); if (r) speak(r); };
      rec.onend = () => setListening(false); rec.onerror = () => setListening(false);
      rec.start();
    } else if (profile) {
      const r = nemoReply(profile, 'how much can I spend daily');
      setMsgs(m => [...m, { from: 'nemo', text: 'Voice input needs the web build or a dev build with speech recognition. Meanwhile, here is your daily answer: ' + r }]);
      speak(r);
    }
  };

  const cats = useMemo(() => profile ? [
    ['Rent', profile.rent, C.teal], ['Food', profile.food, C.coral], ['Travel', profile.travel, C.gold],
    ['Bills', profile.bills, '#7DD3FC'], ['Fun', profile.fun, '#F472B6'], ['Other', profile.other, '#A78BFA'],
  ] as [string, number, string][] : [], [profile]);

  if (loading) return <View style={[s.screen, s.center]}><ActivityIndicator color={C.teal} size="large" /><Text style={s.muted}>Waking Nemo…</Text></View>;

  if (!profile) {
    return (
      <View style={s.screen}><StatusBar style="light" />
        <ScrollView contentContainerStyle={s.pad}>
          <View style={s.hero}><Text style={s.logo}>🐠</Text><Text style={s.title}>Nemo</Text>
            <Text style={s.sub}>Your AI personal finance companion. Know where your money goes, what you can spend, and how fast your goal arrives.</Text></View>
          <View style={s.dots}>{[0, 1, 2, 3].map(i => <View key={i} style={[s.dot, step === i && s.dotOn]} />)}</View>

          {step === 0 && <>
            <Text style={s.h2}>Welcome</Text>
            <Field label="Email" value={email} onChange={setEmail} keyboard="email-address" placeholder="you@example.com" />
            <Field label="Password" value={password} onChange={setPassword} secure placeholder="Minimum 6 characters" />
            {!!authErr && <Text style={s.err}>{authErr}</Text>}
            <Btn title="Continue" onPress={() => {
              if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return setAuthErr('Enter a valid email.');
              if (password.length < 6) return setAuthErr('Password needs at least 6 characters.');
              setAuthErr(''); setStep(1);
            }} />
            <Text style={s.note}>Prototype auth: your profile is stored only on this device.</Text>
          </>}

          {step === 1 && <>
            <Text style={s.h2}>About you</Text>
            <Field label="Your name" value={f.name} onChange={set('name')} placeholder="Kailash" />
            <Field label="Age" value={f.age} onChange={set('age')} keyboard="numeric" placeholder="22" />
            <Btn title="Next" onPress={() => f.name.trim() && num(f.age) > 0 ? setStep(2) : setAuthErr('Name and age, please.')} />
            {!!authErr && <Text style={s.err}>{authErr}</Text>}
          </>}

          {step === 2 && <>
            <Text style={s.h2}>Your monthly money (₹)</Text>
            <Field label="Monthly income" value={f.income} onChange={set('income')} keyboard="numeric" placeholder="60000" />
            <Field label="Rent / home" value={f.rent} onChange={set('rent')} keyboard="numeric" placeholder="15000" />
            <Field label="Food" value={f.food} onChange={set('food')} keyboard="numeric" placeholder="9000" />
            <Field label="Travel" value={f.travel} onChange={set('travel')} keyboard="numeric" placeholder="3000" />
            <Field label="Bills & subscriptions" value={f.bills} onChange={set('bills')} keyboard="numeric" placeholder="4000" />
            <Field label="Fun & shopping" value={f.fun} onChange={set('fun')} keyboard="numeric" placeholder="6000" />
            <Field label="Other" value={f.other} onChange={set('other')} keyboard="numeric" placeholder="2000" />
            <Btn title="Next" onPress={() => num(f.income) > 0 ? setStep(3) : setAuthErr('Income is needed for real insights.')} />
            {!!authErr && <Text style={s.err}>{authErr}</Text>}
          </>}

          {step === 3 && <>
            <Text style={s.h2}>One goal Nemo should guard</Text>
            <Field label="Goal name" value={f.goalName} onChange={set('goalName')} placeholder="MacBook / Trip / Emergency fund" />
            <Field label="Goal amount (₹)" value={f.goalAmount} onChange={set('goalAmount')} keyboard="numeric" placeholder="120000" />
            <Field label="In how many months?" value={f.goalMonths} onChange={set('goalMonths')} keyboard="numeric" placeholder="12" />
            <Btn title="Meet Nemo 🐠" onPress={() => finish()} />
            <Btn ghost title="Use demo profile" onPress={() => finish({ name: 'Kailash', age: 22, income: 60000, rent: 15000, food: 9000, travel: 3000, bills: 4000, fun: 6000, other: 2000, goalName: 'Emergency fund', goalAmount: 120000, goalMonths: 12 })} />
          </>}
          {step > 0 && <Btn ghost title="Back" onPress={() => setStep(step - 1)} />}
        </ScrollView>
      </View>
    );
  }

  const left = leftOf(profile), rate = savingsRate(profile);
  return (
    <View style={s.screen}><StatusBar style="light" />
      <View style={s.header}>
        <Text style={s.headerTitle}>🐠 Nemo</Text>
        <Pressable onPress={async () => { await AsyncStorage.removeItem(KEY); setProfile(null); setStep(0); }}>
          <Text style={{ color: C.coral, fontWeight: '700' }}>Reset</Text></Pressable>
      </View>

      {tab === 'home' && (
        <ScrollView contentContainerStyle={s.pad}>
          <Text style={s.h1}>Hi {profile.name} 👋</Text>
          <Text style={s.sub}>Age {profile.age} · Income {inr(profile.income)}/month</Text>
          <View style={s.bigCard}>
            <Text style={s.labelLight}>LEFT AFTER EXPENSES</Text>
            <Text style={s.bigMoney}>{inr(left)}</Text>
            <Text style={s.sub}>You keep {rate}% · Safe daily spend {inr(safeDaily(profile))}</Text>
            <View style={s.bar}><View style={[s.barFill, { width: `${Math.max(0, Math.min(100, rate))}%` }]} /></View>
          </View>
          <Text style={s.h2}>Where it goes</Text>
          {cats.map(([name, v, color]) => (
            <View key={name} style={s.row}>
              <Text style={s.rowName}>{name}</Text>
              <View style={s.miniBar}><View style={{ height: 8, borderRadius: 4, backgroundColor: color, width: `${profile.income ? Math.min(100, v / profile.income * 100) : 0}%` }} /></View>
              <Text style={s.rowVal}>{inr(v)}</Text>
            </View>
          ))}
          <Text style={s.h2}>Nemo insights</Text>
          {insights(profile).map((t, i) => (
            <Pressable key={i} style={s.card} onPress={() => speak(t)}>
              <Text style={s.cardText}>💡 {t}</Text><Text style={s.tap}>Tap to hear Nemo</Text>
            </Pressable>
          ))}
          <Btn title="Ask Nemo anything" onPress={() => setTab('chat')} />
        </ScrollView>
      )}

      {tab === 'plan' && (
        <ScrollView contentContainerStyle={s.pad}>
          <Text style={s.h1}>{profile.goalName}</Text>
          <View style={s.bigCard}>
            <Text style={s.labelLight}>TARGET</Text><Text style={s.bigMoney}>{inr(profile.goalAmount)}</Text>
            <Text style={s.sub}>{inr(goalPerMonth(profile))}/month for {profile.goalMonths} months</Text>
            <Text style={[s.sub, { color: left >= goalPerMonth(profile) ? C.teal : C.coral, fontWeight: '800' }]}>
              {left >= goalPerMonth(profile) ? `✅ On track — ${inr(left - goalPerMonth(profile))} still free monthly` : `⚠️ Short by ${inr(goalPerMonth(profile) - left)}/month`}
            </Text>
          </View>
          <Text style={s.h2}>50 / 30 / 20 check</Text>
          {[['Needs (50%)', profile.rent + profile.food + profile.travel + profile.bills, profile.income * 0.5],
            ['Wants (30%)', profile.fun + profile.other, profile.income * 0.3],
            ['Savings (20%)', Math.max(left, 0), profile.income * 0.2]].map(([n, v, target]: any) => (
            <View key={n} style={s.card}><Text style={s.cardText}>{n}: {inr(v)} <Text style={s.muted}>/ target {inr(target)}</Text></Text></View>
          ))}
          <Text style={s.h2}>Emergency fund</Text>
          <View style={s.card}><Text style={s.cardText}>3 months of expenses = {inr(expensesOf(profile) * 3)}. {left > 0 ? `At ${inr(left)}/month, that's about ${Math.ceil(expensesOf(profile) * 3 / left)} months.` : 'Fix overspending first.'}</Text></View>
          <Btn title="Plan it with Nemo" onPress={() => { setTab('chat'); ask('Can I afford my goal?'); }} />
        </ScrollView>
      )}

      {tab === 'chat' && (
        <View style={{ flex: 1 }}>
          <ScrollView ref={scrollRef} contentContainerStyle={s.pad}>
            {msgs.map((m, i) => (
              <Pressable key={i} onPress={() => m.from === 'nemo' && speak(m.text)}
                style={[s.bubble, m.from === 'me' ? s.me : s.nemo]}>
                <Text style={s.bubbleText}>{m.from === 'nemo' ? '🐠 ' : ''}{m.text}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <View style={s.chips}>
            {['How much can I spend daily?', 'Can I afford my goal?', 'Where should I cut?', 'How much should I save?'].map(q => (
              <Pressable key={q} style={s.chip} onPress={() => ask(q)}><Text style={s.chipText}>{q}</Text></Pressable>
            ))}
          </View>
          <View style={s.composer}>
            <Pressable style={[s.mic, listening && { backgroundColor: C.coral }]} onPress={voice}>
              <Text style={{ fontSize: 20 }}>{listening ? '🔴' : '🎙️'}</Text></Pressable>
            <TextInput value={draft} onChangeText={setDraft} placeholder="Ask Nemo…" placeholderTextColor="#5E7C90"
              style={s.chatInput} onSubmitEditing={() => ask(draft)} returnKeyType="send" />
            <Pressable style={s.send} onPress={() => { const r = ask(draft); if (r) speak(r); }}><Text style={{ fontSize: 18 }}>➤</Text></Pressable>
          </View>
        </View>
      )}

      <View style={s.tabs}>
        {([['home', '🏠 Home'], ['chat', '🐠 Nemo'], ['plan', '🎯 Plan']] as [Tab, string][]).map(([t, label]) => (
          <Pressable key={t} style={s.tab} onPress={() => setTab(t)}>
            <Text style={[s.tabText, tab === t && { color: C.teal }]}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg }, center: { alignItems: 'center', justifyContent: 'center', gap: 12 },
  pad: { padding: 20, paddingBottom: 36 }, muted: { color: C.muted },
  hero: { alignItems: 'center', marginVertical: 26 }, logo: { fontSize: 64 },
  title: { color: C.text, fontSize: 44, fontWeight: '900' }, sub: { color: C.muted, fontSize: 15, lineHeight: 22, textAlign: 'center' },
  h1: { color: C.text, fontSize: 30, fontWeight: '900', marginBottom: 4 },
  h2: { color: C.text, fontSize: 20, fontWeight: '800', marginVertical: 16 },
  label: { color: C.muted, fontWeight: '700', marginBottom: 6 }, labelLight: { color: C.teal, fontWeight: '900', letterSpacing: 1 },
  input: { backgroundColor: C.card, color: C.text, borderColor: C.line, borderWidth: 1, borderRadius: 14, padding: 15, fontSize: 16 },
  btn: { backgroundColor: C.teal, borderRadius: 16, padding: 16, alignItems: 'center', marginVertical: 8 },
  btnGhost: { backgroundColor: 'transparent', borderColor: C.teal, borderWidth: 1 },
  btnText: { color: '#04231E', fontWeight: '900', fontSize: 16 }, err: { color: C.coral, marginVertical: 8 },
  note: { color: C.muted, textAlign: 'center', marginTop: 10, fontSize: 12 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.line }, dotOn: { backgroundColor: C.teal, width: 24 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 52, paddingBottom: 10 },
  headerTitle: { color: C.text, fontSize: 22, fontWeight: '900' },
  bigCard: { backgroundColor: C.card2, borderRadius: 24, padding: 22, marginVertical: 16, borderColor: C.line, borderWidth: 1 },
  bigMoney: { color: C.text, fontSize: 42, fontWeight: '900', marginVertical: 6 },
  bar: { height: 10, backgroundColor: C.bg, borderRadius: 5, marginTop: 14, overflow: 'hidden' },
  barFill: { height: 10, backgroundColor: C.teal, borderRadius: 5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  rowName: { color: C.text, width: 64, fontWeight: '700' }, rowVal: { color: C.muted, width: 82, textAlign: 'right' },
  miniBar: { flex: 1, height: 8, backgroundColor: C.card, borderRadius: 4, overflow: 'hidden' },
  card: { backgroundColor: C.card, borderRadius: 18, padding: 16, marginBottom: 10, borderColor: C.line, borderWidth: 1 },
  cardText: { color: C.text, fontSize: 15, lineHeight: 22 }, tap: { color: C.muted, fontSize: 11, marginTop: 6 },
  bubble: { maxWidth: '86%', borderRadius: 20, padding: 14, marginBottom: 10 },
  me: { alignSelf: 'flex-end', backgroundColor: C.teal }, nemo: { alignSelf: 'flex-start', backgroundColor: C.card },
  bubbleText: { color: C.text, fontSize: 15, lineHeight: 22 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 14 },
  chip: { borderColor: C.teal, borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  chipText: { color: C.teal, fontSize: 12, fontWeight: '700' },
  composer: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14 },
  mic: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.card2, alignItems: 'center', justifyContent: 'center' },
  chatInput: { flex: 1, backgroundColor: C.card, color: C.text, borderRadius: 24, paddingHorizontal: 16, paddingVertical: 13, fontSize: 15 },
  send: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.teal, alignItems: 'center', justifyContent: 'center' },
  tabs: { flexDirection: 'row', borderTopColor: C.line, borderTopWidth: 1, backgroundColor: '#0A1C2B', paddingBottom: 18, paddingTop: 10 },
  tab: { flex: 1, alignItems: 'center' }, tabText: { color: C.muted, fontWeight: '800', fontSize: 15 },
});
