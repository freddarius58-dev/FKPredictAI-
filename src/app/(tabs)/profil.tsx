import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, SafeAreaView, ScrollView, StatusBar, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { chargerHistoriqueStocke, chargerProfilStocke, sauvegarderProfilStocke, viderHistorique } from '../../utils/historiqueStore';
import { styles } from '../../utils/profilStyles';

export default function ProfilScreen() {
  const [pseudo, setPseudo] = useState('Parieur Pro CI');
  const [ligueFavorite, setLigueFavorite] = useState("🇨🇮 Ligue 1 Côte d'Ivoire");
  const [notifications, setNotifications] = useState(true);
  const [nbAnalyses, setNbAnalyses] = useState(0);

  useFocusEffect(
    useCallback(() => {
      const chargerDonnees = async () => {
        const hist = await chargerHistoriqueStocke();
        setNbAnalyses(hist.length);

        const profilSauvegarde = await chargerProfilStocke();
        if (profilSauvegarde) {
          setPseudo(profilSauvegarde.pseudo);
          setLigueFavorite(profilSauvegarde.ligueFavorite);
          setNotifications(profilSauvegarde.notifications);
        }
      };
      chargerDonnees();
    }, [])
  );

  const sauvegarderProfil = async () => {
    if (!pseudo.trim()) {
      Alert.alert('Attention', 'Entre un pseudo valide.');
      return;
    }
    await sauvegarderProfilStocke({ pseudo, ligueFavorite, notifications });
    Alert.alert('Profil enregistré', `Tes informations sont sauvegardées sur ton téléphone, ${pseudo} !`);
  };

  const changerNotifications = async (valeur: boolean) => {
    setNotifications(valeur);
    await sauvegarderProfilStocke({ pseudo, ligueFavorite, notifications: valeur });
  };

  const confirmerResetHistorique = () => {
    Alert.alert(
      "Vider l'historique",
      'Veux-tu vraiment supprimer toutes tes analyses IA sauvegardées ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            await viderHistorique();
            setNbAnalyses(0);
          },
        },
      ]
    );
  };

  const initiale = pseudo.trim() ? pseudo.trim()[0].toUpperCase() : 'F';

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0F172A" />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{initiale}</Text>
          </View>
          <Text style={styles.userName}>{pseudo || 'Utilisateur FKPredictAI'}</Text>
          <View style={styles.badgePro}>
            <Text style={styles.badgeProText}>MEMBRE FKPredictAI ⚡</Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{nbAnalyses}</Text>
            <Text style={styles.statLabel}>Analyses IA</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statValue}>Actif</Text>
            <Text style={styles.statLabel}>API Football</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statValue}>Gemini</Text>
            <Text style={styles.statLabel}>Moteur IA</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Personnaliser mon profil</Text>

          <Text style={styles.label}>Nom ou Pseudo</Text>
          <TextInput
            style={styles.input}
            value={pseudo}
            onChangeText={setPseudo}
            placeholder="Ton pseudo..."
            placeholderTextColor="#64748B"
          />

          <Text style={styles.label}>Championnat favori</Text>
          <TextInput
            style={styles.input}
            value={ligueFavorite}
            onChangeText={setLigueFavorite}
            placeholder="Ex: Ligue 1 CI, Premier League..."
            placeholderTextColor="#64748B"
          />

          <TouchableOpacity style={styles.saveBtn} onPress={sauvegarderProfil}>
            <Text style={styles.saveBtnText}>Enregistrer les modifications</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Paramètres & Données</Text>

          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Alertes gros matchs</Text>
            <Switch
              value={notifications}
              onValueChange={changerNotifications}
              trackColor={{ false: '#334155', true: '#10B981' }}
              thumbColor="#F8FAFC"
            />
          </View>

          <View style={[styles.settingRow, { borderBottomWidth: 0 }]}>
            <Text style={styles.settingLabel}>État des serveurs IA</Text>
            <Text style={styles.statusOk}>● En ligne</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.dangerBtn} onPress={confirmerResetHistorique}>
          <Text style={styles.dangerBtnText}>Réinitialiser mon historique IA</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
