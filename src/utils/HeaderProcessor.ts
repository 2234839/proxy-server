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
        req: IncomingMessage,
        host: string,
        port: number
    ): OutgoingHttpHeaders {
        const filteredHeaders: OutgoingHttpHeaders = {};

        // 添加CORS头部，允许跨域请求并支持Cookie
        filteredHeaders['Access-Control-Allow-Origin'] = req.headers.origin || '*';
        filteredHeaders['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS, PATCH, HEAD';
        filteredHeaders['Access-Control-Allow-Headers'] = '*';
        filteredHeaders['Access-Control-Allow-Credentials'] = 'true';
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
                // 修改Set-Cookie头，移除domain属性，让Cookie能正确设置到代理服务器
                const modifiedCookies = value.map(cookie => this.modifySetCookieForProxy(cookie));
                filteredHeaders[key] = modifiedCookies;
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
     * 修改Set-Cookie头，使其适合代理服务器
     */
    private modifySetCookieForProxy(cookie: string): string {
        const cookieParts = cookie.split(';');
        const nameValue = cookieParts[0].trim();
        const attributes: string[] = [];

        // 处理Cookie属性
        for (let i = 1; i < cookieParts.length; i++) {
            const part = cookieParts[i].trim().toLowerCase();

            // 移除domain属性，让Cookie能设置到当前域名
            if (part.startsWith('domain=')) {
                continue;
            }

            // 修改Secure属性：如果是HTTP访问，移除Secure；如果是HTTPS访问，保留
            if (part === 'secure') {
                // 这里可以根据需要调整，暂时保留Secure属性
                attributes.push(cookieParts[i]);
                continue;
            }

            // 修改SameSite属性为None以支持跨域
            if (part.startsWith('samesite=')) {
                attributes.push('SameSite=None');
                continue;
            }

            // 保留其他属性
            attributes.push(cookieParts[i]);
        }

        // 如果没有SameSite属性，添加SameSite=None以支持跨域
        const hasSameSite = attributes.some(attr => attr.toLowerCase().includes('samesite='));
        if (!hasSameSite) {
            attributes.push('SameSite=None');
        }

        // 重新组合Cookie
        return nameValue + (attributes.length > 0 ? '; ' + attributes.join('; ') : '');
    }

    /**
     * 生成CORS预检响应头
     */
    public generateCorsHeaders(origin?: string): OutgoingHttpHeaders {
        return {
            'Access-Control-Allow-Origin': origin || '*',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS, PATCH, HEAD',
            'Access-Control-Allow-Headers': '*',
            'Access-Control-Allow-Credentials': 'true',
            'Access-Control-Max-Age': '86400',
            'Content-Length': '0'
        };
    }
}