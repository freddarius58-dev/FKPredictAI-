import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AnalyseHistorique, chargerHistoriqueStocke, viderHistorique } from '../../utils/historiqueStore';

export default function HistoriqueScreen() {
  const [analyses, setAnalyses] = useState<AnalyseHistorique[]>([]);

  useFocusEffect(
    useCallback(() => {
      const charger = async () => {
        const donnees = await chargerHistoriqueStocke();
        setAnalyses([...donnees]);
      };
      charger();
    }, [])
  );

  const toutEffacer = async () => {
    await viderHistorique();
    setAnalyses([]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#09090B" />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>Historique IA</Text>
            <Text style={styles.subtitle}>{analyses.length} analyse(s) sauvegardée(s)</Text>
          </View>
          {analyses.length > 0 && (
            <TouchableOpacity style={styles.clearBtn} onPress={toutEffacer}>
              <Text style={styles.clearBtnText}>Vider</Text>
            </TouchableOpacity>
          )}
        </View>

        {analyses.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>Aucune analyse enregistrée</Text>
            <Text style={styles.emptyText}>
              Lance un pronostic depuis l'écran Accueil ou Pronostics : il restera enregistré ici même après fermeture de l'app.
            </Text>
          </View>
        ) : (
          analyses.map((item) => (
            <View key={item.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.matchTitle}>{item.match}</Text>
                <Text style={styles.dateText}>{item.date}</Text>
              </View>
              <View style={styles.resultBox}>
                <Text style={styles.resultText}>{item.resultat}</Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#09090B' },
  scrollContent: { padding: 20, paddingTop: 40, paddingBottom: 30 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#FAFAFA' },
  subtitle: { fontSize: 14, color: '#A1A1AA', marginTop: 2 },
  clearBtn: { backgroundColor: '#27272A', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  clearBtnText: { color: '#FAFAFA', fontWeight: '600', fontSize: 13 },
  emptyBox: { backgroundColor: '#18181B', borderRadius: 16, padding: 24, alignItems: 'center', marginTop: 20, borderWidth: 1, borderColor: '#27272A' },
  emptyTitle: { fontSize: 16, fontWeight: 'bold', color: '#FAFAFA', marginBottom: 8 },
  emptyText: { fontSize: 14, color: '#A1A1AA', textAlign: 'center', lineHeight: 20 },
  card: { backgroundColor: '#18181B', borderRadius: 14, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: '#27272A' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10, gap: 8 },
  matchTitle: { fontSize: 16, fontWeight: 'bold', color: '#F59E0B', flex: 1 },
  dateText: { fontSize: 12, color: '#A1A1AA' },
  resultBox: { backgroundColor: '#09090B', padding: 12, borderRadius: 10 },
  resultText: { color: '#E4E4E7', fontSize: 14, lineHeight: 20 },
});
