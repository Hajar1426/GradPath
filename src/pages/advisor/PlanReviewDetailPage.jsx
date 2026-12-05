import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import PageHeader from '../../components/layout/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import ConfirmationDialog from '../../components/common/ConfirmationDialog';
import PlanBoard from '../../components/planning/PlanBoard';
import PlanHistory from '../../components/planning/PlanHistory';

import { useAuth } from '../../hooks/useAuth';
import { useData } from '../../hooks/useData';
import { useToast } from '../../hooks/useToast';
import { useServerPlans } from '../../hooks/useServerPlans';
import { decidePlan, fetchPlanVersions } from '../../api/degreePlans';

import { ROLES } from '../../data/statusValues';
import { programLabel } from '../../data/programRules';

export default function PlanReviewDetailPage() {
    const { id } = useParams();

    const { currentUser } = useAuth();

    const {
        data,
        updateCollection,
    } = useData();

    const { showToast } = useToast();

    const [comment, setComment] = useState('');
    const [decision, setDecision] = useState(null);
    
    // ---------------------------------------------------------
    // LOAD FROM THE SERVER: all plans, then this plan's versions
    // ---------------------------------------------------------

    const { loading } = useServerPlans();

    useEffect(() => {
        let active = true;
        fetchPlanVersions(id)
            .then((versions) => {
                if (!active) return;
                // Keep other plans' versions, replace this plan's with the server's copy.
                updateCollection('planVersions', (list) => [
                    ...(list ?? []).filter((version) => version.planId !== id),
                    ...versions,
                ]);
            })
            .catch((error) => console.error('Could not load plan versions:', error.message));
        return () => {
            active = false;
        };
    }, [id, updateCollection]);

    const advisor = (data.advisors ?? []).find(
        (item) => item.userId === currentUser.id
    );

    const plan = (data.degreePlans ?? []).find(
        (item) => item.id === id
    );

    const student = plan
        ? (data.students ?? []).find(
              (item) => item.userId === plan.userId
          )
        : null;

    const user = plan
        ? (data.users ?? []).find(
              (item) => item.id === plan.userId
          )
        : null;

    const isAdvisor = currentUser.role === ROLES.ADVISOR;
    const basePath = isAdvisor ? '/advisor/plans' : '/coordinator/plans';

    const allowed = isAdvisor
        ? Boolean(advisor && student && student.advisorId === advisor.id)
        : true;
    if (loading) {
        return (
            <main className="page page--plain">
                <PageHeader
                    title="Degree Plan Review"
                    subtitle="Loading the degree plan…"
                />
            </main>
        );
    }
    if (!plan || !allowed) {
        return (
            <main className="page page--plain">
                <PageHeader
                    title="Degree Plan Review"
                    subtitle="The requested plan could not be found."
                />

                <section className="panel">
                    <p>
                        You do not have access to this degree plan.
                    </p>
                </section>
            </main>
        );
    }

    const latestVersion = (data.planVersions ?? [])
        .filter((version) => version.planId === plan.id)
        .sort((a, b) => b.version - a.version)[0];

    const reviewTerms =
        latestVersion?.terms ?? plan.terms ?? [];

        async function submitDecision() {
        if (!decision) {
            return;
        }

        try {
            // The server updates the plan and its latest version, and notifies the student.
            const { plan: saved, version } = await decidePlan(
                plan.id,
                decision,
                comment.trim()
            );

            updateCollection('degreePlans', (plans) =>
                plans.map((item) =>
                    item.id === plan.id
                        ? { ...saved, userId: plan.userId }
                        : item
                )
            );

            updateCollection('planVersions', (versions) =>
                versions.map((item) =>
                    item.id === version.id ? version : item
                )
            );

            setComment('');

            showToast(
                decision === 'approved'
                    ? 'Degree plan approved.'
                    : 'Changes requested from the student.'
            );
        } catch (error) {
            showToast(`Could not save the decision: ${error.message}`);
        } finally {
            setDecision(null);
        }
    }

    return (
        <main className="page page--plain">
            <div className="page__toolbar">
                <PageHeader
                    title={user?.name ?? 'Degree Plan Review'}
                    subtitle={
                        `${programLabel(plan.program)} • ` +
                        `Version ${latestVersion?.version ?? plan.currentVersion ?? 0}`
                    }
                />

                <StatusBadge status={plan.status} />
            </div>

            <section className="panel">
                <PlanBoard
                    terms={reviewTerms}
                    courses={data.courses ?? []}
                />
            </section>
            
            <PlanHistory
                title="Version history"
                versions={(data.planVersions ?? []).filter((version) => version.planId === plan.id)}
                emptyText="This plan has not been submitted yet."
                showChanges
            />
    {isAdvisor && (
            <section className="panel plan-review__decision">
                <div>
                    <h2>Advisor decision</h2>
                    <p>
                        Add feedback for the student, then approve
                        the plan or request changes.
                    </p>
                </div>

                <label className="plan-review__comment">
                    <span>Feedback</span>

                    <textarea
                        value={comment}
                        onChange={(event) =>
                            setComment(event.target.value)
                        }
                        placeholder="Add feedback for the student..."
                        rows={4}
                    />
                </label>

                <div className="plan-review__actions">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() =>
                            setDecision('changes_requested')
                        }
                    >
                        Request changes
                    </Button>

                    <Button
                        type="button"
                        onClick={() =>
                            setDecision('approved')
                        }
                    >
                        Approve plan
                    </Button>
                </div>
            </section>
     )}
            <Link
                className="btn btn--ghost"
                to={basePath}
            >
                Back to degree plans
            </Link>

            <ConfirmationDialog
                open={Boolean(decision)}
                title={
                    decision === 'approved'
                        ? 'Approve degree plan?'
                        : 'Request changes?'
                }
                message={
                    decision === 'approved'
                        ? 'The student will be notified that the submitted degree plan has been approved.'
                        : 'The student will be notified that changes are required before submitting another version.'
                }
                confirmLabel={
                    decision === 'approved'
                        ? 'Approve plan'
                        : 'Request changes'
                }
                onConfirm={submitDecision}
                onCancel={() => setDecision(null)}
            />
        </main>
    );
}