import {
    ModuleGeneralConfiguration,
    ModuleHardwareConfiguration,
} from './module.interface';

export type McpRegistryStatus = 'active' | 'deprecated' | 'deleted';

export type McpType = 'platform-wide' | 'self-deployed';

export type McpDeploymentType = 'remote' | 'self_deployed';

export type McpCreateDeploymentType =
    'remote' | 'deployable' | 'self_deployed' | 'hybrid';

export interface McpSummary {
    id: string;
    name: string;
    title: string;
    description: string;
    version: string | null;
    litellm: {
        status: 'healthy' | 'unhealthy' | 'reachable' | 'unknown' | null;
    };
    source: {
        type: 'registry' | 'unknown';
        id: string | null;
        status: McpRegistryStatus | null;
        url: string | null;
    };
    deployment: {
        type: McpDeploymentType;
        id: string | null;
        status: string | null;
        healthy: boolean | null;
    };
    created_at: string | null;
}

export type McpDeployment = McpSummary;

export interface McpRegistryResponse {
    servers: McpSummary[];
    metadata: {
        totalCount: number;
    };
}

export interface McpRegistryPage {
    mcps: McpSummary[];
    total: number;
}

export interface McpConfiguration {
    general: ModuleGeneralConfiguration;
    hardware: ModuleHardwareConfiguration;
}

export interface McpRemoteEndpoint {
    transport: 'http';
    url: string;
}

export interface McpCreateResponse {
    name: string;
    version: string;
    deployment_type: McpCreateDeploymentType;
    endpoint: McpRemoteEndpoint | null;
    registration: Record<string, unknown> | null;
    deployment: Record<string, unknown> | null;
}
