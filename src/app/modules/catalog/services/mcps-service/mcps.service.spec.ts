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

    it('maps accessible MCP deployments from the platform endpoint', () => {
        let result: unknown;
        service.getPlatformMcpsSummary().subscribe((mcps) => (result = mcps));

        const request = httpMock.expectOne(
            `${environment.api.base}${endpoints.mcpsPlatformSummary}`
        );
        request.flush([
            {
                name: 'test-mcp',
                version: '1.0.0',
                deployment_type: 'self_deployed',
                deployment: {
                    status: 'running',
                    healthy: true,
                    endpoint: 'https://mcp.example',
                },
                registration: {
                    description: 'Platform MCP description',
                },
            },
            {
                name: 'remote-mcp',
                deployment_type: 'remote',
                registration: {
                    description: 'Remote MCP description',
                },
                deployment: null,
            },
        ]);

        expect(result).toEqual([
            {
                name: 'test-mcp',
                version: '1.0.0',
                deployment_type: 'self_deployed',
                deployment: {
                    status: 'running',
                    healthy: true,
                    endpoint: 'https://mcp.example',
                },
                description: 'Platform MCP description',
                status: 'healthy',
                registration: {
                    description: 'Platform MCP description',
                },
            },
            {
                name: 'remote-mcp',
                deployment_type: 'remote',
                registration: {
                    description: 'Remote MCP description',
                },
                deployment: null,
                description: 'Remote MCP description',
                status: 'healthy',
            },
        ]);
    });

    it('loads the first self-deployed page without a search term', () => {
        service.getSelfDeployedMcpsPage().subscribe();

        httpMock
            .expectOne(
                `${environment.api.base}${endpoints.mcpsSelfSummary}?limit=16&cursor=0`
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
                `${environment.api.base}${endpoints.mcpsSelfSummary}?limit=16&cursor=16&search=first`
            )
            .flush({
                servers: [
                    {
                        server: {
                            name: 'first-mcp',
                            title: 'First MCP Title',
                            version: '1.0.0',
                            description: 'First MCP',
                        },
                    },
                ],
                metadata: { totalCount: 17 },
            });

        expect(result).toEqual({
            mcps: [
                {
                    id: 'first-mcp/1.0.0',
                    name: 'first-mcp',
                    version: '1.0.0',
                    description: 'First MCP',
                    registryStatus: undefined,
                    link: undefined,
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
                    `${environment.api.base}${endpoints.mcpsSelfSummary}?limit=16&cursor=0`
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
                `${environment.api.base}${endpoints.mcpsSelfSummary}?limit=16&cursor=0`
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
                `${environment.api.base}${endpoints.mcpsSelfSummary}?limit=16&cursor=0`
            )
            .flush({ servers: [], metadata: { totalCount: 0 } });

        expect(result).toEqual({ mcps: [], total: 0 });
    }));
});
