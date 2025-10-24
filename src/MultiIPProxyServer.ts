import { IncomingMessage, ServerResponse } from 'http';
import * as http from 'http';
import { connect as netConnect } from 'net';
import { parse as parseUrl } from 'url';

import { ProxyOptions, ServerStatus, RouteProxyInfo } from './types';
import { Logger } from './utils/Logger';
import { NetworkManager } from './utils/NetworkManager';
import { UrlParser } from './utils/UrlParser';
import { CookieManager } from './utils/CookieManager';
import { RouteProxyHandler } from './handlers/RouteProxyHandler';
import { HomePageHandler } from './handlers/HomePageHandler';
import { CookieApiHandler } from './handlers/CookieApiHandler';
import { HeaderProcessor } from './utils/HeaderProcessor';

/**
 * 多IP绑定代理服务器 - TypeScript版本
 * 支持绑定所有可用的网络接口IP地址，并支持路由代理模式
 */
export class MultiIPProxyServer {
    private port: number;
    private targetHost: string;
    private targetPort: number;
    private logLevel: string;
    private servers: Array<{ server: http.Server; ip: string }> = [];
    private availableIPs: any[] = [];

    // 组件实例
    private logger!: Logger;
    private networkManager!: NetworkManager;
    private routeProxyHandler!: RouteProxyHandler;
    private homePageHandler!: HomePageHandler;
    private cookieApiHandler!: CookieApiHandler;
    private headerProcessor!: HeaderProcessor;

    constructor(options: ProxyOptions = {}) {
        this.port = options.port || 9900;
        this.targetHost = options.targetHost || 'localhost';
        this.targetPort = options.targetPort || 3000;
        this.logLevel = options.logLevel || 'info';

        this.initializeComponents();
        this.initializeNetwork();
    }

    /**
     * 初始化组件
     */
    private initializeComponents(): void {
        this.logger = new Logger(this.logLevel as any);
        this.networkManager = new NetworkManager(this.logger);
        this.routeProxyHandler = new RouteProxyHandler(this.logger);
        this.headerProcessor = new HeaderProcessor();
        this.cookieApiHandler = new CookieApiHandler(this.logger);

        // availableIPs会在initializeNetwork中设置
        this.homePageHandler = new HomePageHandler(this.logger, this.availableIPs, this.port);
    }

    /**
     * 初始化网络信息
     */
    private initializeNetwork(): void {
        this.availableIPs = this.networkManager.getAvailableIPs();
        this.networkManager.logIPs(this.availableIPs, this.port);
        this.homePageHandler = new HomePageHandler(this.logger, this.availableIPs, this.port);
    }

    /**
     * 创建HTTP代理服务器
     */
    private createProxyServer(bindIP: string): http.Server {
        const server = http.createServer((req: IncomingMessage, res: ServerResponse) => {
            this.handleRequest(req, res);
        });

        // 处理HTTP CONNECT方法（HTTPS代理）
        server.on('connect', (req: IncomingMessage, clientSocket: any, head: any) => {
            this.handleHttpsConnect(req, clientSocket, head);
        });

        return server;
    }

    /**
     * 处理HTTP请求
     */
    private handleRequest(req: IncomingMessage, res: ServerResponse): void {
        const clientIP = req.socket.remoteAddress || 'unknown';

        // 处理CORS预检请求
        if (req.method === 'OPTIONS') {
            this.handleCorsPreflight(res, clientIP);
            return;
        }

        // 处理Cookie管理API
        if (req.url?.startsWith('/proxy-cookies')) {
            this.cookieApiHandler.handleCookieManagement(req, res);
            return;
        }

        // 尝试路由代理
        const routeInfo = UrlParser.parseRouteProxyUrl(req.url || '');
        if (routeInfo) {
            this.routeProxyHandler.handleRouteProxy(req, res, routeInfo);
            return;
        }

        // 处理主页
        if (req.url === '/' || req.url === '') {
            this.homePageHandler.handleHomePage(req, res);
            return;
        }

        // 传统代理模式
        this.handleLegacyProxy(req, res, clientIP);
    }

    /**
     * 处理CORS预检请求
     */
    private handleCorsPreflight(res: ServerResponse, clientIP: string): void {
        const headers = this.headerProcessor.generateCorsHeaders();
        res.writeHead(200, headers);
        res.end();
        this.logger.info(`CORS预检请求 - 客户端: ${clientIP}`);
    }

