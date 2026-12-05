import { Link } from 'react-router-dom';

import PageHeader from '../../components/layout/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import { ROLES } from '../../data/statusValues';
import { programLabel } from '../../data/programRules';
import { useAuth } from '../../hooks/useAuth';
import { useData } from '../../hooks/useData';
import { useServerPlans } from '../../hooks/useServerPlans';

export default function PlanReviewPage() {
    const { currentUser } = useAuth();
    const { data } = useData();
    const { loading, error } = useServerPlans(); // plans come from the back end

    const advisor = (data.advisors ?? []).find(
        (item) => item.userId === currentUser.id
    );

    const advisees = advisor
        ? (data.students ?? []).filter(
              (student) => student.advisorId === advisor.id
          )
        : [];

    const adviseeIds = new Set(
        advisees.map((student) => student.userId)
    );

    const isAdvisor = currentUser.role === ROLES.ADVISOR;
    const basePath = isAdvisor ? '/advisor/plans' : '/coordinator/plans';

    const plans = (data.degreePlans ?? []).filter(
        (plan) => !isAdvisor || adviseeIds.has(plan.userId)
    );

    function studentName(userId) {
        return (
            (data.users ?? []).find(
                (user) => user.id === userId
            )?.name ?? userId
        );
    }

    return (
        <main className="page page--plain">
            <PageHeader
                title="Degree Plan Reviews"
                subtitle={
                    isAdvisor
                        ? 'Review submitted degree plans from your advisees.'
                        : 'View the degree plans of all graduate students.'
                }
            />

            <section className="panel">
                {loading ? (
                    <p>Loading degree plans…</p>
                ) : error ? (
                    <p>Could not load degree plans: {error.message}</p>
                ) : plans.length === 0 ? (
                    <EmptyState
                        title="No degree plans"
                        message={
                        isAdvisor
                            ? 'There are no advisee degree plans to review.'
                            : 'No student has a degree plan yet.'
                                }
                    />
                ) : (
                    <div className="table-wrap">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Student</th>
                                    <th>Program</th>
                                    <th>Version</th>
                                    <th>Status</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                {plans.map((plan) => (
                                    <tr key={plan.id}>
                                        <td>
                                            {studentName(
                                                plan.userId
                                            )}
                                        </td>

                                        <td>{programLabel(plan.program)}</td>

                                        <td>
                                            Version{' '}
                                            {plan.currentVersion ??
                                                0}
                                        </td>

                                        <td>
                                            <StatusBadge
                                                status={
                                                    plan.status
                                                }
                                            />
                                        </td>

                                        <td>
                                            <Link
                                                className="btn btn--ghost"
                                                to={`${basePath}/${plan.id}`}
                                            >
                                                {isAdvisor ? 'Review' : 'View'}
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </main>
    );
}