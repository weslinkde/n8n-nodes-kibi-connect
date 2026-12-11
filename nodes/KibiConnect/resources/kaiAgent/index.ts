import type { INodeProperties } from 'n8n-workflow';

import { unwrapData } from '../../shared/descriptions';

import { ulidField } from '../../shared/fields';

const R = 'kaiAgent';
const show = { resource: [R] };

/**
 * The custom Kai agents a tenant set up under "KI & Workflows › Agenten".
 * Running one starts it with its own start prompt, as the token owner and
 * with their rights — a scheduled workflow can so kick off a daily briefing
 * or a check without anybody opening Kibi.
 */
export const kaiAgentDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show },
		options: [
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many kai agents',
				description: 'Every custom agent that is switched on and available to the token owner',
				routing: {
					request: { method: 'GET', url: '/kai/agents' },
					output: { postReceive: unwrapData },
				},
			},
			{
				name: 'Run',
				value: 'run',
				action: 'Run a kai agent',
				description: "Start the agent with its own start prompt and return Kai's answer as text",
				routing: {
					request: { method: 'POST', url: '=/kai/agents/{{$parameter.agentId}}/run' },
					output: { postReceive: unwrapData },
				},
			},
		],
		default: 'run',
	},

	{
		displayName:
			"Needs the kai:use scope. Every run is booked to the token owner's Kai budget; when it is used up, Kibi answers 429.",
		name: 'scopeNotice',
		type: 'notice',
		default: '',
		displayOptions: { show },
	},

	ulidField('Agent ID', 'agentId', R, ['run'], 'The agent to run, as Get Many returns it.'),

	{
		displayName: 'Session ID',
		name: 'sessionId',
		type: 'string',
		default: '',
		description: 'The session of a previous answer, to continue it. Empty starts a new session.',
		displayOptions: { show: { ...show, operation: ['run'] } },
		routing: { request: { body: { session_id: '={{ $value || undefined }}' } } },
	},
];
