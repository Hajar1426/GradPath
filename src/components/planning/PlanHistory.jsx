import StatusBadge from '../common/StatusBadge';

function formatDate(value) {
    if (!value) return '';
    return new Date(value).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

// Every submitted version of a degree plan, newest first, with the advisor's decision
// and comments. Used on the student's plan page and on the advisor's review page.
export default function PlanHistory({
    versions = [],
    title = 'Feedback and history',
    emptyText = 'No version has been submitted yet.',
}) {
    const sorted = [...versions].sort((a, b) => b.version - a.version);

    return (
        <section className="panel plan-history">
            <h2>{title}</h2>

            {sorted.length === 0 ? (
                <p className="plan-history__empty">{emptyText}</p>
            ) : (
                <ol className="plan-history__list">
                    {sorted.map((version) => (
                        <li key={version.id} className="plan-history__item">
                            <div className="plan-history__head">
                                <strong>Version {version.version}</strong>
                                <span className="plan-history__date">
                                    Submitted {formatDate(version.submittedAt)}
                                </span>
                                <StatusBadge
                                    status={version.decision ?? 'submitted'}
                                    label={version.decision ? undefined : 'Waiting for advisor'}
                                />
                            </div>

                            {(version.comments ?? []).map((comment) => (
                                <blockquote
                                    key={comment.id ?? comment.at}
                                    className="plan-history__comment"
                                >
                                    <p>{comment.text}</p>
                                    <span>Advisor · {formatDate(comment.at)}</span>
                                </blockquote>
                            ))}
                        </li>
                    ))}
                </ol>
            )}
        </section>
    );
}
