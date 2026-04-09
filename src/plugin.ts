import {BasePlugin, normalizePricingDataset} from '@holokai/holo-sdk/plugin';
import type {IProviderPlugin, PluginContext, PluginPricingSheet, PluginSchema} from '@holokai/holo-types/plugin';
import type {PricingSheetModel} from '@holokai/holo-types/entities';
import {ProtocolCapability} from "@holokai/holo-types/entities";
import {manifest} from "./manifest.js";
import type {IProvider, IWireAdapter, ProviderCapabilities, WireAdapterParams} from "@holokai/holo-types/provider";
import {RouteDefinition, RouteHandler} from "@holokai/holo-types/routing";
import {ClaudeProvider} from "./claude.provider";
import {ClaudeWireAdapter} from "./claude.wire.adapter";
import {ClaudeTranslator} from "./claude.translator";
import {CLAUDE_PRICING_DATASET} from "./claude.pricing.js";

export const ClaudeProtocols = {
    MESSAGES: 'claude.messages',
    MODELS: 'claude.models',
    COUNT_TOKENS: 'claude.count_tokens'
} as const;

export type ClaudeProtocols = typeof ClaudeProtocols[keyof typeof ClaudeProtocols];

export class ClaudeProviderPlugin extends BasePlugin implements IProviderPlugin {
    manifest = manifest;
    translator = ClaudeTranslator.instance();
    defaultRouteHandler = RouteHandler.PASSTHROUGH;
    protocols = ClaudeProtocols;
    defaultProtocol = ClaudeProtocols.MESSAGES;

    async createProvider(id: string, name: string, config: any): Promise<IProvider> {
        return new ClaudeProvider(
            id,
            name,
            this,
            config
        );
    }

    async createWireAdapter(params: WireAdapterParams): Promise<IWireAdapter> {
        return new ClaudeWireAdapter(params.requestId, params.isStreaming);
    }

    getProtocolByCapability(capability: ProtocolCapability): string | undefined {
        const route = this.getRoutes().find(r => r.protocol.capability === capability);
        return route?.protocol.name;
    }

    getSchema(): PluginSchema {
        return {
            connection: {
                type: 'object',
                properties: {
                    apiKey: {type: 'string', title: 'API Key', format: 'password'},
                    baseUrl: {type: 'string', title: 'Base URL', format: 'uri'},
                },
                required: ['apiKey'],
                sensitive: ['apiKey'],
            },
            parameters: {
                type: 'object',
                properties: {
                    temperature: {type: 'number', title: 'Temperature', minimum: 0, maximum: 1, default: 1},
                    max_tokens: {type: 'integer', title: 'Max Tokens', minimum: 1, default: 1024},
                    top_p: {type: 'number', title: 'Top P', minimum: 0, maximum: 1},
                    top_k: {type: 'integer', title: 'Top K', minimum: 1},
                    system: {type: 'string', title: 'System Prompt'},
                },
            },
        };
    }

    getCapabilities(): ProviderCapabilities {
        return {
            streaming: true,
            tools: true,
            vision: true,
            functionCalling: true,
            maxTokens: 200000
        };
    }

    getRoutes(): RouteDefinition[] {
        return [
            {
                paths: ['/v1/models'],
                method: 'GET',
                handler: RouteHandler.MODELS,
                protocol: {
                    name: ClaudeProtocols.MODELS,
                    capability: ProtocolCapability.MODELS
                }
            },
            {
                paths: ['/v1/messages'],
                method: 'POST',
                handler: RouteHandler.REQUEST,
                protocol: {
                    name: ClaudeProtocols.MESSAGES,
                    capability: ProtocolCapability.CHAT,
                    streamEventSequence: {
                        ordered: ['message_start', 'content_block_start', 'content_block_delta', 'content_block_stop', 'message_delta', 'message_stop'],
                        repeatable: ['content_block_start', 'content_block_delta', 'content_block_stop'],
                    }
                }
            },
            {
                paths: ['/v1/messages/count_tokens'],
                method: 'POST',
                handler: RouteHandler.REQUEST,
                protocol: {
                    name: ClaudeProtocols.COUNT_TOKENS,
                    capability: ProtocolCapability.METRICS
                }
            }
        ];
    }

    getPricingSheets(): Map<string, PluginPricingSheet> {
        return normalizePricingDataset(CLAUDE_PRICING_DATASET);
    }

    getPricingModelIds() {
        return CLAUDE_PRICING_DATASET.model_ids;
    }

    getDefaultPricing(): PluginPricingSheet {
        const sheets = this.getPricingSheets();
        const sorted = Array.from(sheets.values()).sort(
            (a, b) => b.effective_from.localeCompare(a.effective_from)
        );
        return sorted[0];
    }

    protected calculateExtraCosts(tokens: Record<string, number>, pricing: PricingSheetModel) {
        const cacheReadRate = pricing.token_costs?.cache_read ?? Number(pricing.cache_read_cost ?? 0);
        const cacheWriteRate = pricing.token_costs?.cache_write ?? Number(pricing.cache_write_cost ?? 0);
        const cacheReadCost = (tokens.cache_read ?? 0) * cacheReadRate;
        const cacheWriteCost = (tokens.cache_write ?? 0) * cacheWriteRate;
        return {
            total: cacheReadCost + cacheWriteCost,
            detail: {
                cache_read: {tokens: tokens.cache_read ?? 0, cost: cacheReadCost},
                cache_write: {tokens: tokens.cache_write ?? 0, cost: cacheWriteCost},
            }
        };
    }

    protected onInitialize(_context: PluginContext): Promise<void> {
        return Promise.resolve();
    }

    protected onDestroy(): Promise<void> {
        return Promise.resolve();
    }

}