    /**
     * 处理传统代理模式
     */
    private handleLegacyProxy(req: IncomingMessage, res: ServerResponse, clientIP: string): void {
        const targetUrl = `http://${this.targetHost}:${this.targetPort}${req.url}`;
        this.logger.info(`传统代理请求 - 客户端IP: ${clientIP}, 目标: ${targetUrl}`);

        const proxyReq = http.request(targetUrl, (proxyRes: any) => {
            this.logger.info(`传统代理响应 - 状态: ${proxyRes.statusCode}, 客户端: ${clientIP}`);
            res.writeHead(proxyRes.statusCode || 500, proxyRes.headers);
            proxyRes.pipe(res);
        });

        proxyReq.on('error', (err: Error) => {
            this.logger.error(`传统代理错误: ${err.message}`, { clientIP, targetUrl });
            res.writeHead(500, { 'Content-Type': 'text/plain' });
            res.end('代理服务器错误');
        });

        req.pipe(proxyReq);
    }

    /**
     * 处理HTTPS CONNECT方法
     */
    private handleHttpsConnect(req: IncomingMessage, clientSocket: any, head: Buffer): void {
        const clientIP = clientSocket.remoteAddress || 'unknown';
        const { hostname, port } = parseUrl(`//${req.url}`, false, true);

        this.logger.info(`HTTPS连接 - 客户端IP: ${clientIP}, 目标: ${hostname}:${port}`);

        const serverSocket = netConnect(Number(port) || 443, hostname || '', () => {
            clientSocket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
            serverSocket.write(head);
            serverSocket.pipe(clientSocket);
            clientSocket.pipe(serverSocket);
        });

        serverSocket.on('error', (err: Error) => {
            this.logger.error(`HTTPS连接错误: ${err.message}`, { clientIP, target: `${hostname}:${port}` });
            clientSocket.end();
        });
    }

    /**
     * 启动代理服务器
     */
    public async startAll(): Promise<number> {
        this.logger.title('多IP代理服务器启动');
        this.logger.info('开始启动多IP代理服务器（路由代理模式）...');

        try {
            // 只绑定到0.0.0.0，这样就能监听所有IP地址
            const server = this.createProxyServer('0.0.0.0');

            await new Promise<void>((resolve, reject) => {
                server.listen(this.port, '0.0.0.0', () => {
                    this.logger.info(`代理服务器启动成功 - IP: 0.0.0.0, 端口: ${this.port}`);
                    this.servers.push({ server, ip: '0.0.0.0' });
                    resolve();
                });

                server.on('error', (err: Error) => {
                    this.logger.error(`服务器启动失败: ${err.message}`);
                    reject(err);
                });
            });

            this.logger.section('服务器启动完成');
            this.logger.info(`代理服务器启动完成 - 监听所有 ${this.availableIPs.length} 个IP地址`);
            this.logger.info('可以通过以下任一地址访问:');

            const startupInfo = this.networkManager.generateStartupInfo(this.availableIPs, this.port);
            startupInfo.forEach(info => this.logger.info(info));

            this.logger.section('服务状态');
            this.logger.info(`🚀 代理服务器启动成功！`);
            this.logger.info(`📊 成功绑定 1 个IP地址`);
            this.logger.info(`🎯 目标服务器: ${this.targetHost}:${this.targetPort}`);
            this.logger.info(`📝 日志级别: ${this.logLevel}`);
            this.logger.info('\n按 Ctrl+C 停止服务器');

            return 1;

        } catch (error) {
            this.logger.error(`启动失败: ${(error as Error).message}`);
            throw error;
        }
    }

    /**
     * 停止所有服务器
     */
    public async stopAll(): Promise<void> {
        this.logger.info('开始停止所有代理服务器...');

        const stopPromises = this.servers.map(({ server, ip }) => {
            return new Promise<void>(resolve => {
                server.close(() => {
                    this.logger.info(`服务器已停止 - IP: ${ip}`);
                    resolve();
                });
            });
        });

        await Promise.all(stopPromises);
        this.servers = [];

        // 清理Cookie管理器
        CookieManager.getInstance().destroy();

        this.logger.info('所有代理服务器已停止');
    }

    /**
     * 获取服务器状态
     */
    public getStatus(): ServerStatus {
        return {
            totalIPs: this.availableIPs.length,
            activeServers: this.servers.length,
            port: this.port,
            targetHost: this.targetHost,
            targetPort: this.targetPort,
            availableIPs: this.availableIPs
        };
    }
}