import StatusBadge from '../common/StatusBadge';

function formatDate(value) {
    if (!value) return '';
    return new Date(value).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

// Courses added and removed between a version and the one before it (version comparison).
function changesSince(version, previous) {
    const coursesOf = (item) => new Set((item.terms ?? []).flatMap((term) => term.courses ?? []));
    const now = coursesOf(version);
    const before = coursesOf(previous);
    return {
        added: [...now].filter((code) => !before.has(code)),
        removed: [...before].filter((code) => !now.has(code)),
    };
}

// Every submitted version of a degree plan, newest first, with the advisor's decision
// and comments. Used on the student's plan page and on the advisor's review page.
export default function PlanHistory({
    versions = [],
    title = 'Feedback and history',
    emptyText = 'No version has been submitted yet.',
    showChanges = false, // the advisor page shows what changed since the previous version
}) {
    const sorted = [...versions].sort((a, b) => b.version - a.version);

    return (
        <section className="panel plan-history">
            <h2>{title}</h2>

            {sorted.length === 0 ? (
                <p className="plan-history__empty">{emptyText}</p>
            ) : (
                <ol className="plan-history__list">
                    {sorted.map((version, index) => {
                        const previous = sorted[index + 1]; // newest first, so the next one is older
                        const changes = showChanges && previous ? changesSince(version, previous) : null;

                        return (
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

                            {changes && (
                                <p className="plan-history__changes">
                                    {changes.added.length === 0 && changes.removed.length === 0
                                        ? `No course changes since version ${previous.version}.`
                                        : [
                                              changes.added.length > 0 && `Added: ${changes.added.join(', ')}`,
                                              changes.removed.length > 0 && `Removed: ${changes.removed.join(', ')}`,
                                          ]
                                              .filter(Boolean)
                                              .join(' · ') + ` (compared with version ${previous.version})`}
                                </p>
                            )}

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
                        );
                    })}
                </ol>
            )}
        </section>
    );
}