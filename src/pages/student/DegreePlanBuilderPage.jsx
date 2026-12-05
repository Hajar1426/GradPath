import { useEffect, useState } from 'react';

import PageHeader from '../../components/layout/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import ConfirmationDialog from '../../components/common/ConfirmationDialog';

import PlanChecklist from '../../components/planning/PlanChecklist';
import PlanBoard from '../../components/planning/PlanBoard';
import CoursePicker from '../../components/planning/CoursePicker';

import { useAuth } from '../../hooks/useAuth';
import { useData } from '../../hooks/useData';
import { useStudentInfo } from '../../hooks/useStudentInfo';
import { useToast } from '../../hooks/useToast';

import { validatePlan } from '../../utils/validatePlan';
import { programLabel } from '../../data/programRules';
import { fetchMyPlan, saveMyDraft, submitMyPlan } from '../../api/degreePlans';

// Copies the saved terms so the page can edit them without changing the store.
function copyTerms(plan) {
    return (plan?.terms ?? []).map((term) => ({
        ...term,
        courses: [...(term.courses ?? [])],
    }));
}

export default function DegreePlanBuilderPage() {
    const { currentUser } = useAuth();
    const { data, updateCollection, replaceCollection } = useData();
    const studentInfo = useStudentInfo();
    const { showToast } = useToast();

    const plan = data.degreePlans.find(
        (item) => item.userId === currentUser.id
    );

    // ---------------------------------------------------------
    // LOAD THE PLAN FROM THE SERVER
    // ---------------------------------------------------------
    // The server stores the student's database id in userId, but pages compare
    // plan.userId with currentUser.id (demo accounts keep their old local id),
    // so the loaded plan gets the signed-in user's id.

    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true; // ignore the answer if the page closed before it arrived

        fetchMyPlan()
            .then((saved) => {
                if (active) replaceCollection('degreePlans', [{ ...saved, userId: currentUser.id }]);
            })
            .catch((error) => {
                if (!active) return;
                if (error.status === 404) replaceCollection('degreePlans', []); // no plan yet
                else showToast(`Could not load your degree plan: ${error.message}`);
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [currentUser.id, replaceCollection, showToast]);

    // The page edits a copy of the saved terms. When the saved plan changes
// (first load or after Save draft), the copy is reset during render.
const [terms, setTerms] = useState(() => copyTerms(plan));
const [syncedPlan, setSyncedPlan] = useState(plan);
const [selectedTerm, setSelectedTerm] = useState(null);
const [submitDialogOpen, setSubmitDialogOpen] = useState(false);

if (plan !== syncedPlan) {
    setSyncedPlan(plan);
    setTerms(copyTerms(plan));
}

    // ---------------------------------------------------------
    // UNSAVED CHANGES
    // ---------------------------------------------------------

    const hasUnsavedChanges =
        Boolean(plan) &&
        JSON.stringify(terms) !== JSON.stringify(plan.terms);

    useEffect(() => {
        function handleBeforeUnload(event) {
            if (!hasUnsavedChanges) {
                return;
            }

            event.preventDefault();
            event.returnValue = '';
        }

        window.addEventListener(
            'beforeunload',
            handleBeforeUnload
        );

        return () => {
            window.removeEventListener(
                'beforeunload',
                handleBeforeUnload
            );
        };
    }, [hasUnsavedChanges]);

    // ---------------------------------------------------------
    // NO PLAN
    // ---------------------------------------------------------

    if (loading) {
        return (
            <main className="page page--plain plan-page">
                <PageHeader
                    title="Degree Plan"
                    subtitle="Build and review your academic plan."
                />

                <section className="panel">
                    <p>Loading your degree plan…</p>
                </section>
            </main>
        );
    }

    if (!plan) {
        return (
            <main className="page page--plain plan-page">
                <PageHeader
                    title="Degree Plan"
                    subtitle="Build and review your academic plan."
                />

                <section className="panel">
                    <p>No degree plan was found for your account.</p>
                </section>
            </main>
        );
    }

    // ---------------------------------------------------------
    // LIVE VALIDATION
    // ---------------------------------------------------------

    const validation = validatePlan({
        program: plan.program,
        majorArea: plan.majorArea,
        terms,
        courses: data.courses ?? [],
        offerings: data.offerings ?? [],
        recommendedCourses: studentInfo?.minCourses,
    });

    const blockingRequirements =
        validation.requirements.filter(
            (requirement) =>
                requirement.type !== 'warning' &&
                !requirement.met
        );

    const canSubmit =
        blockingRequirements.length === 0 &&
        !hasUnsavedChanges;

    // ---------------------------------------------------------
    // REMOVE COURSE
    // ---------------------------------------------------------

    function removeCourse(termCode, courseCode) {
        setTerms((currentTerms) =>
            currentTerms.map((term) =>
                term.term === termCode
                    ? {
                          ...term,
                          courses: (term.courses ?? []).filter(
                              (code) => code !== courseCode
                          ),
                      }
                    : term
            )
        );
    }

    // ---------------------------------------------------------
    // MOVE COURSE
    // ---------------------------------------------------------

    function moveCourse(
        courseCode,
        fromTermCode,
        toTermCode
    ) {
        if (fromTermCode === toTermCode) {
            return;
        }

        setTerms((currentTerms) =>
            currentTerms.map((term) => {
                if (term.term === fromTermCode) {
                    return {
                        ...term,
                        courses: (term.courses ?? []).filter(
                            (code) => code !== courseCode
                        ),
                    };
                }

                if (term.term === toTermCode) {
                    return {
                        ...term,
                        courses: [
                            ...(term.courses ?? []),
                            courseCode,
                        ],
                    };
                }

                return term;
            })
        );
    }

    // ---------------------------------------------------------
    // ADD COURSE
    // ---------------------------------------------------------

    function addCourse(termCode, courseCode) {
        const alreadyExists = terms.some((term) =>
            (term.courses ?? []).includes(courseCode)
        );

        if (alreadyExists) {
            return;
        }

        setTerms((currentTerms) =>
            currentTerms.map((term) =>
                term.term === termCode
                    ? {
                          ...term,
                          courses: [
                              ...(term.courses ?? []),
                              courseCode,
                          ],
                      }
                    : term
            )
        );

        setSelectedTerm(null);
    }

    // ---------------------------------------------------------
    // SAVE DRAFT
    // ---------------------------------------------------------

    async function saveDraft() {
        try {
            const saved = await saveMyDraft(terms);

            updateCollection('degreePlans', (plans) =>
                plans.map((item) =>
                    item.id === plan.id
                        ? { ...saved, userId: currentUser.id }
                        : item
                )
            );

            showToast('Degree plan draft saved.');
        } catch (error) {
            // For example: "Not in the course catalog: ICS 999"
            showToast(
                `Could not save: ${error.details?.[0]?.message ?? error.message}`
            );
        }
    }

    // ---------------------------------------------------------
    // SUBMIT FOR ADVISOR REVIEW
    // ---------------------------------------------------------

    async function submitPlan() {
        if (hasUnsavedChanges) {
            showToast(
                'Save your draft before submitting.'
            );

            setSubmitDialogOpen(false);
            return;
        }

        if (blockingRequirements.length > 0) {
            showToast(
                'Complete the required degree-plan items before submitting.'
            );

            setSubmitDialogOpen(false);
            return;
        }

        try {
            // The server saves a frozen copy (a new version) and marks the plan submitted.
            const { plan: saved, version } = await submitMyPlan();

            updateCollection('planVersions', (versions) => [
                ...versions,
                version,
            ]);

            updateCollection('degreePlans', (plans) =>
                plans.map((item) =>
                    item.id === plan.id
                        ? { ...saved, userId: currentUser.id }
                        : item
                )
            );

            showToast(
                'Degree plan submitted for advisor review.'
            );
        } catch (error) {
            showToast(`Could not submit: ${error.message}`);
        } finally {
            setSubmitDialogOpen(false);
        }
    }

    // ---------------------------------------------------------
    // PAGE
    // ---------------------------------------------------------

    return (
        <main className="page page--plain plan-page">
            <div className="plan-page__header">
                <PageHeader
                    title="Degree Plan"
                    subtitle={
    plan.majorArea
        ? `${programLabel(plan.program)} • Area ${plan.majorArea}`
        : programLabel(plan.program)
}
                />

                <div className="plan-page__actions">
                    <StatusBadge status={plan.status} />

                    {hasUnsavedChanges && (
                        <span className="plan-page__unsaved">
                            Unsaved changes
                        </span>
                    )}

                    <Button
                        type="button"
                        variant="ghost"
                        disabled={!hasUnsavedChanges}
                        onClick={saveDraft}
                    >
                        Save draft
                    </Button>

                    <Button
                        type="button"
                        disabled={!canSubmit}
                        onClick={() =>
                            setSubmitDialogOpen(true)
                        }
                    >
                        Submit for advisor review
                    </Button>
                </div>
            </div>

            <section className="panel plan-page__requirements">
                <PlanChecklist
                    requirements={validation.requirements}
                    warnings={validation.warnings}
                />
            </section>

            <section className="panel plan-page__timeline">
                <PlanBoard
                    terms={terms}
                    courses={data.courses ?? []}
                    onRemoveCourse={removeCourse}
                    onMoveCourse={moveCourse}
                    onAddCourse={setSelectedTerm}
                />
            </section>

            <CoursePicker
                open={Boolean(selectedTerm)}
                term={selectedTerm}
                courses={data.courses ?? []}
                offerings={data.offerings ?? []}
                plannedTerms={terms}
                onClose={() =>
                    setSelectedTerm(null)
                }
                onAdd={addCourse}
            />

            <ConfirmationDialog
                open={submitDialogOpen}
                title="Submit degree plan?"
                message="Your saved degree plan will be submitted to your advisor for review. Your advisor can approve it or request changes."
                confirmLabel="Submit plan"
                cancelLabel="Cancel"
                onConfirm={submitPlan}
                onCancel={() =>
                    setSubmitDialogOpen(false)
                }
            />
        </main>
    );
}