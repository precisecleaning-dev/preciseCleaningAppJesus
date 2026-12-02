import assert from 'node:assert/strict';
import { test } from 'node:test';
import { afterPhotoUrls, formatDuration, isAdminRole, isJobJustFinished, latestEmployeeNote, minutesOnSite, photoCountOf, type JobDoc } from '../jobEvents';

const openJob: JobDoc = { client: 'c1', address: '12 Oak St', employeeFinishedAt: null };
const finishedJob: JobDoc = { ...openJob, employeeFinishedAt: '2026-11-26T21:05:00.000Z', employeeFinishedBy: 'Ana Ruiz' };

test('marking a job completed is detected', () => {
    assert.equal(isJobJustFinished(openJob, finishedJob), true);
    assert.equal(isJobJustFinished({ client: 'c1' }, finishedJob), true, 'field missing before');
    assert.equal(isJobJustFinished(null, finishedJob), true, 'created already completed');
});

test('nothing else counts as completing', () => {
    assert.equal(isJobJustFinished(finishedJob, { ...finishedJob, afterPhotos: ['x'] }), false, 'edit after completed');
    assert.equal(isJobJustFinished(finishedJob, openJob), false, 'undo');
    assert.equal(isJobJustFinished(openJob, { ...openJob, beforePhotos: ['x'] }), false, 'edit while open');
    assert.equal(isJobJustFinished(finishedJob, null), false, 'deleted');
    assert.equal(isJobJustFinished(openJob, { ...openJob, employeeFinishedAt: '  ' }), false, 'blank value');
});

test('undo and complete again notifies again', () => {
    assert.equal(isJobJustFinished(openJob, { ...finishedJob, employeeFinishedAt: '2026-11-26T22:00:00.000Z' }), true);
});

test('admin role by name, any capitalization', () => {
    assert.equal(isAdminRole({ name: 'Admin' }), true);
    assert.equal(isAdminRole({ name: ' ADMIN ' }), true);
    assert.equal(isAdminRole({ name: 'Owner' }), false);
    assert.equal(isAdminRole({ name: 'Administrator' }), false);
    assert.equal(isAdminRole({}), false);
});

test('photo counts ignore anything that is not a URL text', () => {
    assert.equal(photoCountOf(['a', 'b', '', null, 3]), 2);
    assert.equal(photoCountOf(undefined), 0);
});

test('latest employee note comes from the newest history entry, then the last line', () => {
    const history = [
        { field: 'employeeNote', text: 'Gate code 1234', at: '2026-11-26T18:00:00.000Z' },
        { field: 'note', text: 'Office note, not shown', at: '2026-11-26T23:00:00.000Z' },
        { field: 'employeeNote', text: 'Broken vase in kitchen', at: '2026-11-26T20:00:00.000Z' },
    ];
    assert.equal(latestEmployeeNote({ notesHistory: history, employeeNote: 'old' }), 'Broken vase in kitchen');
    assert.equal(latestEmployeeNote({ employeeNote: 'first line\n  last line  \n' }), 'last line');
    assert.equal(latestEmployeeNote({}), '');
    assert.equal(latestEmployeeNote({ notesHistory: 'broken', employeeNote: '' }), '');
    assert.equal(latestEmployeeNote({ employeeNote: 'x'.repeat(600) }).length, 500);
});

test('after photos: only https links, at most the requested amount', () => {
    const job: JobDoc = { afterPhotos: ['https://a.jpg', 'javascript:alert(1)', 'http://b.jpg', '', 'https://c.jpg', 'https://d.jpg', 'https://e.jpg'] };
    assert.deepEqual(afterPhotoUrls(job, 3), ['https://a.jpg', 'https://c.jpg', 'https://d.jpg']);
    assert.deepEqual(afterPhotoUrls({}, 3), []);
});

test('time on site', () => {
    assert.equal(minutesOnSite({ employeeStartedAt: '2026-11-26T19:20:00.000Z', employeeFinishedAt: '2026-11-26T22:10:00.000Z' }), 170);
    assert.equal(minutesOnSite({ employeeFinishedAt: '2026-11-26T22:10:00.000Z' }), null, 'no start');
    assert.equal(minutesOnSite({ employeeStartedAt: '2026-11-26T23:00:00.000Z', employeeFinishedAt: '2026-11-26T22:10:00.000Z' }), null, 'out of order');
    assert.equal(formatDuration(170), '2h 50m');
    assert.equal(formatDuration(45), '45m');
    assert.equal(formatDuration(120), '2h');
    assert.equal(formatDuration(0), '0m');
});
