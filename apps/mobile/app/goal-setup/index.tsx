import { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { DarkTheme } from '../../theme/colors';
import { TextStyles, Spacing, BorderRadius } from '../../theme';
import { Colors } from '@lyfestack/shared';
import { GoalSetupProgress } from '../../components/goal-setup/GoalSetupProgress';
import { getTemplates } from '../../services/templates.api';
import type { TemplateDefinition } from '../../services/templates.api';

const CATEGORY_EMOJI: Record<string, string> = {
  FITNESS: '💪',
  FINANCE: '💰',
  CAREER: '🚀',
  CREATIVITY: '🎨',
  RELATIONSHIPS: '❤️',
  HEALTH: '🌿',
  PRODUCTIVITY: '⚡',
  LEARNING: '📚',
};

export default function TemplatePicker() {
  const [templates, setTemplates] = useState<TemplateDefinition[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTemplates = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const nextTemplates = await getTemplates();
      setTemplates(nextTemplates);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Failed to load templates';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTemplates();
  }, [loadTemplates]);

  function handleSelect(template: TemplateDefinition) {
    router.push({
      pathname: '/goal-setup/diagnostic',
      params: { templateId: template.id, templateName: template.name },
    });
  }

  return (
    <SafeAreaView style={styles.container}>
      <GoalSetupProgress
        currentStep={1}
        title="Choose a goal template"
        subtitle="Start with a proven plan shape, then tune it before anything is created."
        onBack={() => router.back()}
      />

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={Colors.accent} size="large" />
          <Text style={styles.loadingText}>Loading guided setup templates...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.emptyEmoji}>⚠️</Text>
          <Text style={styles.emptyTitle}>Templates did not load</Text>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => void loadTemplates()}>
            <Text style={styles.retryText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : templates.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyEmoji}>🎯</Text>
          <Text style={styles.emptyTitle}>No templates available</Text>
          <Text style={styles.emptySubtitle}>
            Goal setup needs at least one template before the question flow can begin.
          </Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => void loadTemplates()}>
            <Text style={styles.retryText}>Refresh</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={templates}
          keyExtractor={(t) => t.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.card} onPress={() => handleSelect(item)} activeOpacity={0.8}>
              <View style={styles.cardRow}>
                <Text style={styles.emoji}>
                  {CATEGORY_EMOJI[item.category] ?? '🎯'}
                </Text>
                <View style={styles.cardBody}>
                  <Text style={styles.cardTitle}>{item.name}</Text>
                  <Text style={styles.cardDesc} numberOfLines={2}>{item.description}</Text>
                  <View style={styles.cardMetaRow}>
                    <Text style={styles.cardMeta}>{item.durationDays} days</Text>
                    <Text style={styles.cardMetaMuted}>{item.milestones.length} milestones</Text>
                  </View>
                </View>
                <Text style={styles.chevron}>›</Text>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DarkTheme.background,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  loadingText: {
    ...TextStyles.body,
    color: DarkTheme.text.secondary,
    textAlign: 'center',
  },
  emptyEmoji: {
    fontSize: 42,
  },
  emptyTitle: {
    ...TextStyles.h3,
    color: DarkTheme.text.primary,
    textAlign: 'center',
  },
  emptySubtitle: {
    ...TextStyles.body,
    color: DarkTheme.text.secondary,
    textAlign: 'center',
  },
  list: {
    padding: Spacing.lg,
    paddingTop: Spacing.sm,
    gap: Spacing.sm,
  },
  card: {
    backgroundColor: DarkTheme.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: DarkTheme.border,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  emoji: {
    fontSize: 32,
    width: 44,
  },
  cardBody: {
    flex: 1,
  },
  cardTitle: {
    ...TextStyles.h4,
    color: DarkTheme.text.primary,
    marginBottom: 2,
  },
  cardDesc: {
    ...TextStyles.caption,
    color: DarkTheme.text.secondary,
    marginBottom: Spacing.xs,
  },
  cardMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  cardMeta: {
    ...TextStyles.caption,
    color: Colors.accent,
    fontWeight: '600',
  },
  cardMetaMuted: {
    ...TextStyles.caption,
    color: DarkTheme.text.secondary,
  },
  chevron: {
    ...TextStyles.h3,
    color: DarkTheme.text.secondary,
  },
  errorText: {
    ...TextStyles.body,
    color: DarkTheme.error,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  retryButton: {
    backgroundColor: Colors.accent,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  retryText: {
    ...TextStyles.button,
    color: Colors.white,
  },
});
