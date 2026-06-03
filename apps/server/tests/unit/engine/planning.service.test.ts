import { planningService } from '../../../src/engine/planning/planning.service';
import { TrustTier } from '@lyfestack/shared';
import type { DiagnosticAnswer } from '../../../src/templates/template.types';

const context = {
  userId: 'user-preview',
  trustTier: TrustTier.AUTONOMOUS,
  engagementVelocity: 0.5,
  currentTaskLoad: 0,
};

const answers: DiagnosticAnswer[] = [
  { questionId: 'dq-prod-distractions', value: 2 },
  { questionId: 'dq-prod-work-type', value: 'Coding' },
  { questionId: 'dq-prod-remote', value: true },
];

describe('PlanningService.previewPlan', () => {
  it('returns a plan draft without consuming the persisted plan slot', () => {
    const templateId = 'tpl-productivity-focus';
    const goalId = `goal-preview-${Date.now()}`;

    const preview = planningService.previewPlan(templateId, answers, context);

    expect(preview.title).toBe('Deep Work System');
    expect(preview.milestones.length).toBeGreaterThan(0);
    expect(preview.tasks.length).toBeGreaterThan(0);

    const savedPlan = planningService.createPlan(goalId, templateId, answers, context);

    expect(savedPlan.goalIds).toEqual([goalId]);
    expect(savedPlan.title).toBe(preview.title);
  });
});
