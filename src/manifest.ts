import {PluginManifest, PluginType} from "@holokai/holo-types/plugin";
import {VERSION} from './version';

export const manifest: PluginManifest = {
    name: '@holokai/provider-claude',
    version: VERSION,
    pluginType: PluginType.PROVIDER,
    family: 'claude',
    displayName: 'Claude Provider',
    description: 'Anthropic Claude provider plugin for Holo.',
};
