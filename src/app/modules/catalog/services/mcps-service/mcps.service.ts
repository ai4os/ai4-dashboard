import {
    HttpClient,
    HttpErrorResponse,
    HttpParams,
} from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { AppConfigService } from '@app/core/services/app-config/app-config.service';
import { StatusReturn } from '@app/shared/interfaces/deployment.interface';
import {
    McpDeployment,
    McpRegistryPage,
    McpRegistryResponse,
    McpSummary,
} from '@app/shared/interfaces/mcp.interface';
import { TrainModuleRequest } from '@app/shared/interfaces/module.interface';
import { environment } from '@environments/environment';
import { map, Observable, retry, throwError, timer } from 'rxjs';

const { base, endpoints } = environment.api;
export const MCP_REGISTRY_PAGE_SIZE = 16;
const MCP_REGISTRY_MAX_RETRIES = 3;

@Injectable({ providedIn: 'root' })
export class McpsService {
    private readonly http = inject(HttpClient);
    appConfigService = inject(AppConfigService);

    /* PLATFORM MCPS (LITELLM PUBLIC MCPS) */
    getPlatformMcpsSummary(): Observable<McpSummary[]> {
        const url = `${base}${endpoints.mcpsPlatform}`;
        return this.http.get<McpSummary[]>(url);
    }

    /* SELF DEPLOYED MCPS (OFFICIAL MCP REGISTRY) */
    getSelfDeployedMcpsPage(
        offset = 0,
        search = ''
    ): Observable<McpRegistryPage> {
        const url = `${base}${endpoints.mcpsSelf}`;
        let params = new HttpParams()
            .set('limit', MCP_REGISTRY_PAGE_SIZE)
            .set('cursor', offset);
        if (search) params = params.set('search', search);

        return this.http.get<McpRegistryResponse>(url, { params }).pipe(
            retry({
                count: MCP_REGISTRY_MAX_RETRIES,
                delay: (error: unknown, retryCount) => {
                    if (
                        !(error instanceof HttpErrorResponse) ||
                        error.status !== 503
                    ) {
                        return throwError(() => error);
                    }

                    return timer(getRetryDelayMs(error, retryCount));
                },
            }),
            map((response) => ({
                mcps: response.servers,
                total: response.metadata.totalCount,
            }))
        );
    }

    /* USER MCPS (LITELLM PRIVATE MCPS)  */
    getUserMcpsSummary(): Observable<McpDeployment[]> {
        const url = `${base}${endpoints.mcpsUser}`;
        return this.http.get<McpDeployment[]>(url);
    }

    deployUserMcp(
        type: string,
        mcpConf: TrainModuleRequest
    ): Observable<StatusReturn> {
        const url = `${base}${endpoints.mcpsUser}`;
        const params = new HttpParams()
            .set('vo', this.appConfigService.voName)
            .set('mcp_type', type);
        return this.http.post<StatusReturn>(url, mcpConf, {
            params: params,
        });
    }
}

function getRetryDelayMs(error: HttpErrorResponse, retryCount: number): number {
    const retryAfter = error.headers.get('Retry-After');
    if (retryAfter) {
        const seconds = Number(retryAfter);
        if (Number.isFinite(seconds) && seconds >= 0) {
            return seconds * 1000;
        }

        const retryAt = Date.parse(retryAfter);
        if (Number.isFinite(retryAt)) {
            return Math.max(retryAt - Date.now(), 0);
        }
    }

    return Math.min(1000 * 2 ** (retryCount - 1), 8000);
}
