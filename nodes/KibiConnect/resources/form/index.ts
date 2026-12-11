import type { INodeProperties } from 'n8n-workflow';

import { BINARY_REQUEST, downloadBinary } from '../../shared/binary';
import { returnAll, unwrapData } from '../../shared/descriptions';
import { DATE_TIME_HINT } from '../../shared/fields';

const R = 'form';
const show = { resource: [R] };

export const formDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show },
		options: [
			{
				name: 'Download Answer File',
				value: 'downloadAnswerFile',
				action: 'Download a file of a form answer',
				description:
					'A file, photo or signature from the files of an answer, as binary data in the field data',
				routing: {
					request: {
						method: 'GET',
						url: '=/forms/{{$parameter.formId}}/answers/{{$parameter.answerId}}/files/{{$parameter.fileId}}',
						...BINARY_REQUEST,
					},
					output: { postReceive: [downloadBinary] },
				},
			},
			{
				name: 'Get',
				value: 'get',
				action: 'Get a form',
				description:
					'Read a form with its questions. The key of each field is the key of its value in an answer.',
				routing: {
					request: { method: 'GET', url: '=/forms/{{$parameter.formId}}' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Get Answer',
				value: 'getAnswer',
				action: 'Get a form answer',
				description: 'Read one answer',
				routing: {
					request: {
						method: 'GET',
						url: '=/forms/{{$parameter.formId}}/answers/{{$parameter.answerId}}',
					},
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Get Answers',
				value: 'getAnswers',
				action: 'Get the answers of a form',
				description:
					'Newest first: every answer for a data admin of the form, only their own for anybody else',
				routing: {
					request: { method: 'GET', url: '=/forms/{{$parameter.formId}}/answers' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many forms',
				description: 'The forms whose answers the token owner reads',
				routing: {
					request: { method: 'GET', url: '/forms' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Send Answer',
				value: 'sendAnswer',
				action: 'Send an answer to a form',
				description:
					'Fill in a published form as the token owner, exactly as inside Kibi. A sent answer cannot be changed.',
				routing: {
					request: { method: 'POST', url: '=/forms/{{$parameter.formId}}/answers' },
					output: { postReceive: unwrapData },
				},
			},
		],
		default: 'getAnswers',
	},

	{
		displayName:
			'Forms need the forms:read scope; Send Answer needs forms:write. Every read of answers is written to the activity log. To react to new answers as they come in, use the Kibi Connect Trigger with the event form_answer.created.',
		name: 'scopeNotice',
		type: 'notice',
		default: '',
		displayOptions: { show: { ...show, operation: ['getAll', 'getAnswers'] } },
	},

	{
		displayName: 'Form ID',
		name: 'formId',
		type: 'string',
		required: true,
		default: '',
		description: 'The ID of the form, as Get Many returns it',
		displayOptions: {
			show: {
				...show,
				operation: ['get', 'getAnswers', 'getAnswer', 'sendAnswer', 'downloadAnswerFile'],
			},
		},
	},
	{
		displayName: 'Answer ID',
		name: 'answerId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: { show: { ...show, operation: ['getAnswer', 'downloadAnswerFile'] } },
	},
	{
		displayName: 'File ID',
		name: 'fileId',
		type: 'string',
		required: true,
		default: '',
		description: 'The ID from the files list of the answer',
		displayOptions: { show: { ...show, operation: ['downloadAnswerFile'] } },
	},
	{
		displayName: 'Values (JSON)',
		name: 'values',
		type: 'json',
		required: true,
		default: '{\n  "name": "Jane Doe",\n  "agrees": true\n}',
		description:
			'The answer, keyed by the field keys from Get: text as string, number as number, date as YYYY-MM-DD, yes/no as true/false, a choice as the option value. File, photo and signature questions cannot be answered this way.',
		displayOptions: { show: { ...show, operation: ['sendAnswer'] } },
		routing: {
			request: {
				body: { values: '={{ typeof $value === "string" ? JSON.parse($value) : $value }}' },
			},
		},
	},

	{
		displayName: 'Filters',
		name: 'answerFilters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { ...show, operation: ['getAnswers'] } },
		options: [
			{
				displayName: 'Origin',
				name: 'origin',
				type: 'options',
				default: 'public',
				options: [
					{ name: 'Internal', value: 'internal', description: 'Filled in inside Kibi' },
					{ name: 'Invited', value: 'invited', description: 'Through a personal invitation link' },
					{ name: 'Public', value: 'public', description: 'Through the public link' },
				],
				routing: { request: { qs: { origin: '={{ $value }}' } } },
			},
			{
				displayName: 'Submitted Since',
				name: 'since',
				type: 'dateTime',
				default: '',
				hint: DATE_TIME_HINT,
				routing: {
					request: { qs: { since: '={{ $value ? new Date($value).toISOString() : undefined }}' } },
				},
			},
		],
	},

	...returnAll(R, 'getAnswers'),
];
