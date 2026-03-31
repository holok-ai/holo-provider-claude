import {describe, it} from 'vitest';
import {runPipelineContract} from '@holokai/holo-test';
import messagesStreaming from '../fixtures/messages-simple.streaming.fixture.js';
import messagesNonStreaming from '../fixtures/messages-simple.nonstreaming.fixture.js';
import toolcallNonStreaming from '../fixtures/messages-toolcall.nonstreaming.fixture.js';
import toolcallStreaming from '../fixtures/messages-toolcall.streaming.fixture.js';

const fixtures = [messagesStreaming, messagesNonStreaming, toolcallNonStreaming, toolcallStreaming];

describe('claude pipeline conformance', () => {
    for (const fixture of fixtures) {
        it(fixture.name, () => runPipelineContract('claude', fixture));
    }
});
