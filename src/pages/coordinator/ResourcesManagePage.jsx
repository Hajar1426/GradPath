import { useState } from 'react';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import SearchBar from '../../components/common/SearchBar';
import Select from '../../components/common/Select';
import Input from '../../components/common/Input';
import Textarea from '../../components/common/Textarea';
import Modal from '../../components/common/Modal';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import ConfirmationDialog from '../../components/common/ConfirmationDialog';
import EditOnly from '../../components/common/EditOnly';
import ResourceActions from '../../components/coordinator/ResourceActions';
import { useAuth } from '../../hooks/useAuth';
import { useData } from '../../hooks/useData';
import { useToast } from '../../hooks/useToast';
import { useReadOnly } from '../../hooks/useReadOnly';
import { PUBLISH_STATUS } from '../../data/statusValues';
import { RESOURCE_TYPES } from '../../data/resources';
import { matchesSearch } from '../../utils/matchesSearch';
import { nameOfUser } from '../../utils/coordinatorHelpers';
import { MAX_UPLOAD_BYTES, SORT_OPTIONS, UPLOAD_ACCEPT, fileTypeOf, sortResources } from '../../utils/resourceFiles';
import { deleteResource, saveResource, setResourceStatus, uploadResourceFile } from '../../api/resources';

const TYPE_LABEL = Object.fromEntries(RESOURCE_TYPES.map((t) => [t.value, t.label]));
const EMPTY = { title: '', type: 'guide', course: 'Common', source: 'file', url: '', fileName: '', file: null, description: '' };
const STATUS_OPTIONS = [
    { value: 'all', label: 'All statuses' },
    { value: PUBLISH_STATUS.PUBLISHED, label: 'Published' },
    { value: PUBLISH_STATUS.DRAFT, label: 'Draft' },
    { value: PUBLISH_STATUS.ARCHIVED, label: 'Archived' },
];
export default function ResourcesManagePage() {
    const { currentUser } = useAuth();
    const { data, updateCollection, addAuditEvent } = useData();
    const { showToast } = useToast();
    const readOnly = useReadOnly();
    const [query, setQuery] = useState('');
    const [type, setType] = useState('all');
    const [status, setStatus] = useState('all');
    const [sort, setSort] = useState('newest');
    const [editing, setEditing] = useState(null); // resource or 'new'
    const [form, setForm] = useState(EMPTY);
    const [errors, setErrors] = useState({});
    const [pending, setPending] = useState(null); // { item, status }
    const [toDelete, setToDelete] = useState(null); // resource waiting for delete confirmation
    const all = data.resources ?? [];
    const rows = sortResources(
        all
            .filter((r) => type === 'all' || r.type === type)
            .filter((r) => status === 'all' || r.status === status)
            .filter((r) => matchesSearch(query, r.title, r.fileName ?? '', r.course, r.description ?? '')),
        sort,
    );

    function openEditor(item) {
        setEditing(item ?? 'new');
        setForm(
            item
                ? { ...EMPTY, ...item, source: item.url.startsWith('http') ? 'link' : 'file', file: null, url: item.url.startsWith('http') ? item.url : '' }
                : EMPTY,
        );
        setErrors({});
    }

    // Keeps the chosen file in the form. It is uploaded to the server when the coordinator saves.
    function chooseFile(file) {
        if (!file) return;
        if (file.size > MAX_UPLOAD_BYTES) {
            setErrors((e) => ({ ...e, file: 'The file is larger than 5 MB.' }));
            return;
        }
        setForm((f) => ({ ...f, file, fileName: file.name, title: f.title || file.name.replace(/\.[^.]+$/, '') }));
        setErrors((e) => ({ ...e, file: undefined }));
    }

    function validate() {
        const found = {};
        if (!form.title.trim()) found.title = 'Enter a document name.';
        if (!form.course.trim()) found.course = 'Enter a course code or "Common".';
        if (form.source === 'link' && !/^https?:\/\/\S+\.\S+/.test(form.url.trim())) found.url = 'Enter a full link starting with https://';
        const hasExistingFile = editing !== 'new' && editing && !editing.url.startsWith('http');
        if (form.source === 'file' && !form.file && !hasExistingFile) found.file = 'Choose a file to upload.';
        return found;
    }

    async function save(publish) {
        const found = validate();
        setErrors(found);
        if (Object.keys(found).length) return;
        const isNew = editing === 'new';
        try {
            // 1. A new file goes to the server first; the server answers with its url.
            let url = form.source === 'link' ? form.url.trim() : editing?.url;
            let fileName = form.source === 'link' ? '' : editing?.fileName;
            if (form.source === 'file' && form.file) {
                ({ url, fileName } = await uploadResourceFile(form.file));
            }
            // 2. Then the resource itself is saved with that url.
            const saved = await saveResource(
                {
                    id: isNew ? undefined : editing.id,
                    title: form.title.trim(),
                    type: form.type,
                    course: form.course.trim(),
                    description: form.description.trim(),
                    url,
                    fileName,
                    status: publish ? PUBLISH_STATUS.PUBLISHED : isNew ? PUBLISH_STATUS.DRAFT : editing.status,
                },
                isNew,
            );
            storeResource(saved);
            addAuditEvent({ userId: null, actorId: currentUser.id, action: isNew ? 'resource_uploaded' : 'resource_updated', detail: saved.title });
            showToast(publish ? `"${saved.title}" published. Students can see it.` : `"${saved.title}" saved.`);
            setEditing(null);
        } catch (error) {
            showToast(`Could not save: ${error.message}`, 'error');
        }
    }

    // Puts the server's copy into the store (replaces it, or adds it at the top).
    function storeResource(saved) {
        updateCollection('resources', (list) =>
            list.some((r) => r.id === saved.id) ? list.map((r) => (r.id === saved.id ? saved : r)) : [saved, ...list],
        );
    }

    async function changeStatus() {
        const { item, status: next } = pending;
        setPending(null);
        try {
            storeResource(await setResourceStatus(item.id, next));
            addAuditEvent({ userId: null, actorId: currentUser.id, action: `resource_${next}`, detail: item.title });
            showToast(next === PUBLISH_STATUS.PUBLISHED ? `"${item.title}" published.` : `"${item.title}" archived.`);
        } catch (error) {
            showToast(`Could not change the status: ${error.message}`, 'error');
        }
    }

    async function confirmDelete() {
        const item = toDelete;
        setToDelete(null);
        try {
            await deleteResource(item.id);
            updateCollection('resources', (list) => list.filter((r) => r.id !== item.id));
            addAuditEvent({ userId: null, actorId: currentUser.id, action: 'resource_deleted', detail: item.title });
            showToast(`"${item.title}" deleted.`);
        } catch (error) {
            showToast(`Could not delete: ${error.message}`, 'error');
        }
    }

        // Runs the action chosen in a row's Actions list.
    function runAction(resource, action) {
        if (action === 'edit') openEditor(resource);
        if (action === 'publish') setPending({ item: resource, status: PUBLISH_STATUS.PUBLISHED });
        if (action === 'archive') setPending({ item: resource, status: PUBLISH_STATUS.ARCHIVED });
        if (action === 'delete') setToDelete(resource);
    }

    const columns = [
        {
            key: 'title',
            header: 'Document Name',
            sortable: true,
            render: (r) => (
                <>
                    <span className="cell__strong">{r.title}</span>
                    {r.fileName && <span className="cell__sub">{r.fileName}</span>}
                    {r.status !== PUBLISH_STATUS.PUBLISHED && <StatusBadge status={r.status} />}
                </>
            ),
        },
        { key: 'type', header: 'Category', sortable: true, render: (r) => TYPE_LABEL[r.type] ?? r.type },
        { key: 'course', header: 'Related Course', sortable: true },
        { key: 'fileType', header: 'File Type', sortable: true, sortValue: fileTypeOf, render: fileTypeOf },
        { key: 'uploadedBy', header: 'Uploaded by', sortable: true, sortValue: (r) => nameOfUser(data, r.uploadedBy), render: (r) => nameOfUser(data, r.uploadedBy) },
               {
            key: 'actions',
            header: <span className="sr-only">Actions</span>,
            render: (r) => (
                <div className="table__actions table__actions--nowrap">
                    <ResourceActions resource={r} />
                    {!readOnly && (
                        <select
                            className="row-actions"
                            value=""
                            aria-label={`Actions for ${r.title}`}
                            onChange={(e) => runAction(r, e.target.value)}
                        >
                            <option value="" disabled>Actions</option>
                            <option value="edit">Edit</option>
                            {r.status !== PUBLISH_STATUS.PUBLISHED && <option value="publish">Publish</option>}
                            {r.status === PUBLISH_STATUS.PUBLISHED && <option value="archive">Archive</option>}
                            {r.status === PUBLISH_STATUS.ARCHIVED && <option value="delete">Delete</option>}
                        </select>
                    )}
                </div>
            ),
        },
    ];

    const isNew = editing === 'new';

    return (
        <main className="page">
            <div className="page__toolbar">
                <PageHeader title="Course Resources" subtitle="A library of forms, templates and guides for graduate students and advisors. Students only see published resources." />
            </div>
            <div className="filters">
                <SearchBar value={query} onChange={setQuery} placeholder="Search" label="Search resources" />
                <Select label="Sort by" options={SORT_OPTIONS} value={sort} onChange={(e) => setSort(e.target.value)} />
                <Select label="Category" options={[{ value: 'all', label: 'All categories' }, ...RESOURCE_TYPES]} value={type} onChange={(e) => setType(e.target.value)} />
                <Select label="Status" options={STATUS_OPTIONS} value={status} onChange={(e) => setStatus(e.target.value)} />
            </div>
            <DataTable
                key={sort}
                caption="Course resources"
                columns={columns}
                rows={rows}
                pageSize={6}
                emptyTitle={all.length ? 'No resources match' : 'No resources yet'}
                emptyMessage={all.length ? 'Try a different search or filter.' : 'Upload a guide, template or form for students.'}
            />
            <EditOnly>
                <div className="list-actions">
                    <Button onClick={() => openEditor(null)}>+ Upload</Button>
                </div>
            </EditOnly>

            {!readOnly && (
                <>
                    <Modal
                        open={Boolean(editing)}
                        title={isNew ? 'Upload resource' : 'Edit resource'}
                        onClose={() => setEditing(null)}
                        footer={
                            <>
                                <Button variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
                                <Button variant="ghost" onClick={() => save(false)}>{isNew ? 'Save as draft' : 'Save'}</Button>
                                {(isNew || editing?.status !== PUBLISH_STATUS.PUBLISHED) && <Button onClick={() => save(true)}>Save and publish</Button>}
                            </>
                        }
                    >
                        <fieldset className="checkbox-group">
                            <legend>Source</legend>
                            <label className="checkbox">
                                <input type="radio" name="res-source" checked={form.source === 'file'} onChange={() => setForm({ ...form, source: 'file' })} data-autofocus />
                                Upload a file
                            </label>
                            <label className="checkbox">
                                <input type="radio" name="res-source" checked={form.source === 'link'} onChange={() => setForm({ ...form, source: 'link' })} />
                                Link to a website
                            </label>
                        </fieldset>
                        {form.source === 'file' ? (
                            <Input
                                label="File"
                                type="file"
                                accept={UPLOAD_ACCEPT}
                                onChange={(e) => chooseFile(e.target.files?.[0])}
                                error={errors.file}
                                hint={form.fileName ? `Selected: ${form.fileName}` : 'PDF, Word, Excel, PowerPoint or text. Up to 5 MB.'}
                            />
                        ) : (
                            <Input label="Link" required value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} error={errors.url} placeholder="https://" />
                        )}
                        <Input label="Document name" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} error={errors.title} />
                        <Select label="Category" options={RESOURCE_TYPES} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} />
                        <Input label="Related course" required value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })} error={errors.course} hint='A course code like ICS 553, or "Common"' />
                        <Textarea label="Description" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                    </Modal>
           
                           <ConfirmationDialog
                        open={Boolean(pending)}
                        title={pending?.status === PUBLISH_STATUS.PUBLISHED ? 'Publish resource?' : 'Archive resource?'}
                        message={pending?.status === PUBLISH_STATUS.PUBLISHED ? `Students will see "${pending.item.title}".` : `Students will no longer see "${pending?.item.title ?? ''}".`}
                        confirmLabel={pending?.status === PUBLISH_STATUS.PUBLISHED ? 'Publish' : 'Archive'}
                        variant={pending?.status === PUBLISH_STATUS.ARCHIVED ? 'danger' : 'primary'}
                        onConfirm={changeStatus}
                        onCancel={() => setPending(null)}
                    />
                    <ConfirmationDialog
                        open={Boolean(toDelete)}
                        title="Delete resource?"
                        message={`"${toDelete?.title ?? ''}" will be removed for good. This cannot be undone.`}
                        confirmLabel="Delete"
                        variant="danger"
                        onConfirm={confirmDelete}
                        onCancel={() => setToDelete(null)}
                    />
                </>
            )}
        </main>
    );
}

