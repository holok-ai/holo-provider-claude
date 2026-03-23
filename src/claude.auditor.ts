import {injectable} from 'tsyringe';
import {BaseAuditor, extractPromptByRole} from "@holokai/holo-sdk/provider";
import {extractTextContent, extractTopLevelPrompt, pickDefined} from "@holokai/holo-sdk";
import type {ProviderDoneEvent, ProviderEvent} from "@holokai/holo-types/provider";
import type {HoloWorkerRequest, WorkerResponseEnvelope} from "@holokai/holo-types/worker";
import type {ProviderEnvelope, ProviderResponseMetrics} from "@holokai/holo-types/entities";
import {FinishReason, ProviderResponseStatus} from "@holokai/holo-types/entities";
import type {HoloFinishReason, HoloUsage} from "@holokai/holo-types/holo";
import {MessageCreateParamsBase} from "@anthropic-ai/sdk/resources/messages";
import {Message, MessageStreamParams, MessageTokensCount} from "@anthropic-ai/sdk/resources/messages/messages";
import {BetaMessageStreamParams} from "@anthropic-ai/sdk/resources/beta/messages/messages";
import {ClaudeProtocols} from "./plugin";

@injectable()
export class ClaudeAuditor extends BaseAuditor {
    readonly provider = 'claude';

    protected async extractRequestOptions(workerRequest: HoloWorkerRequest): Promise<Record<string, any>> {
        const payload = workerRequest.payload as MessageStreamParams | BetaMessageStreamParams;

        const {
            max_tokens,
            metadata,
            stop_sequences,
            stream,
            temperature,
            top_k,
            top_p,
        } = payload;

        return {
            ...pickDefined({
                max_tokens,
                stop_sequences,
                stream,
                temperature,
                top_k,
                top_p,
            }),
            ...(metadata ?? {}),
        };
    }

    override mapFinishReason(nativeResponse: any, _protocolName?: string): HoloFinishReason {
        if (!nativeResponse) return 'stop';
        const stopReason = nativeResponse.stop_reason;
        switch (stopReason) {
            case 'end_turn':
            case 'stop_sequence':
                return 'stop';
            case 'tool_use':
                return 'tool_calls';
            case 'max_tokens':
                return 'length';
            default:
                return 'stop';
        }
    }

    override mapUsage(nativeResponse: any, protocolName?: string): HoloUsage {
        if (!nativeResponse) return {};
        if (protocolName === ClaudeProtocols.COUNT_TOKENS) {
            return pickDefined({ input_tokens: nativeResponse.input_tokens });
        }
        const usage = nativeResponse.usage;
        if (!usage) return {};
        return pickDefined({
            input_tokens: usage.input_tokens,
            output_tokens: usage.output_tokens,
            total_tokens: usage.input_tokens + usage.output_tokens,
        });
    }

    protected async mapProviderResponseMetrics(providerEvent: ProviderDoneEvent, protocolName: string) {
        if (protocolName === ClaudeProtocols.COUNT_TOKENS) {
            return pickDefined({
                input_tokens: (providerEvent.message as MessageTokensCount).input_tokens,
            }) as Partial<ProviderResponseMetrics>;
        }
        const message = providerEvent.message as Message;
        const usage = message.usage;
        return pickDefined({
            input_tokens: usage.input_tokens,
            output_tokens: usage.output_tokens,
            total_tokens: usage.input_tokens + usage.output_tokens,
            usage_raw: usage
        }) as Partial<ProviderResponseMetrics>;
    }

    protected async mapResponseStatus(providerEvent: ProviderEvent, envelope: WorkerResponseEnvelope): Promise<ProviderResponseStatus> {
        if (providerEvent.type === 'done') {
            const stop_reason = providerEvent.message?.stop_reason;
            if (stop_reason === 'max_tokens') return ProviderResponseStatus.PARTIAL;
        }
        return super.mapResponseStatus(providerEvent, envelope);
    }

    protected async extractFinishReason(providerEvent: ProviderEvent, _envelope: WorkerResponseEnvelope): Promise<FinishReason | undefined> {
        if (providerEvent.type === 'error') return FinishReason.ERROR;
        if (providerEvent.type !== 'done') return undefined;
        return this.mapFinishReason(providerEvent.message) as FinishReason;
    }

    protected async createProviderEnvelope(
        workerRequest: HoloWorkerRequest
    ): Promise<ProviderEnvelope> {
        const payload = workerRequest.payload as MessageCreateParamsBase;

        const last_user_prompt = extractPromptByRole(
            payload.messages,
            "user",
            "last",
            (msg) => extractTextContent(msg.content),
        );
        const system_prompt = workerRequest.systemPrompt?.system_prompt ?? extractTopLevelPrompt(payload.system);

        return pickDefined({
            last_user_prompt,
            access_model: payload.model,
            system_prompt,
        }) as ProviderEnvelope;
    }
}
