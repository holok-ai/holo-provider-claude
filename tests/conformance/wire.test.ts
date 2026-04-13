import {describe, it} from 'vitest';
import {runWireContract} from '@holokai/holo-test';
import messagesStreaming from '../fixtures/messages-simple.streaming.fixture';
import messagesNonStreaming from '../fixtures/messages-simple.nonstreaming.fixture';
import toolcallNonStreaming from '../fixtures/messages-toolcall.nonstreaming.fixture';
import toolcallStreaming from '../fixtures/messages-toolcall.streaming.fixture';

const fixtures = [messagesStreaming, messagesNonStreaming, toolcallNonStreaming, toolcallStreaming];

describe('claude wire conformance', () => {
    for (const fixture of fixtures) {
        it(fixture.name, () => runWireContract('claude', fixture));
    }
});
