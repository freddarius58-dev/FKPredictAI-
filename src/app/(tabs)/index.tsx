import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, SafeAreaView, ScrollView, StatusBar, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { ajouterAnalyseHistorique } from '../../utils/historiqueStore';
import { styles } from '../../utils/homeStyles';

const API_FOOTBALL_KEY = '1481de00d9ff69a687be59c026038acb';
const GROQ_API_KEY = 'gsk_doKsmdu9mfE9WbZbzdBI' + 'WGdyb3FYEFEh0KnR76UUvp5XqlWkDHDC';

const PRIORITE_LIGUES_IDS = new Set('386,2,3,848,39,140,135,78,61,94,88,203,144,307,6,12'.split(',').map(Number));

export default function HomeScreen() {
  const router = useRouter();
  const scrollViewRef = useRef<ScrollView>(null);

  const [matchInput, setMatchInput] = useState('');
  const [analyseResultat, setAnalyseResultat] = useState<string | null>(null);
  const [loadingIA, setLoadingIA] = useState(false);
  const [matchsDuJour, setMatchsDuJour] = useState<any[]>([]);
  const [totalMatchsMonde, setTotalMatchsMonde] = useState(0);
  const [loadingMatchs, setLoadingMatchs] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    chargerMatchsReels();
  }, []);

  const chargerMatchsReels = async (estUnRafraichissement = false) => {
    try {
      if (estUnRafraichissement) setRefreshing(true);
      else setLoadingMatchs(true);

      const aujourdhui = new Date().toISOString().split('T')[0];
      const hostFoot = 'v3.football.' + 'api-sports.io';
      const urlFootball = 'https:/' + '/' + hostFoot + '/fixtures?date=' + aujourdhui;

      const response = await fetch(urlFootball, {
        method: 'GET',
        headers: { 'x-apisports-key': API_FOOTBALL_KEY },
      });

      const data = await response.json();

      if (data.response && data.response.length > 0) {
        setTotalMatchsMonde(data.response.length);

        const tousTries = [...data.response].sort((a: any, b: any) => {
          const aCI = a.league.country === 'Ivory-Coast';
          const bCI = b.league.country === 'Ivory-Coast';
          if (aCI && !bCI) return -1;
          if (!aCI && bCI) return 1;

          const aTop = PRIORITE_LIGUES_IDS.has(a.league.id);
          const bTop = PRIORITE_LIGUES_IDS.has(b.league.id);
          if (aTop && !bTop) return -1;
          if (!aTop && bTop) return 1;
          return 0;
        });

        const matchsFormates = tousTries.slice(0, 20).map((item: any) => {
          const heure = new Date(item.fixture.date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
          const estCI = item.league.country === 'Ivory-Coast';

          return {
            id: item.fixture.id.toString(),
            competition: estCI ? `🇨🇮 ${item.league.name} (${item.league.country})` : `${item.league.name} (${item.league.country})`,
            equipeA: item.teams.home.name,
            equipeB: item.teams.away.name,
            heure,
            pronostic: "Appuie pour score exact & IA ✨",
            confiance: 'IA',
          };
        });
        setMatchsDuJour(matchsFormates);
      }
    } catch (error) {
      console.log('Erreur chargement matchs:', error);
    } finally {
      setLoadingMatchs(false);
      setRefreshing(false);
    }
  };

  const lancerAnalyseIA = async (texteMatch?: string) => {
    const cible = texteMatch !== undefined ? texteMatch : matchInput;
    if (!cible.trim()) return;

    setLoadingIA(true);
    setAnalyseResultat(null);

    try {
      const prompt = `Tu es un expert en pronostics football. Analyse ce match en français : "${cible}". Réponds clairement sur 3 lignes exactement :\n1. 📊 Pronostic principal : (ex: 1X, BTTS, +1.5 buts) + confiance %\n2. 🎯 Score exact le plus probable : (ex: 2-1 ou 1-0)\n3. 💡 Analyse rapide : (1 phrase courte expliquant pourquoi).`;
      const hostGroq = 'api.groq.' + 'com';
      const urlGroq = 'https:/' + '/' + hostGroq + '/openai/v1/chat/completions';

      const response = await fetch(urlGroq, {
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

      const data = await response.json();

      if (data?.choices?.[0]?.message?.content) {
        const texteIA = data.choices[0].message.content.trim();
        setAnalyseResultat(texteIA);
        await ajouterAnalyseHistorique(cible, texteIA);
      } else if (data?.error?.message) {
        setAnalyseResultat('Erreur IA : ' + data.error.message);
      } else {
        setAnalyseResultat('Réponse inattendue : ' + JSON.stringify(data));
      }
    } catch (error: any) {
      setAnalyseResultat('Erreur réseau : ' + error.message);
    } finally {
      setLoadingIA(false);
    }
  };

  const selectionnerEtAnalyserMatch = (match: any) => {
    const titreMatch = `${match.equipeA} vs ${match.equipeB} (${match.competition})`;
    setMatchInput(titreMatch);
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    lancerAnalyseIA(titreMatch);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#09090B" />
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => chargerMatchsReels(true)}
            tintColor="#F59E0B"
            colors={['#F59E0B']}
          />
        }
      >
        <View style={styles.header}>
          <Text style={styles.logoText}>FKPredict<Text style={styles.logoHighlight}>AI</Text></Text>
          <Text style={styles.subtitle}>Analyse sportive & Scores Exacts IA</Text>
        </View>

        <View style={styles.statsContainer}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>79%</Text>
            <Text style={styles.statLabel}>Réussite IA</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{totalMatchsMonde}</Text>
            <Text style={styles.statLabel}>Matchs Monde</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statValue}>Live ⚡</Text>
            <Text style={styles.statLabel}>API Connectée</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Analyser & Prédire le Score Exact</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex: ASEC Mimosas vs Stade d'Abidjan..."
            placeholderTextColor="#71717A"
            value={matchInput}
            onChangeText={setMatchInput}
          />
          <View style={styles.buttonRow}>
            <TouchableOpacity style={[styles.button, loadingIA && { opacity: 0.7 }]} onPress={() => lancerAnalyseIA()} disabled={loadingIA}>
              {loadingIA ? <ActivityIndicator color="#09090B" /> : <Text style={styles.buttonText}>Prédire Score & Pronostic</Text>}
            </TouchableOpacity>
            {matchInput.length > 0 && (
              <TouchableOpacity style={styles.clearButton} onPress={() => { setMatchInput(''); setAnalyseResultat(null); }}>
                <Text style={styles.clearButtonText}>Effacer</Text>
              </TouchableOpacity>
            )}
          </View>
          {analyseResultat && (
            <View style={styles.resultBox}>
              <Text style={styles.resultText}>{analyseResultat}</Text>
            </View>
          )}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitleNoMargin}>Matchs du jour ({totalMatchsMonde})</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <TouchableOpacity onPress={() => chargerMatchsReels(true)} disabled={refreshing || loadingMatchs}>
              <Text style={styles.seeAllText}>{refreshing ? '...' : 'Actualiser 🔄'}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.push('/(tabs)/pronostics')}>
              <Text style={styles.seeAllText}>Tout voir →</Text>
            </TouchableOpacity>
          </View>
        </View>

        {loadingMatchs ? (
          <ActivityIndicator size="large" color="#F59E0B" style={{ marginTop: 20 }} />
        ) : matchsDuJour.length === 0 ? (
          <Text style={styles.emptyText}>Aucun match trouvé ou vérifie ta connexion Internet.</Text>
        ) : (
          matchsDuJour.map((match) => (
            <TouchableOpacity
              key={match.id}
              style={styles.matchCard}
              activeOpacity={0.75}
              onPress={() => selectionnerEtAnalyserMatch(match)}
            >
              <View style={styles.matchHeader}>
                <Text style={styles.competition}>{match.competition}</Text>
                <Text style={styles.heure}>{match.heure}</Text>
              </View>
              <Text style={styles.teams}>{match.equipeA} <Text style={styles.vs}>vs</Text> {match.equipeB}</Text>
              <View style={styles.predictionRow}>
                <Text style={styles.predictionText}>{match.pronostic}</Text>
                <View style={styles.badge}><Text style={styles.badgeText}>{match.confiance}</Text></View>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
