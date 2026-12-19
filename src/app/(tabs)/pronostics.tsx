import { useEffect, useState } from 'react';
import { ActivityIndicator, SafeAreaView, ScrollView, StatusBar, Text, TouchableOpacity, View } from 'react-native';
import { MatchCardItem } from '../../utils/MatchCardItem';
import { analyserMatchUnique, chargerCouponsJour, fetchMatchsPronostics, FILTRES, genererPackCoupons, STATUTS_LIVE } from '../../utils/pronosticsService';
import { styles } from '../../utils/pronosticsStyles';

export default function PronosticsScreen() {
  const [onglet, setOnglet] = useState<'MATCHS' | 'COUPONS'>('MATCHS');
  const [matchs, setMatchs] = useState<any[]>([]);
  const [filtre, setFiltre] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [coupons, setCoupons] = useState<any>(null);
  const [loadingCoupons, setLoadingCoupons] = useState(false);
  const [analyses, setAnalyses] = useState<{ [key: string]: string }>({});
  const [loadingId, setLoadingId] = useState<string | null>(null);

  useEffect(() => {
    chargerTout();
  }, []);

  const chargerTout = async () => {
    setLoading(true);
    try {
      const [liste, c] = await Promise.all([fetchMatchsPronostics(), chargerCouponsJour()]);
      const nonLive = liste.filter((m: any) => !STATUTS_LIVE.has(m.fixture.status.short));
      setMatchs(nonLive);
      if (c) setCoupons(c);
    } catch (e) {
      console.log(e);
    } finally {
      setLoading(false);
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

  const filtresSansLive = FILTRES.filter((f) => f.id !== 'LIVE');
  const sel = filtresSansLive.find((f) => f.id === filtre);
  const pays = new Set((sel?.countries || '').split(','));
  const affiches = filtre === 'ALL' ? matchs : matchs.filter((m) => pays.has(m.league.country));

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#09090B" />
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={styles.title}>Pronostics</Text>
          <TouchableOpacity onPress={chargerTout} disabled={loading}>
            <Text style={{ color: '#F59E0B', fontWeight: 'bold', fontSize: 13 }}>{loading ? '...' : 'Actualiser 🔄'}</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.subtitle}>{matchs.length} matchs à venir aujourd'hui</Text>

        {/* Sélecteur à part : Matchs ou 3 Coupons VIP */}
        <View style={{ flexDirection: 'row', backgroundColor: '#18181B', borderRadius: 12, padding: 4, marginTop: 14, borderWidth: 1, borderColor: '#27272A' }}>
          <TouchableOpacity
            style={{ flex: 1, paddingVertical: 10, borderRadius: 9, backgroundColor: onglet === 'MATCHS' ? '#F59E0B' : 'transparent', alignItems: 'center' }}
            onPress={() => setOnglet('MATCHS')}
          >
            <Text style={{ color: onglet === 'MATCHS' ? '#09090B' : '#A1A1AA', fontWeight: 'bold', fontSize: 13 }}>⚽ Matchs du jour</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={{ flex: 1, paddingVertical: 10, borderRadius: 9, backgroundColor: onglet === 'COUPONS' ? '#F59E0B' : 'transparent', alignItems: 'center' }}
            onPress={() => setOnglet('COUPONS')}
          >
            <Text style={{ color: onglet === 'COUPONS' ? '#09090B' : '#A1A1AA', fontWeight: 'bold', fontSize: 13 }}>🎟️ 3 Coupons VIP</Text>
          </TouchableOpacity>
        </View>
      </View>

      {onglet === 'COUPONS' ? (
        <ScrollView contentContainerStyle={styles.listContent}>
          <TouchableOpacity style={styles.genCouponBtn} onPress={handleGenererCoupons} disabled={loadingCoupons || loading}>
            {loadingCoupons ? <ActivityIndicator color="#09090B" /> : <Text style={styles.genCouponBtnText}>{coupons ? '🔄 Régénérer les 3 Coupons IA' : '🎟️ Générer les 3 Coupons IA du jour'}</Text>}
          </TouchableOpacity>

          {!coupons ? (
            <Text style={styles.emptyText}>Appuie sur le bouton ci-dessus pour générer automatiquement ton Coupon Sûr, Moyen et Grosse Cote.</Text>
          ) : (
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
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.listContent}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filtersScroll} contentContainerStyle={styles.filtersContainer}>
            {filtresSansLive.map((f) => (
              <TouchableOpacity key={f.id} style={[styles.filterChip, f.id === filtre && styles.filterChipActive]} onPress={() => setFiltre(f.id)}>
                <Text style={[styles.filterText, f.id === filtre && styles.filterTextActive]}>{f.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {loading ? (
            <ActivityIndicator size="large" color="#F59E0B" style={{ marginTop: 40 }} />
          ) : affiches.length === 0 ? (
            <Text style={styles.emptyText}>Aucun match trouvé pour ce filtre.</Text>
          ) : (
            affiches.slice(0, 80).map((item) => {
              const id = item.fixture.id.toString();
              return <MatchCardItem key={id} item={item} resIA={analyses[id]} isLoading={loadingId === id} onAnalyser={handleAnalyser} />;
            })
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
