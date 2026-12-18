import { HttpHeaders } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { environment } from '@environments/environment';
import { endpoints } from '@environments/endpoints';
import { testProviders } from '@testing/test-providers';
import { McpsService } from './mcps.service';
import { fakeAsync, tick } from '@angular/core/testing';

describe('McpsService', () => {
    let service: McpsService;
    let httpMock: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [...testProviders],
        });
        service = TestBed.inject(McpsService);
        httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        httpMock.verify();
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('loads the user MCP configuration for the current VO', () => {
        let result: unknown;
        service
            .getMcpConfiguration()
            .subscribe((configuration) => (result = configuration));

        httpMock
            .expectOne(
                `${environment.api.base}${endpoints.mcpsConfig}?vo=${service.appConfigService.voName}`
            )
            .flush({
                general: {
                    mcp_id: {
                        name: 'MCP Registry ID',
                        value: '',
                        description: 'MCP ID',
                    },
                },
                hardware: {},
            });

        expect(result).toEqual({
            general: {
                mcp_id: {
                    name: 'MCP Registry ID',
                    value: '',
                    description: 'MCP ID',
                },
            },
            hardware: {},
        });
    });

    it('maps accessible MCP deployments from the platform endpoint', () => {
        let result: unknown;
        service.getPlatformMcpsSummary().subscribe((mcps) => (result = mcps));

        const request = httpMock.expectOne(
            `${environment.api.base}${endpoints.mcpsPlatform}`
        );
        request.flush([
            {
                id: 'litellm-test-mcp',
                name: 'test-mcp',
                title: 'Test MCP',
                description: 'Platform MCP description',
                version: '1.0.0',
                litellm: { status: 'healthy' },
                source: {
                    type: 'registry',
                    id: 'com.example/test-mcp',
                    status: 'active',
                    url: null,
                },
                deployment: {
                    type: 'self_deployed',
                    id: 'job-123',
                    status: 'running',
                    healthy: true,
                },
                created_at: '2026-12-01T10:00:00Z',
            },
            {
                id: 'litellm-remote-mcp',
                name: 'remote-mcp',
                title: 'Remote MCP',
                description: 'Remote MCP description',
                version: null,
                litellm: { status: 'reachable' },
                source: {
                    type: 'unknown',
                    id: null,
                    status: null,
                    url: null,
                },
                deployment: {
                    type: 'remote',
                    id: null,
                    status: null,
                    healthy: null,
                },
                created_at: null,
            },
        ]);

        expect(result).toEqual([
            {
                id: 'litellm-test-mcp',
                name: 'test-mcp',
                title: 'Test MCP',
                description: 'Platform MCP description',
                version: '1.0.0',
                litellm: { status: 'healthy' },
                source: {
                    type: 'registry',
                    id: 'com.example/test-mcp',
                    status: 'active',
                    url: null,
                },
                deployment: {
                    type: 'self_deployed',
                    id: 'job-123',
                    status: 'running',
                    healthy: true,
                },
                created_at: '2026-12-01T10:00:00Z',
            },
            {
                id: 'litellm-remote-mcp',
                name: 'remote-mcp',
                title: 'Remote MCP',
                description: 'Remote MCP description',
                version: null,
                litellm: { status: 'reachable' },
                source: {
                    type: 'unknown',
                    id: null,
                    status: null,
                    url: null,
                },
                deployment: {
                    type: 'remote',
                    id: null,
                    status: null,
                    healthy: null,
                },
                created_at: null,
            },
        ]);
    });

    it('loads the first self-deployed page without a search term', () => {
        service.getSelfDeployedMcpsPage().subscribe();

        httpMock
            .expectOne(
                `${environment.api.base}${endpoints.mcpsSelf}?limit=16&cursor=0`
            )
            .flush({ servers: [], metadata: { totalCount: 0 } });
    });

    it('requests one filtered page and returns the total', () => {
        let result: unknown;
        service
            .getSelfDeployedMcpsPage(16, 'first')
            .subscribe((page) => (result = page));

        httpMock
            .expectOne(
                `${environment.api.base}${endpoints.mcpsSelf}?limit=16&cursor=16&search=first`
            )
            .flush({
                servers: [
                    {
                        id: 'first-mcp',
                        name: 'first-mcp',
                        title: 'First MCP Title',
                        version: '1.0.0',
                        description: 'First MCP',
                        litellm: { status: null },
                        source: {
                            type: 'registry',
                            id: 'first-mcp',
                            status: 'active',
                            url: null,
                        },
                        deployment: {
                            type: 'self_deployed',
                            id: null,
                            status: null,
                            healthy: null,
                        },
                        created_at: null,
                    },
                ],
                metadata: { totalCount: 17 },
            });

        expect(result).toEqual({
            mcps: [
                {
                    id: 'first-mcp',
                    name: 'first-mcp',
                    title: 'First MCP Title',
                    version: '1.0.0',
                    description: 'First MCP',
                    litellm: { status: null },
                    source: {
                        type: 'registry',
                        id: 'first-mcp',
                        status: 'active',
                        url: null,
                    },
                    deployment: {
                        type: 'self_deployed',
                        id: null,
                        status: null,
                        healthy: null,
                    },
                    created_at: null,
                },
            ],
            total: 17,
        });
    });

    it('retries 503 responses three times and returns the final error', fakeAsync(() => {
        let receivedError: unknown;
        service
            .getSelfDeployedMcpsPage()
            .subscribe({ error: (error) => (receivedError = error) });

        for (let attempt = 0; attempt <= 3; attempt++) {
            httpMock
                .expectOne(
                    `${environment.api.base}${endpoints.mcpsSelf}?limit=16&cursor=0`
                )
                .flush(
                    {},
                    {
                        status: 503,
                        statusText: 'Service Unavailable',
                        headers: new HttpHeaders({ 'Retry-After': '0' }),
                    }
                );
            tick(0);
        }

        expect(receivedError).toBeTruthy();
    }));

    it('retries a 503 and returns the page when a later attempt succeeds', fakeAsync(() => {
        let result: unknown;
        service.getSelfDeployedMcpsPage().subscribe((page) => (result = page));

        httpMock
            .expectOne(
                `${environment.api.base}${endpoints.mcpsSelf}?limit=16&cursor=0`
            )
            .flush(
                {},
                {
                    status: 503,
                    statusText: 'Service Unavailable',
                    headers: new HttpHeaders({ 'Retry-After': '0' }),
                }
            );
        tick(0);

        httpMock
            .expectOne(
                `${environment.api.base}${endpoints.mcpsSelf}?limit=16&cursor=0`
            )
            .flush({ servers: [], metadata: { totalCount: 0 } });

        expect(result).toEqual({ mcps: [], total: 0 });
    }));
});
