import type { INodeProperties } from 'n8n-workflow';

import { uploadBinaryAsFiles } from '../../shared/binary';
import { CSV_TO_LIST } from '../../shared/crm';
import { emptySuccess, returnAll, unwrapData } from '../../shared/descriptions';
import { conditionalWriteField, ulidField } from '../../shared/fields';

const R = 'note';
const show = { resource: [R] };

const noteIdOps = [
	'get',
	'update',
	'delete',
	'restore',
	'purge',
	'pin',
	'unpin',
	'moveToGroup',
	'getShares',
	'setShares',
	'leaveShare',
	'getFiles',
	'uploadFile',
	'attachFiles',
	'detachFile',
];

export const noteDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show },
		options: [
			{
				name: 'Attach Files',
				value: 'attachFiles',
				action: 'Attach existing files to a note',
				description:
					'Attach files from the file manager the token owner can open. Needs files:read on top of notes:write.',
				routing: {
					request: { method: 'POST', url: '=/notes/{{$parameter.noteId}}/files/attach' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Create',
				value: 'create',
				action: 'Create a note',
				description: 'A personal note of the token owner, or a group note when a group is given',
				routing: {
					request: { method: 'POST', url: '/notes' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Delete',
				value: 'delete',
				action: 'Move a note to the trash',
				description: 'The note stays restorable until it is purged',
				routing: {
					request: { method: 'DELETE', url: '=/notes/{{$parameter.noteId}}' },
					output: { postReceive: emptySuccess },
				},
			},
			{
				name: 'Delete Permanently',
				value: 'purge',
				action: 'Delete a note permanently',
				description:
					'Only a note in the trash; its own attachments go with it. Nothing can be restored afterwards.',
				routing: {
					request: { method: 'DELETE', url: '=/notes/{{$parameter.noteId}}/purge' },
					output: { postReceive: emptySuccess },
				},
			},
			{
				name: 'Detach File',
				value: 'detachFile',
				action: 'Detach a file from a note',
				description:
					"A file from the note's own folder is deleted with it, a file picked from elsewhere only detached",
				routing: {
					request: {
						method: 'DELETE',
						url: '=/notes/{{$parameter.noteId}}/files/{{$parameter.fileItemId}}',
					},
					output: { postReceive: emptySuccess },
				},
			},
			{
				name: 'Get',
				value: 'get',
				action: 'Get a note',
				description: 'Read one note',
				routing: {
					request: { method: 'GET', url: '=/notes/{{$parameter.noteId}}' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Get Files',
				value: 'getFiles',
				action: 'Get the attachments of a note',
				description: 'List the files attached to a note',
				routing: {
					request: { method: 'GET', url: '=/notes/{{$parameter.noteId}}/files' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many notes',
				description: 'One of the lists of the notes area: own, pinned, shared, groups or trash',
				routing: {
					request: { method: 'GET', url: '/notes' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Get Shares',
				value: 'getShares',
				action: 'Get who a note is shared with',
				description: 'Managers of the note only',
				routing: {
					request: { method: 'GET', url: '=/notes/{{$parameter.noteId}}/shares' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Get Tags',
				value: 'getTags',
				action: 'Get the note tags',
				description: 'Every tag on a note the token owner can see, with its count',
				routing: {
					request: { method: 'GET', url: '/notes/tags' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Leave Share',
				value: 'leaveShare',
				action: 'Leave a shared note',
				description: 'End a share for the token owner (recipients only)',
				routing: {
					request: { method: 'DELETE', url: '=/notes/{{$parameter.noteId}}/shares/me' },
					output: { postReceive: emptySuccess },
				},
			},
			{
				name: 'Move to Group',
				value: 'moveToGroup',
				action: 'Move a note into a group',
				description: 'Put a note into a group, move it to another, or make it personal again',
				routing: {
					request: { method: 'PUT', url: '=/notes/{{$parameter.noteId}}/group' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Pin',
				value: 'pin',
				action: 'Pin a note',
				description: 'Owner of a personal note, admins of a group note',
				routing: {
					request: { method: 'PUT', url: '=/notes/{{$parameter.noteId}}/pin' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Restore',
				value: 'restore',
				action: 'Restore a note from the trash',
				description: 'Bring a trashed note back',
				routing: {
					request: { method: 'POST', url: '=/notes/{{$parameter.noteId}}/restore' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Set Shares',
				value: 'setShares',
				action: 'Replace who a note is shared with',
				description:
					'The complete list of people and their level; people missing from it lose their share',
				routing: {
					request: { method: 'PUT', url: '=/notes/{{$parameter.noteId}}/shares' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Unpin',
				value: 'unpin',
				action: 'Unpin a note',
				description: 'Remove the pin',
				routing: {
					request: { method: 'DELETE', url: '=/notes/{{$parameter.noteId}}/pin' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Update',
				value: 'update',
				action: 'Update a note',
				description: 'Title, tags and content; only the fields sent change',
				routing: {
					request: { method: 'PUT', url: '=/notes/{{$parameter.noteId}}' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Upload File',
				value: 'uploadFile',
				action: 'Upload a file to a note',
				description:
					'Attach binary data from the input item. Audio is transcribed into the note in the background when Kai with speech input is available.',
				routing: {
					request: { method: 'POST', url: '=/notes/{{$parameter.noteId}}/files' },
					send: { preSend: [uploadBinaryAsFiles] },
					output: { postReceive: unwrapData },
				},
			},
		],
		default: 'create',
	},

	{
		displayName:
			"Notes need the notes:read / notes:write scopes. A shared or group note is edited live in the browser: an update that races a colleague's edit is refused with 409 and nothing is written — read the note again and retry.",
		name: 'scopeNotice',
		type: 'notice',
		default: '',
		displayOptions: { show: { ...show, operation: ['create', 'update'] } },
	},

	ulidField('Note ID', 'noteId', R, noteIdOps, 'The note to act on.'),

	{
		displayName: 'Title',
		name: 'title',
		type: 'string',
		default: '',
		placeholder: 'Meeting with the works council',
		displayOptions: { show: { ...show, operation: ['create', 'update'] } },
		routing: { request: { body: { title: '={{ $value || undefined }}' } } },
	},
	{
		displayName: 'Content',
		name: 'content',
		type: 'string',
		typeOptions: { rows: 6 },
		default: '',
		description: 'The note text. Left empty on Update, the content stays as it is.',
		displayOptions: { show: { ...show, operation: ['create', 'update'] } },
		routing: { request: { body: { content: '={{ $value || undefined }}' } } },
	},
	{
		displayName: 'Content Format',
		name: 'contentFormat',
		type: 'options',
		default: 'markdown',
		options: [
			{ name: 'HTML', value: 'html' },
			{ name: 'JSON (Document Tree)', value: 'json' },
			{ name: 'Markdown', value: 'markdown' },
		],
		displayOptions: { show: { ...show, operation: ['create', 'update'] } },
		routing: { request: { body: { content_format: '={{ $value }}' } } },
	},
	{
		displayName: 'Tags',
		name: 'tags',
		type: 'string',
		default: '',
		placeholder: 'meeting,follow-up',
		description:
			'Comma-separated tags. On Update they replace the tags of the note; left empty, the tags stay.',
		displayOptions: { show: { ...show, operation: ['create', 'update'] } },
		routing: { request: { body: { tags: CSV_TO_LIST } } },
	},
	{
		displayName: 'Group ID',
		name: 'groupId',
		type: 'string',
		default: '',
		placeholder: '01J8ZP9K7QW3X2YB5M4N6R8TVC',
		description:
			'Create: the group the note goes into (empty: a personal note). Move to Group: the target group, empty to make the note personal again.',
		displayOptions: { show: { ...show, operation: ['create', 'moveToGroup'] } },
		routing: {
			request: {
				body: {
					group_id: '={{ $value || ($parameter.operation === "moveToGroup" ? null : undefined) }}',
				},
			},
		},
	},
	conditionalWriteField(R, ['update']),

	{
		displayName: 'Read Format',
		name: 'format',
		type: 'options',
		default: 'markdown',
		options: [
			{ name: 'HTML', value: 'html' },
			{ name: 'JSON (Document Tree)', value: 'json' },
			{ name: 'Markdown', value: 'markdown' },
		],
		displayOptions: { show: { ...show, operation: ['get'] } },
		routing: { request: { qs: { format: '={{ $value }}' } } },
	},

	{
		displayName: 'List',
		name: 'filter',
		type: 'options',
		default: 'all',
		options: [
			{
				name: 'Groups',
				value: 'groups',
				description: 'Every note of the groups the token owner belongs to',
			},
			{ name: 'Mine', value: 'all', description: 'The notes the token owner owns' },
			{ name: 'Pinned', value: 'pinned' },
			{ name: 'Shared With Me', value: 'shared' },
			{ name: 'Trash', value: 'trash' },
		],
		displayOptions: { show: { ...show, operation: ['getAll'] } },
		routing: { request: { qs: { filter: '={{ $value }}' } } },
	},
	{
		displayName: 'Filters',
		name: 'noteFilters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { ...show, operation: ['getAll'] } },
		options: [
			{
				displayName: 'Group ID',
				name: 'groupId',
				type: 'string',
				default: '',
				routing: { request: { qs: { group_id: '={{ $value || undefined }}' } } },
			},
			{
				displayName: 'Search',
				name: 'q',
				type: 'string',
				default: '',
				routing: { request: { qs: { q: '={{ $value || undefined }}' } } },
			},
			{
				displayName: 'Tag',
				name: 'tag',
				type: 'string',
				default: '',
				routing: { request: { qs: { tag: '={{ $value || undefined }}' } } },
			},
		],
	},

	{
		displayName: 'Shares (JSON)',
		name: 'shares',
		type: 'json',
		required: true,
		default: '[\n  { "user_id": "01J8ZP9K7QW3X2YB5M4N6R8TVC", "level": "view" }\n]',
		description:
			'The complete list of people the note is shared with, each with level view or edit. People missing from the list lose their share; new recipients are notified.',
		displayOptions: { show: { ...show, operation: ['setShares'] } },
		routing: {
			request: {
				body: { shares: '={{ typeof $value === "string" ? JSON.parse($value) : $value }}' },
			},
		},
	},

	{
		displayName: 'File IDs',
		name: 'fileIds',
		type: 'string',
		required: true,
		default: '',
		placeholder: '01J8ZP9K7QW3X2YB5M4N6R8TVC',
		description: 'Comma-separated IDs of files in the file manager',
		displayOptions: { show: { ...show, operation: ['attachFiles'] } },
		routing: { request: { body: { ulids: CSV_TO_LIST } } },
	},
	{
		displayName: 'File Item ID',
		name: 'fileItemId',
		type: 'string',
		required: true,
		default: '',
		description: 'The attachment to detach, as Get Files returns it',
		displayOptions: { show: { ...show, operation: ['detachFile'] } },
	},
	{
		displayName: 'Input Binary Field',
		name: 'binaryPropertyName',
		type: 'string',
		required: true,
		default: 'data',
		description: 'The binary property on the input item that holds the file. Up to 50 MB.',
		displayOptions: { show: { ...show, operation: ['uploadFile'] } },
	},

	...returnAll(R, 'getAll'),
];
