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
