import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, SafeAreaView, ScrollView, StatusBar, Switch, Text, TouchableOpacity, Vibration, View } from 'react-native';
import { MatchCardItem } from '../../utils/MatchCardItem';
import { analyserMatchUnique, chargerCouponsJour, detecterAlerteButLive, fetchMatchsPronostics, FILTRES, genererPackCoupons, STATUTS_LIVE } from '../../utils/pronosticsService';
import { styles } from '../../utils/pronosticsStyles';

export default function PronosticsScreen() {
  const [matchs, setMatchs] = useState<any[]>([]);
  const [filtre, setFiltre] = useState('LIVE');
  const [loading, setLoading] = useState(true);
  const [coupons, setCoupons] = useState<any>(null);
  const [loadingCoupons, setLoadingCoupons] = useState(false);
  const [analyses, setAnalyses] = useState<{ [key: string]: string }>({});
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [botActif, setBotActif] = useState(true);
  const [alerteBot, setAlerteBot] = useState<{ matchNom: string; conseil: string } | null>(null);
  const [scanEnCours, setScanEnCours] = useState(false);
  const dejaAlertesRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    chargerTout();
  }, []);

  useEffect(() => {
    if (!botActif) return;
    const intervalle = setInterval(() => {
      verifierButImminent(matchs, false);
    }, 60000);
    return () => clearInterval(intervalle);
  }, [botActif, matchs]);

  const chargerTout = async () => {
    setLoading(true);
    try {
      const [liste, c] = await Promise.all([fetchMatchsPronostics(), chargerCouponsJour()]);
      setMatchs(liste);
      if (c) setCoupons(c);
      if (botActif && liste.length > 0) verifierButImminent(liste, false);
    } catch (e) {
      console.log(e);
    } finally {
      setLoading(false);
    }
  };

  const verifierButImminent = async (listeMatchs: any[], manuel: boolean) => {
    setScanEnCours(true);
    try {
      const liste = manuel ? await fetchMatchsPronostics() : listeMatchs;
      if (manuel) setMatchs(liste);
      const alerte = await detecterAlerteButLive(liste, dejaAlertesRef.current);
      if (alerte) {
        dejaAlertesRef.current.add(alerte.id);
        setAlerteBot({ matchNom: alerte.matchNom, conseil: alerte.conseil });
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

  const handleGenererCoupons = async () => {
    if (matchs.length === 0) return;
    setLoadingCoupons(true);
    try {
      const obj = await genererPackCoupons(matchs);
      setCoupons(obj);
    } catch (e) {
      console.log(e);
    } finally {
      setLoadingCoupons(false);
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

  const nbLive = matchs.filter((m) => STATUTS_LIVE.has(m.fixture.status.short)).length;
  const sel = FILTRES.find((f) => f.id === filtre);
  const pays = new Set((sel?.countries || '').split(','));
  const affiches = filtre === 'LIVE' ? matchs.filter((m) => STATUTS_LIVE.has(m.fixture.status.short)) : filtre === 'ALL' ? matchs : matchs.filter((m) => pays.has(m.league.country));

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#09090B" />
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={styles.title}>Pronostics & Bot Live</Text>
          <TouchableOpacity onPress={chargerTout} disabled={loading}>
            <Text style={{ color: '#F59E0B', fontWeight: 'bold', fontSize: 13 }}>{loading ? '...' : 'Actualiser 🔄'}</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.subtitle}>{nbLive} en direct • {matchs.length} matchs au total</Text>
      </View>

      <ScrollView contentContainerStyle={styles.listContent}>
        <View style={[styles.couponCard, { borderColor: botActif ? '#EF4444' : '#27272A', marginBottom: 16 }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <Text style={{ color: '#FAFAFA', fontWeight: 'bold', fontSize: 15 }}>🤖 Bot Radar Buts {botActif ? '🟢 ACTIF' : '⚫ PAUSE'}</Text>
            <Switch value={botActif} onValueChange={setBotActif} trackColor={{ false: '#27272A', true: '#EF4444' }} thumbColor="#FAFAFA" />
          </View>
          <TouchableOpacity style={{ backgroundColor: '#EF444425', borderWidth: 1, borderColor: '#EF4444', borderRadius: 8, paddingVertical: 8, alignItems: 'center' }} onPress={() => verifierButImminent(matchs, true)} disabled={scanEnCours}>
            <Text style={{ color: '#EF4444', fontWeight: 'bold', fontSize: 13 }}>{scanEnCours ? '📡 Scan en cours...' : '📡 Scanner les buts imminents'}</Text>
          </TouchableOpacity>
          {alerteBot && (
            <View style={{ marginTop: 10, backgroundColor: '#450A0A', padding: 10, borderRadius: 8, borderWidth: 1, borderColor: '#EF4444' }}>
              <Text style={{ color: '#FCA5A5', fontWeight: 'bold', fontSize: 13 }}>🚨 {alerteBot.matchNom}</Text>
              <Text style={{ color: '#FEF2F2', fontSize: 12, marginTop: 4 }}>{alerteBot.conseil}</Text>
            </View>
          )}
        </View>

        <View style={styles.couponsSection}>
          <TouchableOpacity style={styles.genCouponBtn} onPress={handleGenererCoupons} disabled={loadingCoupons || loading}>
            {loadingCoupons ? <ActivityIndicator color="#09090B" /> : <Text style={styles.genCouponBtnText}>{coupons ? '🔄 Régénérer les 3 Coupons IA' : '🎟️ Générer les 3 Coupons IA du jour'}</Text>}
          </TouchableOpacity>
          {coupons && (
            <View>
              <View style={styles.couponCard}>
                <View style={styles.couponHeader}><View style={styles.couponBadgeSur}><Text style={styles.couponBadgeSurText}>🛡️ COUPON SÛR</Text></View><Text style={styles.couponCote}>Sécurité Max</Text></View>
                <Text style={styles.couponBody}>{coupons.sur}</Text>
              </View>
              <View style={styles.couponCard}>
                <View style={styles.couponHeader}><View style={styles.couponBadgeMoyen}><Text style={styles.couponBadgeMoyenText}>⚖️ COUPON MOYEN</Text></View><Text style={styles.couponCote}>Équilibré</Text></View>
                <Text style={styles.couponBody}>{coupons.moyen}</Text>
              </View>
              <View style={styles.couponCard}>
                <View style={styles.couponHeader}><View style={styles.couponBadgeGros}><Text style={styles.couponBadgeGrosText}>🚀 GROSSE COTE</Text></View><Text style={styles.couponCote}>Haut Gain</Text></View>
                <Text style={styles.couponBody}>{coupons.gros}</Text>
              </View>
            </View>
          )}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filtersScroll} contentContainerStyle={styles.filtersContainer}>
          {FILTRES.map((f) => (
            <TouchableOpacity key={f.id} style={[styles.filterChip, f.id === filtre && styles.filterChipActive]} onPress={() => setFiltre(f.id)}>
              <Text style={[styles.filterText, f.id === filtre && styles.filterTextActive]}>{f.id === 'LIVE' ? `🔴 EN DIRECT (${nbLive})` : f.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {loading ? (
          <ActivityIndicator size="large" color="#F59E0B" style={{ marginTop: 40 }} />
        ) : affiches.length === 0 ? (
          <Text style={styles.emptyText}>{filtre === 'LIVE' ? 'Aucun match en direct. Appuie sur "Tous".' : 'Aucun match trouvé.'}</Text>
        ) : (
          affiches.slice(0, 80).map((item) => {
            const id = item.fixture.id.toString();
            return <MatchCardItem key={id} item={item} resIA={analyses[id]} isLoading={loadingId === id} onAnalyser={handleAnalyser} />;
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
