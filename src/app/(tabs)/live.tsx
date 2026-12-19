import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, SafeAreaView, ScrollView, StatusBar, Switch, Text, TouchableOpacity, Vibration, View } from 'react-native';
import { MatchCardItem } from '../../utils/MatchCardItem';
import { analyserMatchUnique, detecterAlerteButLive, fetchMatchsPronostics, STATUTS_LIVE } from '../../utils/pronosticsService';
import { styles } from '../../utils/pronosticsStyles';

export default function LiveScreen() {
  const [onglet, setOnglet] = useState<'DIRECT' | 'BOT'>('DIRECT');
  const [matchsLive, setMatchsLive] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [analyses, setAnalyses] = useState<{ [key: string]: string }>({});
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [botActif, setBotActif] = useState(true);
  const [historiqueAlertes, setHistoriqueAlertes] = useState<{ matchNom: string; conseil: string }[]>([]);
  const [scanEnCours, setScanEnCours] = useState(false);
  const dejaAlertesRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    chargerLive();
  }, []);

  useEffect(() => {
    if (!botActif) return;
    const intervalle = setInterval(() => {
      verifierButImminent(matchsLive, false);
    }, 60000);
    return () => clearInterval(intervalle);
  }, [botActif, matchsLive]);

  const chargerLive = async () => {
    setLoading(true);
    try {
      const tous = await fetchMatchsPronostics();
      const enDirect = tous.filter((m: any) => STATUTS_LIVE.has(m.fixture.status.short));
      setMatchsLive(enDirect);
      if (botActif && enDirect.length > 0) verifierButImminent(enDirect, false);
    } catch (e) {
      console.log(e);
    } finally {
      setLoading(false);
    }
  };

  const verifierButImminent = async (liste: any[], manuel: boolean) => {
    setScanEnCours(true);
    try {
      let source = liste;
      if (manuel) {
        const tous = await fetchMatchsPronostics();
        source = tous.filter((m: any) => STATUTS_LIVE.has(m.fixture.status.short));
        setMatchsLive(source);
      }
      const alerte = await detecterAlerteButLive(source, dejaAlertesRef.current);
      if (alerte) {
        dejaAlertesRef.current.add(alerte.id);
        setHistoriqueAlertes((prev) => [{ matchNom: alerte.matchNom, conseil: alerte.conseil }, ...prev]);
        Vibration.vibrate([0, 400, 200, 400]);
        Alert.alert(`🚨 ALERTE BOT BUT (${alerte.minute}')`, `${alerte.matchNom}\n\n${alerte.conseil}`);
      } else if (manuel) {
        Alert.alert('Radar Bot Buts 📡', 'Aucun nouveau signal critique de but imminent pour cette minute.');
      }
    } catch (e) {
      console.log(e);
    } finally {
      setScanEnCours(false);
    }
  };

  const handleAnalyser = async (item: any) => {
    const id = item.fixture.id.toString();
    setLoadingId(id);
    try {
      const txt = await analyserMatchUnique(item);
      setAnalyses((p) => ({ ...p, [id]: txt }));
    } catch (e) {
      setAnalyses((p) => ({ ...p, [id]: 'Erreur connexion IA.' }));
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#09090B" />
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={styles.title}>Live & Radar 🔴</Text>
          <TouchableOpacity onPress={chargerLive} disabled={loading}>
            <Text style={{ color: '#F59E0B', fontWeight: 'bold', fontSize: 13 }}>{loading ? '...' : 'Actualiser 🔄'}</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.subtitle}>{matchsLive.length} match(s) en cours maintenant</Text>

        {/* Sélecteur à part : Matchs En Direct ou Bot Radar Buts */}
        <View style={{ flexDirection: 'row', backgroundColor: '#18181B', borderRadius: 12, padding: 4, marginTop: 14, borderWidth: 1, borderColor: '#27272A' }}>
          <TouchableOpacity
            style={{ flex: 1, paddingVertical: 10, borderRadius: 9, backgroundColor: onglet === 'DIRECT' ? '#EF4444' : 'transparent', alignItems: 'center' }}
            onPress={() => setOnglet('DIRECT')}
          >
            <Text style={{ color: onglet === 'DIRECT' ? '#FAFAFA' : '#A1A1AA', fontWeight: 'bold', fontSize: 13 }}>🔴 En Direct ({matchsLive.length})</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={{ flex: 1, paddingVertical: 10, borderRadius: 9, backgroundColor: onglet === 'BOT' ? '#EF4444' : 'transparent', alignItems: 'center' }}
            onPress={() => setOnglet('BOT')}
          >
            <Text style={{ color: onglet === 'BOT' ? '#FAFAFA' : '#A1A1AA', fontWeight: 'bold', fontSize: 13 }}>🤖 Bot Radar Buts</Text>
          </TouchableOpacity>
        </View>
      </View>

      {onglet === 'BOT' ? (
        <ScrollView contentContainerStyle={styles.listContent}>
          <View style={[styles.couponCard, { borderColor: botActif ? '#EF4444' : '#27272A' }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Text style={{ color: '#FAFAFA', fontWeight: 'bold', fontSize: 16 }}>🤖 Radar Buts {botActif ? '🟢 ACTIF' : '⚫ PAUSE'}</Text>
              <Switch value={botActif} onValueChange={setBotActif} trackColor={{ false: '#27272A', true: '#EF4444' }} thumbColor="#FAFAFA" />
            </View>
            <Text style={{ color: '#A1A1AA', fontSize: 13, marginBottom: 14, lineHeight: 19 }}>
              Le bot surveille automatiquement les matchs en direct toutes les 60 secondes et fait vibrer ton téléphone dès qu'un but est imminent.
            </Text>
            <TouchableOpacity style={{ backgroundColor: '#EF4444', borderRadius: 10, paddingVertical: 12, alignItems: 'center' }} onPress={() => verifierButImminent(matchsLive, true)} disabled={scanEnCours}>
              <Text style={{ color: '#FAFAFA', fontWeight: 'bold', fontSize: 14 }}>{scanEnCours ? '📡 Analyse de la pression...' : '📡 Scanner les buts imminents maintenant'}</Text>
            </TouchableOpacity>
          </View>

          {historiqueAlertes.length === 0 ? (
            <Text style={styles.emptyText}>Aucune alerte de but détectée pour le moment. Appuie sur Scanner ou laisse le bot tourner.</Text>
          ) : (
            historiqueAlertes.map((al, index) => (
              <View key={index} style={{ marginBottom: 12, backgroundColor: '#450A0A', padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#EF4444' }}>
                <Text style={{ color: '#FCA5A5', fontWeight: 'bold', fontSize: 14 }}>🚨 {al.matchNom}</Text>
                <Text style={{ color: '#FEF2F2', fontSize: 13, marginTop: 6, lineHeight: 19 }}>{al.conseil}</Text>
              </View>
            ))
          )}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.listContent}>
          {loading ? (
            <ActivityIndicator size="large" color="#EF4444" style={{ marginTop: 40 }} />
          ) : matchsLive.length === 0 ? (
            <Text style={styles.emptyText}>Aucun match en direct en ce moment. Appuie sur Actualiser.</Text>
          ) : (
            matchsLive.map((item) => {
              const id = item.fixture.id.toString();
              return <MatchCardItem key={id} item={item} resIA={analyses[id]} isLoading={loadingId === id} onAnalyser={handleAnalyser} />;
            })
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
