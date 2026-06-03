import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors } from '@lyfestack/shared';
import { DarkTheme } from '../../theme/colors';
import { TextStyles, Spacing, BorderRadius } from '../../theme';

const STEPS = ['Template', 'Questions', 'Review', 'Launch'] as const;

interface GoalSetupProgressProps {
  currentStep: number;
  title: string;
  subtitle: string;
  onBack?: (() => void) | undefined;
  backLabel?: string;
}

export function GoalSetupProgress({
  currentStep,
  title,
  subtitle,
  onBack,
  backLabel = 'Back',
}: GoalSetupProgressProps) {
  const safeStep = Math.min(Math.max(currentStep, 1), STEPS.length);
  const progressWidth = `${(safeStep / STEPS.length) * 100}%` as `${number}%`;

  return (
    <View style={styles.container}>
      <View style={styles.navRow}>
        {onBack ? (
          <TouchableOpacity onPress={onBack} style={styles.backButton} activeOpacity={0.8}>
            <Text style={styles.backText}>← {backLabel}</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.backPlaceholder} />
        )}
        <Text style={styles.stepText}>Step {safeStep} of {STEPS.length}</Text>
      </View>

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: progressWidth }]} />
      </View>

      <View style={styles.stepLabels}>
        {STEPS.map((step, index) => {
          const stepNumber = index + 1;
          const isActive = stepNumber === safeStep;
          const isComplete = stepNumber < safeStep;
          return (
            <View key={step} style={styles.stepLabelItem}>
              <View
                style={[
                  styles.stepDot,
                  isActive && styles.stepDotActive,
                  isComplete && styles.stepDotComplete,
                ]}
              />
              <Text style={[styles.stepLabel, (isActive || isComplete) && styles.stepLabelActive]}>
                {step}
              </Text>
            </View>
          );
        })}
      </View>

      <View style={styles.titleBlock}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: DarkTheme.border,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  backButton: {
    paddingVertical: Spacing.xs,
    paddingRight: Spacing.sm,
  },
  backPlaceholder: {
    width: 72,
  },
  backText: {
    ...TextStyles.bodyMedium,
    color: Colors.accent,
  },
  stepText: {
    ...TextStyles.caption,
    color: DarkTheme.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  progressTrack: {
    height: 8,
    backgroundColor: DarkTheme.surface,
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: DarkTheme.border,
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.accent,
    borderRadius: BorderRadius.full,
  },
  stepLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.sm,
    gap: Spacing.xs,
  },
  stepLabelItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: DarkTheme.border,
  },
  stepDotActive: {
    width: 18,
    backgroundColor: Colors.accent,
  },
  stepDotComplete: {
    backgroundColor: Colors.success,
  },
  stepLabel: {
    ...TextStyles.caption,
    color: DarkTheme.text.secondary,
    textAlign: 'center',
  },
  stepLabelActive: {
    color: DarkTheme.text.primary,
    fontWeight: '600',
  },
  titleBlock: {
    marginTop: Spacing.lg,
    gap: Spacing.xs,
  },
  title: {
    ...TextStyles.h2,
    color: DarkTheme.text.primary,
  },
  subtitle: {
    ...TextStyles.body,
    color: DarkTheme.text.secondary,
  },
});
