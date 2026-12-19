import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { STATUTS_LIVE } from './pronosticsService';
import { styles } from './pronosticsStyles';

interface Props {
  item: any;
  resIA?: string;
  isLoading: boolean;
  onAnalyser: (item: any) => void;
}

export function MatchCardItem({ item, resIA, isLoading, onAnalyser }: Props) {
  const statut = item.fixture.status.short;
  const estLive = STATUTS_LIVE.has(statut);
  const minute = item.fixture.status.elapsed || 0;
  const scoreA = item.goals.home ?? 0;
  const scoreB = item.goals.away ?? 0;
  const heure = new Date(item.fixture.date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const estCI = item.league.country === 'Ivory-Coast';

  return (
    <View style={[styles.matchCard, estLive && { borderColor: '#EF4444' }]}>
      <View style={styles.matchHeader}>
        <Text style={styles.competition}>
          {estCI ? `🇨🇮 ${item.league.name}` : `${item.league.name} (${item.league.country})`}
        </Text>
        <Text style={[styles.heure, estLive && { color: '#EF4444' }]}>
          {estLive ? `🔴 LIVE ${statut === 'HT' ? 'MT' : minute + "'"}` : heure}
        </Text>
      </View>
      <Text style={styles.teams}>
        {item.teams.home.name}{' '}
        <Text style={estLive ? { color: '#F59E0B' } : styles.vs}>
          {estLive ? ` ${scoreA} - ${scoreB} ` : ' vs '}
        </Text>{' '}
        {item.teams.away.name}
      </Text>
      {!resIA ? (
        <TouchableOpacity style={styles.analyzeBtn} onPress={() => onAnalyser(item)} disabled={isLoading}>
          {isLoading ? (
            <ActivityIndicator size="small" color="#F59E0B" />
          ) : (
            <Text style={styles.analyzeBtnText}>
              {estLive ? '🔴 Analyser EN DIRECT' : '🎯 Score Exact & Pronostic IA'}
            </Text>
          )}
        </TouchableOpacity>
      ) : (
        <View style={styles.iaResultBox}>
          <Text style={styles.iaResultText}>{resIA}</Text>
        </View>
      )}
    </View>
  );
}
