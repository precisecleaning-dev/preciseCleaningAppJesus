import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import { logger } from 'firebase-functions';
import { clientNameOf } from './clients';
import { buildJobFinishedEmail } from './emails';
import { isJobJustFinished, type JobDoc } from './jobEvents';
import { SMTP_SECRETS } from './mailer';
import { deliverOnce } from './notificationLog';
import { adminRecipients } from './recipients';

const appUrl = () => process.env.APP_URL?.trim() ?? '';

// Runs for every write to a job (photos, notes, calendar sync…), from the web or the phone. It leaves right away
// unless the job was just marked completed; then every Admin gets an email (the person who marked it included).
export const notifyonjobwrite = onDocumentWritten({ document: 'properties/{propertyId}', region: 'us-central1', secrets: SMTP_SECRETS }, async (event) => {
    const before = event.data?.before?.exists ? (event.data.before.data() as JobDoc) : null;
    const after = event.data?.after?.exists ? (event.data.after.data() as JobDoc) : null;
    if (!after || !isJobJustFinished(before, after)) return;
    const { propertyId } = event.params;

    const [admins, clientName] = await Promise.all([adminRecipients(), clientNameOf(after.client)]);
    logger.info(`Job ${propertyId} completed: notifying ${admins.length} admin(s).`);
    await Promise.all(
        admins.map((admin) =>
            deliverOnce({
                notificationId: `${event.id}_job_finished_${admin.userId}`,
                kind: 'job_finished',
                recipient: admin,
                email: buildJobFinishedEmail({ job: after, clientName, recipientName: admin.name, appUrl: appUrl() }),
                propertyId,
            }),
        ),
    );
});
