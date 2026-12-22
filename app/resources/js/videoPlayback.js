// Positions are stored as whole seconds; the final stored second counts as the end.
export function resumePosition(position, duration) {
    if (!Number.isFinite(position) || position <= 0) return 0;
    if (Number.isFinite(duration) && duration > 0 && position >= Math.floor(duration)) return 0;
    return position;
}

// A new player can mount before the previous player's final POST completes.
const pending = new Map();
export function pendingSave(path) {
    return pending.get(path);
}

export function enqueueSave(path, save) {
    const previous = pendingSave(path);
    const request = previous ? previous.then(save, save) : save();
    pending.set(path, request);
    const clear = () => {
        if (pendingSave(path) === request) pending.delete(path);
    };
    request.then(clear, clear);
    return request;
}
