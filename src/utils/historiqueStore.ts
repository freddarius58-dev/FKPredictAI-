import AsyncStorage from '@react-native-async-storage/async-storage';

export interface AnalyseHistorique {
  id: string;
  match: string;
  resultat: string;
  date: string;
}

export interface ProfilUtilisateur {
  pseudo: string;
  ligueFavorite: string;
  notifications: boolean;
}

const CLE_HISTORIQUE = '@fkpredictai_historique';
const CLE_PROFIL = '@fkpredictai_profil';

let listeAnalyses: AnalyseHistorique[] = [];

// Charger l'historique depuis la mémoire du téléphone
export const chargerHistoriqueStocke = async (): Promise<AnalyseHistorique[]> => {
  try {
    const json = await AsyncStorage.getItem(CLE_HISTORIQUE);
    if (json) {
      listeAnalyses = JSON.parse(json);
    }
  } catch (e) {
    console.log('Erreur lecture historique:', e);
  }
  return listeAnalyses;
};

// Ajouter une analyse et la sauvegarder durablement
export const ajouterAnalyseHistorique = async (match: string, resultat: string) => {
  const nouvelleEntree: AnalyseHistorique = {
    id: Date.now().toString(),
    match,
    resultat,
    date: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
  };

  if (listeAnalyses.length === 0) {
    await chargerHistoriqueStocke();
  }

  listeAnalyses = [nouvelleEntree, ...listeAnalyses];

  try {
    await AsyncStorage.setItem(CLE_HISTORIQUE, JSON.stringify(listeAnalyses));
  } catch (e) {
    console.log('Erreur sauvegarde historique:', e);
  }
};

export const obtenirHistorique = () => {
  return listeAnalyses;
};

export const viderHistorique = async () => {
  listeAnalyses = [];
  try {
    await AsyncStorage.removeItem(CLE_HISTORIQUE);
  } catch (e) {
    console.log('Erreur suppression historique:', e);
  }
};

// Sauvegarder et charger le profil utilisateur
export const sauvegarderProfilStocke = async (profil: ProfilUtilisateur) => {
  try {
    await AsyncStorage.setItem(CLE_PROFIL, JSON.stringify(profil));
  } catch (e) {
    console.log('Erreur sauvegarde profil:', e);
  }
};

export const chargerProfilStocke = async (): Promise<ProfilUtilisateur | null> => {
  try {
    const json = await AsyncStorage.getItem(CLE_PROFIL);
    return json ? JSON.parse(json) : null;
  } catch (e) {
    console.log('Erreur lecture profil:', e);
    return null;
  }
};
