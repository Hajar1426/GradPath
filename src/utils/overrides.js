// The override history is a log (newest first from the server). An advisor's current override
// is their latest line: "set" puts it in place, "removed" takes it away.
// The time is `at` in the demo data and `createdAt` from the server.
export const overrideTime = (h) => h.at ?? h.createdAt;

export function currentOverride(history, advisorId) {
    const latest = history
        .filter((h) => h.advisorId === advisorId)
        .sort((a, b) => new Date(overrideTime(b)) - new Date(overrideTime(a)))[0];
    if (!latest || latest.action !== 'set') return null;
    return { value: latest.value, reason: latest.reason, by: latest.by, at: overrideTime(latest) };
}

// Gives every advisor the override the history says they have. Returns null when nothing changes,
// so the caller does not store the same list again.
export function advisorsWithOverrides(advisors, history) {
    let changed = false;
    const next = advisors.map((a) => {
        const override = currentOverride(history, a.id);
        const before = a.coordinatorOverride ?? null;
        const same = (before === null && override === null) || (before && override && before.value === override.value && before.at === override.at);
        if (same) return a;
        changed = true;
        return { ...a, coordinatorOverride: override };
    });
    return changed ? next : null;
}
