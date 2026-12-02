import { t } from '../constants/strings';
import { useOutbox } from '../context/OutboxContext';
import { useNoteComposer } from '../hooks/useNoteComposer';
import type { Property } from '../types';
import type { AttachmentListItem } from './AttachmentList';
import NoteThread from './NoteThread';

interface Props {
    job: Property;
    clientName: string;
    /** "Client — Address", for the activity log. */
    label: string;
    myEmail: string;
    canWrite: boolean;
}

/** The Employee's Note of a house: text (works offline) plus images and files (need signal). */
const EmployeeNoteThread = ({ job, clientName, label, myEmail, canWrite }: Props) => {
    const { pendingNotes } = useOutbox();
    const { draftFiles, uploadProgress, isUploading, addImages, addFiles, removeDraftFile, sendNote } = useNoteComposer({
        propertyId: job.id,
        clientName,
        address: job.address,
        label,
    });

    const draftItems: AttachmentListItem[] = draftFiles.map((file) => ({
        key: file.pickId,
        name: file.name,
        type: file.mimeType,
        size: file.size,
        uri: file.localUri,
        isPending: true,
        onRemove: isUploading ? undefined : () => removeDraftFile(file.pickId),
    }));

    return (
        <NoteThread
            title={t.employeeNote}
            field="employeeNote"
            legacyText={job.employeeNote || ''}
            history={job.notesHistory || []}
            pending={pendingNotes(job.id)}
            myEmail={myEmail}
            canWrite={canWrite}
            onSend={sendNote}
            composerAttachments={{ items: draftItems, uploadProgress, onAddImages: addImages, onAddFiles: addFiles }}
        />
    );
};

export default EmployeeNoteThread;
