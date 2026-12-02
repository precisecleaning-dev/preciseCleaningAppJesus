// Todo
export interface Permission {
    module: string;
    canView: boolean;
    canAdd: boolean;
    canEdit: boolean;
    canDelete: boolean;
    scope: 'All' | 'Own';

    allowedStatusIds?: string[];

    readOnlyFields?: string[];
}

export interface Role {
    id: string;
    name: string;
    description: string;
    permissions: Permission[];
}

export interface SystemUser {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    altPhone: string;
    altEmail?: string;
    roleId: string;
    status: 'Active' | 'Pending Invite' | 'Inactive';
    teamId?: string;
}

/** A file stored in Firebase Storage and linked from a document (house notes and tasks). Same object as the web. */
export interface FileAttachment {
    name: string;
    url: string;
    /** Storage path, used to delete the file. */
    path: string;
    /** MIME type. */
    type: string;
    /** Bytes (after compression for images). */
    size: number;
}

export interface NoteHistoryEntry {
    field: 'note' | 'officeNote' | 'employeeNote';
    /** Empty when the message only carries files. */
    text: string;
    user: string;
    at: string;
    action: 'created' | 'edited';
    attachments?: FileAttachment[];
    /** Written by the web when someone corrects a note. */
    editedAt?: string;
    editedBy?: string;
}

export interface Property {
    id: string;
    statusId: string;
    invoiceStatus: string;
    receiveDate: string;
    scheduleDate: string;
    client: string;
    note: string;
    notesHistory?: NoteHistoryEntry[];
    address: string;
    employeeNote: string;
    officeNote?: string;
    serviceId: string;
    rooms: string;
    bathrooms: string;
    priorityId: string;
    teamId: string;
    timeIn: string;
    timeOut: string;
    assignedWorkers?: string[];
    beforePhotos?: string[];
    afterPhotos?: string[];
    city?: string;
    employeeStartedBy?: string | null;
    employeeStartedAt?: string | null;
    employeeStartedById?: string | null;
    employeeFinishedBy?: string | null;
    employeeFinishedAt?: string | null;
    employeeFinishedById?: string | null;
}

export interface CatalogItem {
    id: string;
    name: string;
    color?: string;
}

export interface Status extends CatalogItem {
    order?: number | string;
}

export interface Customer {
    id: string;
    legacyId?: string;
    name: string;
}

export interface PayrollRecord {
    id: string;
    propertyId: string;
    date: string;
    employeeId: string;
    baseAmount: number;
    extraAmount: number;
    extraNote: string;
    discountAmount: number;
    discountNote: string;
    totalAmount: number;
    status?: 'Pending' | 'Paid';
    paidAt?: string | null;
    paidBy?: string | null;
    batchId?: string | null;
    paymentDate?: string | null;
}

export interface PhotoConfig {
    allowTakePhoto: boolean;
    allowUploadFromDevice: boolean;
    compressionQuality: number;
    maxImageWidth: number;
    maxSizeMB: number;
}

export interface FormVisibilityConfig {
    visibility?: Record<string, string[]>;
    readOnly?: Record<string, string[]>;
}

export type PhotoKind = 'before' | 'after';

export type LoadStatus = 'loading' | 'ready' | 'offline' | 'error';
