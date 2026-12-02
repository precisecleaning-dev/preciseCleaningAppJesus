import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildJobFinishedEmail, buildTaskAssignedEmail, escapeHtml, formatDateTime, formatDue } from '../emails';

test('formats due dates like the app', () => {
    assert.equal(formatDue('2026-10-28', '14:05'), '10/28/2026 at 2:05 PM');
    assert.equal(formatDue('2026-10-28', '00:30'), '10/28/2026 at 12:30 AM');
    assert.equal(formatDue('2026-10-28', ''), '10/28/2026');
    assert.equal(formatDue('', '09:00'), 'No due date');
});

test('escapes HTML from Firestore', () => {
    assert.equal(escapeHtml('<b>"Tom" & \'Jerry\'</b>'), '&lt;b&gt;&quot;Tom&quot; &amp; &#39;Jerry&#39;&lt;/b&gt;');
});

test('task assigned email', () => {
    const email = buildTaskAssignedEmail({
        task: { title: 'Fix <script>', dueDate: '2026-10-30', dueTime: '09:00', projectTitle: 'Fall campaign', createdByUserName: 'Omar' },
        recipientName: 'Ana',
        appUrl: '',
    });
    assert.equal(email.subject, 'New task: Fix <script>');
    assert.ok(email.html.includes('Fix &lt;script&gt;'));
    assert.ok(!email.html.includes('<script>'));
    assert.ok(email.html.includes('10/30/2026 at 9:00 AM'));
    assert.ok(email.html.includes('Fall campaign'));
    assert.ok(!email.html.includes('Open Precise Cleaning'), 'no button without APP_URL');
    assert.ok(email.text.includes('Created by: Omar'));
});

test('subject is always a single line and the button appears with APP_URL', () => {
    const email = buildTaskAssignedEmail({ task: { title: 'Line one\r\nBcc: someone@else.com' }, recipientName: 'Ana', appUrl: 'https://example.com' });
    assert.equal(email.subject, 'New task: Line one Bcc: someone@else.com');
    assert.ok(email.html.includes('href="https://example.com"'));
});

test('date-times are shown in Texas time, including daylight saving changes', () => {
    assert.equal(formatDateTime('2026-11-26T21:05:00.000Z'), '11/26/2026 at 3:05 PM', 'CST, UTC-6');
    assert.equal(formatDateTime('2026-07-04T14:30:00.000Z'), '07/04/2026 at 9:30 AM', 'CDT, UTC-5');
    assert.equal(formatDateTime('2026-11-27T04:30:00.000Z'), '11/26/2026 at 10:30 PM', 'still the 26th in Texas');
    assert.equal(formatDateTime('not a date'), 'not a date');
    assert.equal(formatDateTime(''), '');
});

test('job completed email', () => {
    const email = buildJobFinishedEmail({
        job: {
            address: '12 <Oak> St',
            city: 'Austin',
            scheduleDate: '2026-11-26',
            employeeFinishedAt: '2026-11-26T21:05:00.000Z',
            employeeFinishedBy: 'Ana Ruiz',
            beforePhotos: ['a', 'b'],
            afterPhotos: ['c'],
        },
        clientName: 'Smith & Co',
        recipientName: 'Omar',
        appUrl: '',
    });
    assert.equal(email.subject, 'Job completed: Smith & Co — 12 <Oak> St');
    assert.ok(email.html.includes('12 &lt;Oak&gt; St, Austin'));
    assert.ok(email.html.includes('Smith &amp; Co'));
    assert.ok(!email.html.includes('<Oak>'));
    assert.ok(email.text.includes('Completed at: 11/26/2026 at 3:05 PM'));
    assert.ok(email.text.includes('Photos: 2 before · 1 after'));
    assert.ok(email.text.includes('Scheduled: 11/26/2026'));
});

test('job email with missing data and a multi-line address keeps a one-line subject', () => {
    const email = buildJobFinishedEmail({ job: { address: 'Line 1\nBcc: x@y.com', employeeFinishedAt: '' }, clientName: 'Unknown client', recipientName: 'Omar', appUrl: '' });
    assert.ok(!/[\r\n]/.test(email.subject));
    assert.ok(email.text.includes('Completed by: Unknown'));
    assert.ok(!email.text.includes('Scheduled:'));
});

test('job email shows time on site, the employee note and up to 3 After photos', () => {
    const email = buildJobFinishedEmail({
        job: {
            address: '12 Oak St',
            employeeStartedAt: '2026-11-26T19:20:00.000Z',
            employeeFinishedAt: '2026-11-26T22:10:00.000Z',
            employeeFinishedBy: 'Ana Ruiz',
            employeeNote: 'Client asked for <b>extra</b> care',
            afterPhotos: ['https://img/1.jpg?x="1"', 'https://img/2.jpg', 'https://img/3.jpg', 'https://img/4.jpg'],
        },
        clientName: 'Smith',
        recipientName: 'Omar',
        appUrl: '',
    });
    assert.ok(email.text.includes('Started at: 11/26/2026 at 1:20 PM'));
    assert.ok(email.text.includes('Time on site: 2h 50m'));
    assert.ok(email.text.includes('Employee note: Client asked for <b>extra</b> care'));
    assert.ok(email.html.includes('Client asked for &lt;b&gt;extra&lt;/b&gt; care'));
    assert.equal((email.html.match(/<img /g) ?? []).length, 3);
    assert.ok(email.html.includes('After photos (first 3)'));
    assert.ok(email.html.includes('src="https://img/1.jpg?x=&quot;1&quot;"'), 'URL escaped inside the attribute');
    assert.ok(email.text.includes('After photos (first 3):\nhttps://img/1.jpg'));
});

test('job email without start, note or photos', () => {
    const email = buildJobFinishedEmail({ job: { address: '1 Elm', employeeFinishedAt: '2026-11-26T22:10:00.000Z' }, clientName: 'Smith', recipientName: 'Omar', appUrl: '' });
    assert.ok(!email.text.includes('Started at'));
    assert.ok(!email.text.includes('Time on site'));
    assert.ok(email.text.includes('Employee note: No note'));
    assert.ok(!email.html.includes('<img '));
});
