import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { resumePosition, enqueueSave, pendingSave } from '../../resources/js/videoPlayback.js';

// Exercise the player's event handlers and asynchronous saves without a browser.
const source = readFileSync(new URL('../../resources/js/Components/VideoPlayer.vue', import.meta.url), 'utf8')
    .match(/<script setup>([\s\S]*?)<\/script>/)[1].replace(/^import .*;$/gm, '');
async function player(position = 0, startOver = false) {
    const logout = {};
    const page = {
        hidden: false, position,
        addEventListener(name, fn) { this[name] = fn; },
        removeEventListener(name) { delete this[name]; },
    };
    const events = {}, requests = [], emitted = [];
    let mount, unmount, tick;
    const video = { currentTime: 50, duration: 200, paused: false,
        addEventListener: (name, handler) => { const previous = events[name];
            events[name] = () => { previous?.(); handler(); }; },
        play: () => Promise.resolve(), pause() { this.paused = true; },
    };
    const context = vm.createContext({
        defineProps: () => ({ path: 'movie.mp4', hash: null, lastPosition: 12, startOver }),
        defineEmits: () => (name, payload) => emitted.push({ name, ...payload }),
        ref: value => ({ value }), resumePosition, enqueueSave, pendingSave,
        inject: () => logout, document: page, window: page,
        onMounted: fn => { mount = fn; }, onBeforeUnmount: fn => { unmount = fn; },
        setInterval: fn => { tick = fn; return 1; }, clearInterval() {},
        route: name => name,
        axios: { post: (url, payload, options) => url === 'videos.position'
            ? Promise.resolve(page.position).then(position => ({ data: { position } }))
            : new Promise((resolve, reject) => requests.push({ url, payload, options, resolve, reject })) },
    });
    vm.runInContext(source + '\nglobalThis.player = { video, progressError };', context);
    context.player.video.value = video;
    await mount();
    events.loadedmetadata();
    if (!position) video.currentTime = 50;
    events.playing();
    return { page, logout, events, requests, emitted, video, tick, unmount, error: context.player.progressError };
}
const flush = () => new Promise(resolve => setImmediate(resolve));

test('periodic save updates the playlist only after success, without reloading', async () => {
    const p = await player();
    p.tick();
    assert.equal(p.requests[0].payload.time, 50);
    assert.equal(p.emitted.length, 0);
    p.requests[0].resolve({ data: { progress_percent: 25 } });
    await flush();
    assert.deepEqual(p.emitted, [{ name: 'progress-saved', path: 'movie.mp4', percent: 25 }]);
});

test('pause, rewind and end propagate server percentages including zero and completion', async () => {
    const p = await player();
    for (const [event, time, percent] of [['pause', 50, 25], ['seeked', 0, 0], ['ended', 200, 100]]) {
        p.video.currentTime = time;
        p.events[event]();
        p.requests.at(-1).resolve({ data: { progress_percent: percent } });
        await flush();
        assert.equal(p.emitted.at(-1).percent, percent);
    }
});

test('writes are serialized so a late save cannot overwrite the end position', async () => {
    const p = await player();
    p.tick();
    p.video.currentTime = 200;
    p.events.ended();
    assert.equal(p.requests.length, 1);
    p.requests[0].resolve({ data: { progress_percent: 25 } });
    await flush();
    assert.equal(p.requests[1].payload.time, 200);
    p.requests[1].resolve({ data: { progress_percent: 100 } });
    await flush();
    assert.equal(p.emitted.length, 1);
    assert.equal(p.emitted[0].percent, 100);
});

test('failed saves retain the displayed value and successful retry clears the error', async () => {
    const p = await player();
    p.tick();
    p.requests[0].reject(new Error('offline'));
    await flush();
    assert.equal(p.error.value, true);
    assert.equal(p.emitted.length, 0);
    p.tick();
    p.requests[1].resolve({ data: { progress_percent: null } });
    await flush();
    assert.equal(p.error.value, false);
    assert.equal(p.emitted[0].percent, null);
});

test('leaving a video prevents its pending saves from updating another video', async () => {
    const p = await player();
    p.tick();
    p.unmount();
    for (const request of p.requests) request.resolve({ data: { progress_percent: 25 } });
    await flush();
    assert.equal(p.emitted.length, 0);
});

test('mount refreshes stale page props, but explicit Play Next starts at zero', async () => {
    assert.equal((await player(155)).video.currentTime, 155);
    assert.equal((await player(155, true)).video.currentTime, 0);
});

test('hide saves once, a hidden reset cannot overwrite it, and wake reads fresh progress', async () => {
    const p = await player(100);
    p.video.currentTime = 155;
    p.video.paused = true;
    p.page.hidden = true;
    p.page.visibilitychange();
    p.page.pagehide();
    assert.equal(p.requests[0].payload.time, 155);
    assert.equal(p.requests[0].options.fetchOptions.keepalive, true);
    p.requests[0].resolve({ data: { progress_percent: 77.5 } });
    await flush();
    p.video.currentTime = 12;
    p.events.seeked();
    p.events.pause();
    assert.equal(p.requests.length, 1);
    p.page.position = 160;
    p.page.hidden = false;
    await p.page.pageshow();
    assert.equal(p.video.currentTime, 160);
    p.events.loadedmetadata();
    assert.equal(p.video.currentTime, 160);
});

test('a native rewind during wake wins over the delayed server response', async () => {
    const p = await player(155);
    p.video.paused = true;
    p.page.pagehide();
    let finish;
    p.page.position = new Promise(resolve => { finish = resolve; });
    const wake = p.page.pageshow();
    await flush();
    p.video.currentTime = 0;
    p.events.seeked();
    finish(155);
    await wake;
    assert.equal(p.video.currentTime, 0);
    assert.equal(p.requests[0].payload.time, 0);
    p.requests[0].resolve({ data: { progress_percent: 0 } });
    await flush();
});

test('logout waits for the final save and unmount does not repeat it', async () => {
    const p = await player(150);
    p.video.currentTime = 22;
    p.events.seeked();
    let done = false;
    const logout = p.logout.value().then(ok => { done = ok; });
    await flush();
    assert.equal(done, false);
    assert.equal(p.video.paused, true);
    p.requests[0].resolve({ data: { progress_percent: 11 } });
    await logout;
    assert.equal(done, true);
    p.unmount();
    assert.equal(p.requests.length, 1);
    assert.equal(p.page.pagehide, undefined);
});

test('logout during a pending native jump persists its target and reports failure', async () => {
    const p = await player(150);
    p.video.seeking = true;
    p.video.currentTime = 3;
    const logout = p.logout.value();
    assert.equal(p.requests[0].payload.time, 3);
    p.requests[0].reject(new Error('offline'));
    assert.equal(await logout, false);
    assert.equal(p.error.value, true);
});

test('a failed save survives wake and retries the local rewind on logout', async () => {
    const p = await player(150);
    p.video.currentTime = 30;
    p.events.seeked();
    p.requests[0].reject(new Error('offline'));
    await flush();
    p.video.paused = true;
    p.page.pagehide();
    p.requests[1].reject(new Error('offline'));
    p.video.currentTime = 0;
    await p.page.pageshow();
    assert.equal(p.video.currentTime, 30);
    const logout = p.logout.value();
    assert.equal(p.requests[2].payload.time, 30);
    p.requests[2].resolve({ data: { progress_percent: 15 } });
    assert.equal(await logout, true);
});
