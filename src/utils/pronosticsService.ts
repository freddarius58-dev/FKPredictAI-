import AsyncStorage from '@react-native-async-storage/async-storage';
import { ajouterAnalyseHistorique } from './historiqueStore';

const API_FOOTBALL_KEY = '1481de00d9ff69a687be59c026038acb';
const GEMINI_API_KEY = 'AQ.Ab8RN6LmhOCzKZuQfysY2Ggwbo1hSFScsEyXG8Q94m7CtXBb2Q';
const CLE_COUPONS = '@fkpredictai_coupons_jour';
export const STATUTS_LIVE = new Set('1H,2H,HT,ET,P,BT'.split(','));

export const FILTRES = [
  { id: 'LIVE', label: '🔴 EN DIRECT', countries: '' },
  { id: 'ALL', label: '🌍 Tous (D1/D2/D3)', countries: '' },
  { id: 'CI', label: "🇨🇮 Côte d'Ivoire", countries: 'Ivory-Coast' },
  { id: 'EN', label: '🏴󠁧󠁢󠁥󠁮󠁧󠁿 Angleterre', countries: 'England' },
  { id: 'FR', label: '🇫🇷 France', countries: 'France' },
  { id: 'ES', label: '🇪🇸 Espagne', countries: 'Spain' },
  { id: 'IT', label: '🇮🇹 Italie', countries: 'Italy' },
  { id: 'DE', label: '🇩🇪 Allemagne', countries: 'Germany' },
  { id: 'AF', label: '🌍 Afrique', countries: 'Morocco,Egypt,Tunisia,Algeria,Nigeria,Ghana,Senegal,Cameroon' },
];

export const chargerCouponsJour = async () => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const json = await AsyncStorage.getItem(CLE_COUPONS);
    if (json) {
      const data = JSON.parse(json);
      if (data.date === today) return data;
    }
  } catch (e) {}
  return null;
};

export const fetchMatchsPronostics = async () => {
  const today = new Date().toISOString().split('T')[0];
  const host = 'v3.football.' + 'api-sports.io';
  const res = await fetch('https:/' + '/' + host + '/fixtures?date=' + today, {
    headers: { 'x-apisports-key': API_FOOTBALL_KEY },
  });
  const data = await res.json();
  if (!data.response) return [];
  return [...data.response].sort((a: any, b: any) => {
    const aLive = STATUTS_LIVE.has(a.fixture.status.short);
    const bLive = STATUTS_LIVE.has(b.fixture.status.short);
    if (aLive !== bLive) return aLive ? -1 : 1;
    const aCI = a.league.country === 'Ivory-Coast';
    const bCI = b.league.country === 'Ivory-Coast';
    return aCI === bCI ? 0 : aCI ? -1 : 1;
  });
};

export const genererPackCoupons = async (matchs: any[]) => {
  const liste = matchs.slice(0, 18).map((m) => `- ${m.teams.home.name} vs ${m.teams.away.name} (${m.league.name})`).join('\n');
  const prompt = `Expert paris. Avec ces matchs:\n${liste}\nRéponds STRICTEMENT en JSON sans markdown:\n{"sur":"2 matchs sûrs cote ~2.00","moyen":"3 matchs équilibrés cote ~4.50","gros":"4-5 matchs grosse cote ~12.00+ (avec 1 score exact)"}`;
  const host = 'generativelanguage.' + 'googleapis.com';
  const res = await fetch('https:/' + '/' + host + '/v1beta/models/gemini-3.5-flash-lite:generateContent?key=' + GEMINI_API_KEY, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
  });
  const data = await res.json();
  const brut = (data?.candidates?.[0]?.content?.parts?.[0]?.text || '').replace(/```json|```/g, '').trim();
  const parsed = JSON.parse(brut);
  const obj = { date: new Date().toISOString().split('T')[0], sur: parsed.sur, moyen: parsed.moyen, gros: parsed.gros };
  await AsyncStorage.setItem(CLE_COUPONS, JSON.stringify(obj));
  await ajouterAnalyseHistorique('🎟️ Pack 3 Coupons VIP', `🛡️ SÛR: ${obj.sur}\n⚖️ MOYEN: ${obj.moyen}\n🚀 GROSSE COTE: ${obj.gros}`);
  return obj;
};

