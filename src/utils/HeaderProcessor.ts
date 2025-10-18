import { IncomingMessage, ServerResponse, OutgoingHttpHeaders } from 'http';
import { parse as parseUrl } from 'url';
import { CookieManager } from './CookieManager';

/**
 * 响应头处理器 - 负责处理HTTP响应头
 */
export class HeaderProcessor {
    private cookieManager: CookieManager;

    constructor() {
        this.cookieManager = CookieManager.getInstance();
    }

    /**
     * 处理请求头，添加认证信息
     */
    public processRequestHeaders(req: IncomingMessage, host: string, port: number): OutgoingHttpHeaders {
        const headers: OutgoingHttpHeaders = {};

        // 复制原始请求头，但跳过有问题的头部
        if (req.headers) {
            Object.keys(req.headers).forEach(key => {
                const value = req.headers[key];
                // 跳过可能导致问题的头部
                if (key !== 'host' && key !== 'connection' && value !== undefined) {
                    headers[key] = value;
                }
            });
        }

        // 添加存储的Cookie（检查过期时间）
        const storedCookie = this.cookieManager.getCookie(`${host}:${port}`);
        if (storedCookie) {
            headers['cookie'] = storedCookie;
            console.log(`[HEADER] 添加存储的Cookie - 目标: ${host}:${port}`);
        }

        return headers;
    }

    /**
     * 处理响应头，添加CORS和Cookie处理
     */
    public processResponseHeaders(
        proxyRes: IncomingMessage,
        host: string,
        port: number
    ): OutgoingHttpHeaders {
        const filteredHeaders: OutgoingHttpHeaders = {};

        // 添加CORS头部，允许所有跨域请求
        filteredHeaders['Access-Control-Allow-Origin'] = '*';
        filteredHeaders['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS, PATCH, HEAD';
        filteredHeaders['Access-Control-Allow-Headers'] = '*';
        filteredHeaders['Access-Control-Allow-Credentials'] = 'false';
        filteredHeaders['Access-Control-Max-Age'] = '86400';

        // 处理原始响应头
        Object.keys(proxyRes.headers || {}).forEach(key => {
            const value = proxyRes.headers[key];

            // 跳过有问题的头部
            if (key === 'connection' || key === 'access-control-allow-origin' ||
                key === 'access-control-allow-methods' || key === 'access-control-allow-headers' ||
                key === 'access-control-allow-credentials' || key === 'access-control-max-age') {
                return;
            }

            // 特殊处理Set-Cookie，需要存储并合并
            if (key === 'set-cookie' && Array.isArray(value)) {
                this.cookieManager.parseAndStoreCookies(value, host, port);
                filteredHeaders[key] = value;
                return;
            }

            // 特殊处理transfer-encoding，避免重复
            if (key === 'transfer-encoding') {
                const teValue = Array.isArray(value) ? value[0] : value;
                if (teValue && teValue !== 'chunked') {
                    filteredHeaders[key] = teValue;
                }
                // 如果是chunked，让Node.js自动处理，不设置这个头部
                return;
            }

            if (value !== undefined && value !== null) {
                // 处理数组类型的头部（如set-cookie）
                if (Array.isArray(value)) {
                    filteredHeaders[key] = value;
                } else if (typeof value === 'string') {
                    filteredHeaders[key] = value;
                } else {
                    // 将其他类型转换为字符串
                    filteredHeaders[key] = String(value);
                }
            }
        });

        // 处理Location重定向头
        if (proxyRes.headers.location) {
            this.processLocationHeader(filteredHeaders, proxyRes.headers.location, host, port);
        }

        return filteredHeaders;
    }

    /**
     * 处理Location重定向头
     */
    private processLocationHeader(
        filteredHeaders: OutgoingHttpHeaders,
        location: string,
        host: string,
        port: number
    ): void {
        try {
            const locationUrl = new URL(location);
            // 如果重定向到同一主机，保持代理路径
            const proxyPrefix = locationUrl.protocol === 'https:' ? '/https-proxy' : '/proxy';
            if (locationUrl.hostname === host && parseInt(locationUrl.port || '80') === port) {
                filteredHeaders.location = `${proxyPrefix}/${host}:${port}${locationUrl.pathname}${locationUrl.search}`;
            }
        } catch (e) {
            // 忽略URL解析错误
        }
    }

    /**
     * 生成CORS预检响应头
     */
    public generateCorsHeaders(): OutgoingHttpHeaders {
        return {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS, PATCH, HEAD',
            'Access-Control-Allow-Headers': '*',
            'Access-Control-Allow-Credentials': 'false',
            'Access-Control-Max-Age': '86400',
            'Content-Length': '0'
        };
    }
}