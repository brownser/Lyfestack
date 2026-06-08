import { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { DarkTheme } from '../../theme/colors';
import { TextStyles, Spacing, BorderRadius } from '../../theme';
import { Colors } from '@lyfestack/shared';
import { GoalSetupProgress } from '../../components/goal-setup/GoalSetupProgress';
import { previewPlan } from '../../services/goals.api';
import type { DiagnosticAnswer, PlanPreview } from '../../services/goals.api';
import { getTemplateById } from '../../services/templates.api';
import type { TemplateDefinition } from '../../services/templates.api';
import { useGoalsStore } from '../../stores/goals.store';

function parseAnswers(answersJson: string | undefined): DiagnosticAnswer[] {
  if (!answersJson) return [];
  const parsed = JSON.parse(answersJson) as unknown;
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((item): item is DiagnosticAnswer => {
    if (!item || typeof item !== 'object') return false;
    const answer = item as Partial<DiagnosticAnswer>;
    return typeof answer.questionId === 'string' && answer.value !== undefined;
  });
}

function formatDay(dayOffset: number): string {
  if (dayOffset <= 0) return 'Starts today';
  if (dayOffset === 1) return 'Day 1';
  return `Day ${dayOffset}`;
}

export default function PlanPreviewScreen() {
  const { templateId, goalTitle, answersJson } = useLocalSearchParams<{
    templateId: string;
    goalTitle: string;
    answersJson: string;
  }>();

  const { createGoal, generatePlan, error: submitError, clearError } = useGoalsStore();

  const [template, setTemplate] = useState<TemplateDefinition | null>(null);
  const [diagnosticAnswers, setDiagnosticAnswers] = useState<DiagnosticAnswer[]>([]);
  const [plan, setPlan] = useState<PlanPreview | null>(null);
  const [isGenerating, setIsGenerating] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const loadPreview = useCallback(async () => {
    if (!templateId || !goalTitle) {
      setPreviewError('Goal setup is missing required details.');
      setIsGenerating(false);
      return;
    }

    setIsGenerating(true);
    setPreviewError(null);
    clearError();

    try {
      const answers = parseAnswers(answersJson);
      setDiagnosticAnswers(answers);
      const [nextTemplate, nextPlan] = await Promise.all([
        getTemplateById(templateId),
        previewPlan(templateId, answers),
      ]);
      setTemplate(nextTemplate);
      setPlan(nextPlan);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to build plan preview';
      setPreviewError(message);
    } finally {
      setIsGenerating(false);
    }
  }, [answersJson, clearError, goalTitle, templateId]);

  useEffect(() => {
    void loadPreview();
  }, [loadPreview]);

  async function handleSubmit() {
    if (!templateId || !goalTitle || !plan) return;

    setIsSubmitting(true);
    clearError();
    try {
      const goal = await createGoal({
        title: goalTitle,
        description: plan.description,
        templateId,
        diagnosticAnswers,
      });
      await generatePlan(goal.id, templateId, diagnosticAnswers);
      router.replace('/(auth)/(tabs)/goals');
    } catch {
      // The store captures the API error for display below the CTA.
    } finally {
      setIsSubmitting(false);
    }
  }

  const answerRows = diagnosticAnswers.map((answer) => {
    const question = template?.diagnosticQuestions.find((q) => q.id === answer.questionId);
    return {
      id: answer.questionId,
      question: question?.question ?? answer.questionId,
      value: typeof answer.value === 'boolean' ? (answer.value ? 'Yes' : 'No') : String(answer.value),
    };
  });

  if (isGenerating) {
    return (
      <SafeAreaView style={styles.container}>
        <GoalSetupProgress
          currentStep={3}
          title="Generating your preview"
          subtitle="We are building a draft plan you can review before anything is saved."
          onBack={() => router.back()}
        />
        <View style={styles.center}>
          <ActivityIndicator color={Colors.accent} size="large" />
          <Text style={styles.loadingTitle}>Building a plan draft...</Text>
          <Text style={styles.loadingText}>
            No goal, tasks, or automation are created until you submit.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (previewError || !plan || !template) {
    return (
      <SafeAreaView style={styles.container}>
        <GoalSetupProgress
          currentStep={3}
          title="Preview unavailable"
          subtitle="You can go back, adjust your answers, and try again."
          onBack={() => router.back()}
        />
        <View style={styles.center}>
          <Text style={styles.errorTitle}>Could not generate your preview</Text>
          <Text style={styles.errorText}>{previewError ?? 'Plan preview is missing.'}</Text>
          <TouchableOpacity style={styles.secondaryButton} onPress={() => void loadPreview()}>
            <Text style={styles.secondaryButtonText}>Retry Preview</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <GoalSetupProgress
        currentStep={isSubmitting ? 4 : 3}
        title={isSubmitting ? 'Launching your goal' : 'Review and launch'}
        subtitle={isSubmitting ? 'Creating the goal and plan now.' : 'Confirm the details before we create your goal and plan.'}
        onBack={isSubmitting ? undefined : () => router.back()}
      />

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.heroCard}>
          <Text style={styles.eyebrow}>Goal draft</Text>
          <Text style={styles.goalTitle}>{goalTitle}</Text>
          <Text style={styles.goalDescription}>{plan.description}</Text>
          <View style={styles.metaRow}>
            <View style={styles.metaPill}>
              <Text style={styles.metaValue}>{plan.estimatedDurationDays}</Text>
              <Text style={styles.metaLabel}>days</Text>
            </View>
            <View style={styles.metaPill}>
              <Text style={styles.metaValue}>{plan.milestones.length}</Text>
              <Text style={styles.metaLabel}>milestones</Text>
            </View>
            <View style={styles.metaPill}>
              <Text style={styles.metaValue}>{plan.tasks.length}</Text>
              <Text style={styles.metaLabel}>draft tasks</Text>
            </View>
          </View>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Template</Text>
          <Text style={styles.templateName}>{template.name}</Text>
          <Text style={styles.templateDescription}>{template.description}</Text>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Your answers</Text>
          {answerRows.length === 0 ? (
            <Text style={styles.emptyText}>No diagnostic answers were provided.</Text>
          ) : (
            answerRows.map((answer) => (
              <View key={answer.id} style={styles.answerRow}>
                <Text style={styles.answerQuestion}>{answer.question}</Text>
                <Text style={styles.answerValue}>{answer.value}</Text>
              </View>
            ))
          )}
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Milestone preview</Text>
          {plan.milestones.map((milestone, index) => (
            <View key={`${milestone.title}-${index}`} style={styles.timelineRow}>
              <View style={styles.timelineMarker}>
                <Text style={styles.timelineNumber}>{index + 1}</Text>
              </View>
              <View style={styles.timelineContent}>
                <Text style={styles.timelineTitle}>{milestone.title}</Text>
                <Text style={styles.timelineDate}>{formatDay(milestone.dueDayOffset)}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>First tasks to expect</Text>
          {plan.tasks.slice(0, 4).map((task, index) => (
            <View key={`${task.title}-${index}`} style={styles.taskRow}>
              <View style={styles.taskHeader}>
                <Text style={styles.taskType}>{task.type}</Text>
                <Text style={styles.taskDay}>{formatDay(task.dayOffset)}</Text>
              </View>
              <Text style={styles.taskTitle}>{task.title}</Text>
              <Text style={styles.taskDescription}>{task.description}</Text>
            </View>
          ))}
        </View>

        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>Nothing has been created yet</Text>
          <Text style={styles.infoText}>
            Submit only after this looks right. The next step saves the goal, creates the plan,
            and makes tasks available from the Goals area.
          </Text>
        </View>

        {submitError && <Text style={styles.submitError}>{submitError}</Text>}

        <TouchableOpacity
          style={[styles.primaryButton, isSubmitting && styles.primaryButtonDisabled]}
          onPress={() => void handleSubmit()}
          disabled={isSubmitting}
          activeOpacity={0.85}
        >
          {isSubmitting ? (
            <ActivityIndicator color={Colors.white} />
          ) : (
            <Text style={styles.primaryButtonText}>Create Goal & Start Plan →</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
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
  scroll: {
    padding: Spacing.lg,
    paddingBottom: Spacing['2xl'],
    gap: Spacing.md,
  },
  loadingTitle: {
    ...TextStyles.h4,
    color: DarkTheme.text.primary,
    textAlign: 'center',
  },
  loadingText: {
    ...TextStyles.body,
    color: DarkTheme.text.secondary,
    textAlign: 'center',
  },
  heroCard: {
    backgroundColor: DarkTheme.surface,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.accent,
    gap: Spacing.md,
  },
  eyebrow: {
    ...TextStyles.caption,
    color: Colors.accent,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  goalTitle: {
    ...TextStyles.h2,
    color: DarkTheme.text.primary,
  },
  goalDescription: {
    ...TextStyles.body,
    color: DarkTheme.text.secondary,
  },
  metaRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  metaPill: {
    flex: 1,
    backgroundColor: DarkTheme.background,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: DarkTheme.border,
    padding: Spacing.sm,
    alignItems: 'center',
  },
  metaValue: {
    ...TextStyles.h4,
    color: DarkTheme.text.primary,
  },
  metaLabel: {
    ...TextStyles.caption,
    color: DarkTheme.text.secondary,
    textAlign: 'center',
  },
  sectionCard: {
    backgroundColor: DarkTheme.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: DarkTheme.border,
    gap: Spacing.sm,
  },
  sectionTitle: {
    ...TextStyles.bodyMedium,
    color: DarkTheme.text.primary,
  },
  templateName: {
    ...TextStyles.h4,
    color: Colors.accent,
  },
  templateDescription: {
    ...TextStyles.small,
    color: DarkTheme.text.secondary,
  },
  answerRow: {
    paddingVertical: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: DarkTheme.border,
    gap: 2,
  },
  answerQuestion: {
    ...TextStyles.small,
    color: DarkTheme.text.secondary,
  },
  answerValue: {
    ...TextStyles.bodyMedium,
    color: DarkTheme.text.primary,
  },
  emptyText: {
    ...TextStyles.small,
    color: DarkTheme.text.secondary,
  },
  timelineRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    alignItems: 'center',
    paddingVertical: Spacing.xs,
  },
  timelineMarker: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineNumber: {
    ...TextStyles.caption,
    color: Colors.white,
    fontWeight: '700',
  },
  timelineContent: {
    flex: 1,
  },
  timelineTitle: {
    ...TextStyles.bodyMedium,
    color: DarkTheme.text.primary,
  },
  timelineDate: {
    ...TextStyles.caption,
    color: DarkTheme.text.secondary,
  },
  taskRow: {
    backgroundColor: DarkTheme.background,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: DarkTheme.border,
    gap: Spacing.xs,
  },
  taskHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  taskType: {
    ...TextStyles.caption,
    color: Colors.accent,
    fontWeight: '700',
  },
  taskDay: {
    ...TextStyles.caption,
    color: DarkTheme.text.secondary,
  },
  taskTitle: {
    ...TextStyles.bodyMedium,
    color: DarkTheme.text.primary,
  },
  taskDescription: {
    ...TextStyles.small,
    color: DarkTheme.text.secondary,
  },
  infoBox: {
    backgroundColor: 'rgba(14, 165, 233, 0.12)',
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(14, 165, 233, 0.36)',
    gap: Spacing.xs,
  },
  infoTitle: {
    ...TextStyles.bodyMedium,
    color: DarkTheme.text.primary,
  },
  infoText: {
    ...TextStyles.small,
    color: DarkTheme.text.secondary,
  },
  primaryButton: {
    backgroundColor: Colors.accent,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  primaryButtonDisabled: {
    opacity: 0.6,
  },
  primaryButtonText: {
    ...TextStyles.button,
    color: Colors.white,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: Colors.accent,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
  },
  secondaryButtonText: {
    ...TextStyles.button,
    color: Colors.accent,
  },
  errorTitle: {
    ...TextStyles.h4,
    color: DarkTheme.text.primary,
    textAlign: 'center',
  },
  errorText: {
    ...TextStyles.body,
    color: DarkTheme.error,
    textAlign: 'center',
  },
  submitError: {
    ...TextStyles.body,
    color: DarkTheme.error,
    textAlign: 'center',
  },
});