export const analyserMatchUnique = async (item: any) => {
  const statut = item.fixture.status.short;
  const estLive = STATUTS_LIVE.has(statut);
  const minute = item.fixture.status.elapsed || 0;
  const scoreA = item.goals.home ?? 0;
  const scoreB = item.goals.away ?? 0;
  const titre = estLive
    ? `🔴 LIVE (${minute}') ${item.teams.home.name} ${scoreA}-${scoreB} ${item.teams.away.name}`
    : `${item.teams.home.name} vs ${item.teams.away.name} (${item.league.name})`;

  const prompt = estLive
    ? `Expert paris EN DIRECT. Match à la ${minute}e min : ${item.teams.home.name} ${scoreA}-${scoreB} ${item.teams.away.name}. Réponds en français sur 3 lignes:\n1. ⚡ Pronostic Live : (ex: +0.5 but, Prochain but, 1X2) + confiance %\n2. 🎯 Score final exact probable : (ex: ${scoreA + 1}-${scoreB})\n3. 💡 Analyse Live : (1 phrase courte).`
    : `Expert foot. Analyse en français sur 3 lignes:\n1. 📊 Pronostic : (ex: 1X, BTTS, +1.5 buts) + confiance %\n2. 🎯 Score exact probable : (ex: 2-1)\n3. 💡 Raison : (1 phrase courte). Match: "${titre}".`;

  const host = 'generativelanguage.' + 'googleapis.com';
  const res = await fetch('https:/' + '/' + host + '/v1beta/models/gemini-3.5-flash-lite:generateContent?key=' + GEMINI_API_KEY, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
  });
  const data = await res.json();
  const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'Analyse indisponible.';
  await ajouterAnalyseHistorique(titre, txt);
  return txt;
};

export const detecterAlerteButLive = async (matchs: any[], dejaAlertes: Set<string>) => {
  // Cherche un match en jeu (1H ou 2H) dans une fenêtre critique de but (33-45 min ou 70-90 min)
  const candidat = matchs.find((m) => {
    const id = m.fixture.id.toString();
    if (dejaAlertes.has(id)) return false;
    const st = m.fixture.status.short;
    const min = m.fixture.status.elapsed || 0;
    const totalButs = (m.goals.home ?? 0) + (m.goals.away ?? 0);
    const fenetreCritique = (st === '1H' && min >= 33 && min <= 45) || (st === '2H' && min >= 70 && min <= 90);
    return fenetreCritique || ((st === '1H' || st === '2H') && totalButs >= 3 && min >= 55);
  });

  if (!candidat) return null;

  const id = candidat.fixture.id.toString();
  const min = candidat.fixture.status.elapsed || 0;
  const sA = candidat.goals.home ?? 0;
  const sB = candidat.goals.away ?? 0;
  const matchNom = `${candidat.teams.home.name} ${sA}-${sB} ${candidat.teams.away.name} (${min}')`;

  const prompt = `Alerte Bot But Live! Match en cours: ${matchNom} (${candidat.league.name}). Donne en 2 phrases ultra courtes en français le pari but immédiat à prendre (ex: +${sA + sB + 0.5} buts) et pourquoi la pression est forte.`;
  const host = 'generativelanguage.' + 'googleapis.com';
  const res = await fetch('https:/' + '/' + host + '/v1beta/models/gemini-3.5-flash-lite:generateContent?key=' + GEMINI_API_KEY, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
  });
  const data = await res.json();
  const conseil = data?.candidates?.[0]?.content?.parts?.[0]?.text || `Forte pression offensive à la ${min}e minute ! Pari conseillé : +${sA + sB + 0.5} buts.`;

  await ajouterAnalyseHistorique(`🚨 BOT ALERTE BUT : ${matchNom}`, conseil);
  return { id, matchNom, conseil, minute: min };
};
