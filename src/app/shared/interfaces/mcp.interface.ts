import { ModuleHardwareConfiguration } from './module.interface';

export type McpRegistryStatus = 'active' | 'deprecated' | 'deleted';

export type McpType = 'platform-wide' | 'self-deployed';

export type McpDeploymentType =
    'remote' | 'deployable' | 'self_deployed' | 'hybrid';

export interface McpSummary {
    id: string;
    title: string;
    description: string;
    status?: string; // platform
    link?: string; // self-deployed
    deployment_type: McpDeploymentType;
}

export interface McpDeployment {
    id: string;
    title: string;
    description: string;
    status: string;
    mcp_name: string;
    submit_time: string;
}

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
    hardware: ModuleHardwareConfiguration;
}
