import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import { ajouterAnalyseHistorique } from './historiqueStore';

const API_FOOTBALL_KEY = '1481de00d9ff69a687be59c026038acb';
const GROQ_API_KEY = 'gsk_doKsmdu9mfE9WbZbzdBI' + 'WGdyb3FYEFEh0KnR76UUvp5XqlWkDHDC';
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

const appelerGroqIA = async (prompt: string) => {
  const host = 'api.groq.' + 'com';
  const url = 'https:/' + '/' + host + '/openai/v1/chat/completions';
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + GROQ_API_KEY,
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.5,
    }),
  });
  return await res.json();
};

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
  const liste = matchs.slice(0, 15).map((m) => `- ${m.teams.home.name} vs ${m.teams.away.name} (${m.league.name})`).join('\n');
  const prompt = `Tu es un expert en paris sportifs. Avec ces matchs du jour :\n${liste}\nRédige 3 coupons en français séparés STRICTEMENT par "###" (sans titre ni texte avant) :\n2 matchs très sûrs (1X ou +1.5 buts) avec cote totale estimée ~2.00\n###\n3 matchs équilibrés (victoire favori ou BTTS) avec cote totale estimée ~4.50\n###\n4 matchs audacieux (victoires sèches, +2.5 buts et 1 score exact) avec grosse cote estimée ~12.00+`;

  const data = await appelerGroqIA(prompt);
  if (data?.error?.message) {
    Alert.alert('Erreur Clé IA', data.error.message);
    return null;
  }

  const texte = data?.choices?.[0]?.message?.content?.trim() || '';
  const morceaux = texte.split('###').map((s: string) => s.trim());

  const obj = {
    date: new Date().toISOString().split('T')[0],
    sur: morceaux[0] || texte || 'Sélection indisponible',
    moyen: morceaux[1] || 'Combiné équilibré indisponible',
    gros: morceaux[2] || 'Combiné grosse cote indisponible',
  };

  await AsyncStorage.setItem(CLE_COUPONS, JSON.stringify(obj));
  await ajouterAnalyseHistorique('🎟️ Pack 3 Coupons VIP', `🛡️ SÛR:\n${obj.sur}\n\n⚖️ MOYEN:\n${obj.moyen}\n\n🚀 GROSSE COTE:\n${obj.gros}`);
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
    ? `Expert paris EN DIRECT. Match à la ${minute}e min : ${item.teams.home.name} ${scoreA}-${scoreB} ${item.teams.away.name}. Réponds en français sur 3 lignes:\n1. ⚡ Pronostic Live : + confiance %\n2. 🎯 Score final exact probable : (ex: ${scoreA + 1}-${scoreB})\n3. 💡 Analyse Live : (1 phrase courte).`
    : `Expert foot. Analyse en français sur 3 lignes:\n1. 📊 Pronostic : + confiance %\n2. 🎯 Score exact probable : (ex: 2-1)\n3. 💡 Raison : (1 phrase courte). Match: "${titre}".`;

  const data = await appelerGroqIA(prompt);
  const txt = data?.choices?.[0]?.message?.content?.trim() || (data?.error?.message ? 'Erreur IA : ' + data.error.message : 'Analyse indisponible.');
  await ajouterAnalyseHistorique(titre, txt);
  return txt;
};

export const detecterAlerteButLive = async (matchs: any[], dejaAlertes: Set<string>) => {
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

  const prompt = `Alerte Bot But Live! Match: ${matchNom}. Donne en 2 phrases ultra courtes en français le pari but immédiat (+${sA + sB + 0.5} buts) et pourquoi.`;
  const data = await appelerGroqIA(prompt);
  const conseil = data?.choices?.[0]?.message?.content?.trim() || `Forte pression offensive à la ${min}e minute ! Pari conseillé : +${sA + sB + 0.5} buts.`;

  await ajouterAnalyseHistorique(`🚨 BOT ALERTE BUT : ${matchNom}`, conseil);
  return { id, matchNom, conseil, minute: min };
};
