import type {FixtureScenario} from '@holokai/holo-test';
import {ProviderResponseStatus} from '@holokai/holo-types/entities';

const textBlockStart = {
    type: 'content_block_start',
    index: 0,
    content_block: {type: 'text', text: ''},
};

const textDelta = {
    type: 'content_block_delta',
    index: 0,
    delta: {type: 'text_delta', text: 'I\'ll calculate that.'},
};

const textBlockStop = {
    type: 'content_block_stop',
    index: 0,
};

const toolBlockStart = {
    type: 'content_block_start',
    index: 1,
    content_block: {type: 'tool_use', id: 'toolu_01ABC', name: 'calculate', input: {}},
};

const toolInputDelta1 = {
    type: 'content_block_delta',
    index: 1,
    delta: {type: 'input_json_delta', partial_json: '{"express'},
};

const toolInputDelta2 = {
    type: 'content_block_delta',
    index: 1,
    delta: {type: 'input_json_delta', partial_json: 'ion": "2 + 2"}'},
};

const toolBlockStop = {
    type: 'content_block_stop',
    index: 1,
};

const doneChunk = {
    type: 'message_delta',
    delta: {stop_reason: 'tool_use', stop_sequence: null},
    usage: {output_tokens: 30},
};

const fixture: FixtureScenario = {
    name: 'claude/messages-toolcall.streaming',
    plugin: 'claude',
    protocol: 'claude.messages',
    streaming: true,

    providerChunks: [
        textBlockStart, textDelta, textBlockStop,
        toolBlockStart, toolInputDelta1, toolInputDelta2, toolBlockStop,
        doneChunk,
    ],
    expectedText: 'I\'ll calculate that.',

    expectedWire: [
        `event: content_block_start\ndata: ${JSON.stringify(textBlockStart)}\n\n`,
        `event: content_block_delta\ndata: ${JSON.stringify(textDelta)}\n\n`,
        `event: content_block_stop\ndata: ${JSON.stringify(textBlockStop)}\n\n`,
        `event: content_block_start\ndata: ${JSON.stringify(toolBlockStart)}\n\n`,
        `event: content_block_delta\ndata: ${JSON.stringify(toolInputDelta1)}\n\n`,
        `event: content_block_delta\ndata: ${JSON.stringify(toolInputDelta2)}\n\n`,
        `event: content_block_stop\ndata: ${JSON.stringify(toolBlockStop)}\n\n`,
        `event: message_delta\ndata: ${JSON.stringify(doneChunk)}\n\n`,
    ],
    expectedStatus: 200,
    expectedHeaders: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
    },

    expectedAudit: {
        access_model: 'claude-sonnet-4-20250514',
        status: ProviderResponseStatus.SUCCESS,
    },

    tags: ['messages', 'streaming', 'tool_call'],
};

export default fixture;
