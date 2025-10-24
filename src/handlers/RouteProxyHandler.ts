import { IncomingMessage, ServerResponse } from 'http';
import * as https from 'https';
import * as http from 'http';
import { RouteProxyInfo, ErrorInfo } from '../types';
import { UrlParser } from '../utils/UrlParser';
import { HeaderProcessor } from '../utils/HeaderProcessor';
import { Logger } from '../utils/Logger';

/**
 * 路由代理处理器 - 负责处理路由代理请求
 */
export class RouteProxyHandler {
    private headerProcessor: HeaderProcessor;
    private logger: Logger;

    constructor(logger: Logger) {
        this.headerProcessor = new HeaderProcessor();
        this.logger = logger;
    }

    /**
     * 处理路由代理请求
     */
    public async handleRouteProxy(
        req: IncomingMessage,
        res: ServerResponse,
        routeInfo: RouteProxyInfo
    ): Promise<void> {
        const clientIP = req.socket.remoteAddress || 'unknown';
        const { host, port } = routeInfo;
        const targetUrl = UrlParser.buildTargetUrl(routeInfo, req.url || '');

        this.logger.info(`路由代理请求 - 客户端: ${clientIP}, 方法: ${req.method}, 协议: ${routeInfo.isHttps ? 'https' : 'http'}, 目标: ${targetUrl}`);

        // 记录关键的请求头
        const accessToken = req.headers['access-token'];
        const cookie = req.headers['cookie'];
        if (accessToken || cookie) {
            this.logger.info(`认证信息 - access-token: ${accessToken ? 'present' : 'missing'}, cookie: ${cookie ? 'present' : 'missing'}`);
        }

        try {
            await this.executeProxyRequest(req, res, targetUrl, host, port, routeInfo.isHttps || false, clientIP);
        } catch (error) {
            this.handleProxyError(error as Error, res, { clientIP, target: `${host}:${port}`, protocol: routeInfo.isHttps ? 'https' : 'http', error: (error as Error).message });
        }
    }

    /**
     * 执行代理请求
     */
    private async executeProxyRequest(
        req: IncomingMessage,
        res: ServerResponse,
        targetUrl: string,
        host: string,
        port: number,
        isHttps: boolean,
        clientIP: string
    ): Promise<void> {
        // 创建HTTPS代理请求配置（忽略证书错误）
        const httpsAgent = new https.Agent({
            rejectUnauthorized: false,
            checkServerIdentity: () => undefined,
            minVersion: 'TLSv1',
            maxVersion: 'TLSv1.3',
        });

        // 处理请求头
        const headers = this.headerProcessor.processRequestHeaders(req, host, port);

        // 创建代理请求
        const proxyReq = (isHttps ? https : http).request(targetUrl, {
            method: req.method,
            agent: isHttps ? httpsAgent : undefined,
            timeout: 30000,
            headers
        }, (proxyRes: any) => {
            this.handleProxyResponse(proxyRes, res, req, host, port, clientIP);
        });

        // 设置请求错误处理
        proxyReq.on('error', (err: Error) => {
            this.handleProxyError(err, res, { clientIP, target: `${host}:${port}`, protocol: isHttps ? 'https' : 'http', error: err.message, errorCode: (err as any).code });
        });

        // 设置请求超时
        proxyReq.setTimeout(30000, () => {
            this.logger.error(`请求超时: ${host}:${port}`);
            proxyReq.destroy();
        });

        // 传输请求体
        req.pipe(proxyReq);
    }

    /**
     * 处理代理响应
     */
    private handleProxyResponse(
        proxyRes: IncomingMessage,
        res: ServerResponse,
        req: IncomingMessage,
        host: string,
        port: number,
        clientIP: string
    ): void {
        this.logger.info(`路由代理响应 - 状态: ${proxyRes.statusCode}, 客户端: ${clientIP}, 目标: ${host}:${port}`);

        // 处理响应头
        const filteredHeaders = this.headerProcessor.processResponseHeaders(proxyRes, req, host, port);

        // 记录成功响应
        this.logger.info(`代理成功 - 状态: ${proxyRes.statusCode}, 内容类型: ${proxyRes.headers['content-type'] || 'unknown'}, 目标: ${host}:${port}`);

        // 流式传输数据
        res.writeHead(proxyRes.statusCode || 500, filteredHeaders);
        proxyRes.pipe(res, { end: true });
    }

    /**
     * 处理代理错误
     */
    private handleProxyError(err: Error, res: ServerResponse, errorInfo: ErrorInfo): void {
        this.logger.error(`路由代理错误: ${err.message}`, errorInfo);

        // 根据错误类型返回不同的响应
        let statusCode = 500;
        let message = '代理服务器错误';

        if ('code' in err) {
            const errorCode = (err as any).code;
            switch (errorCode) {
                case 'ENOTFOUND':
                    statusCode = 502;
                    message = `无法解析主机名: ${errorInfo.target}`;
                    break;
                case 'ECONNREFUSED':
                    statusCode = 502;
                    message = `连接被拒绝: ${errorInfo.target}。请检查目标服务器是否运行`;
                    break;
                case 'ETIMEDOUT':
                    statusCode = 504;
                    message = `连接超时: ${errorInfo.target}`;
                    break;
                case 'UNABLE_TO_VERIFY_LEAF_SIGNATURE':
                case 'SELF_SIGNED_CERT_IN_CHAIN':
                    statusCode = 502;
                    message = `HTTPS证书验证失败: ${errorInfo.target} (已尝试忽略)`;
                    break;
                case 'EPROTO':
                    statusCode = 502;
                    message = `HTTPS协议错误: ${errorInfo.target}。可能是证书或TLS版本问题`;
                    break;
            }
        }

        if (!res.headersSent) {
            res.writeHead(statusCode, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end(`${message} [协议: ${errorInfo.protocol}]`);
        }
    }
}