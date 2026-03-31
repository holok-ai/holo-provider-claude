import type {FixtureScenario} from '@holokai/holo-test';
import {ProviderResponseStatus} from '@holokai/holo-types/entities';

const messageResponse = {
    id: 'msg-tool-123',
    type: 'message',
    role: 'assistant',
    content: [
        {
            type: 'text',
            text: 'I\'ll calculate that for you.',
        },
        {
            type: 'tool_use',
            id: 'toolu_01ABC',
            name: 'calculate',
            input: {expression: '2 + 2'},
        }
    ],
    model: 'claude-sonnet-4-20250514',
    stop_reason: 'tool_use',
    stop_sequence: null,
    usage: {
        input_tokens: 50,
        output_tokens: 25,
    },
};

const fixture: FixtureScenario = {
    name: 'claude/messages-toolcall.nonstreaming',
    plugin: 'claude',
    protocol: 'claude.messages',
    streaming: false,

    providerChunks: [messageResponse],
    expectedText: '',

    expectedWire: [
        JSON.stringify(messageResponse),
    ],
    expectedStatus: 200,
    expectedHeaders: {'Content-Type': 'application/json'},

    expectedAudit: {
        access_model: 'claude-sonnet-4-20250514',
        input_tokens: 50,
        output_tokens: 25,
        status: ProviderResponseStatus.SUCCESS,
    },

    tags: ['messages', 'nonstreaming', 'tool_call'],
};

export default fixture;
