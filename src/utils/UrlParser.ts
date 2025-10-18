import { parse as parseUrl } from 'url';
import { RouteProxyInfo } from '../types';

/**
 * URL解析器 - 负责解析代理请求URL
 */
export class UrlParser {
    /**
     * 解析路由代理URL
     * /proxy/host:port/path -> {host, port, path} (HTTP代理)
     * /https-proxy/host:port/path -> {host, port, path} (HTTPS代理)
     */
    public static parseRouteProxyUrl(requestUrl: string): RouteProxyInfo | null {
        const urlPath = parseUrl(requestUrl).pathname;

        // 检查是否是路由代理请求
        let isHttps = false;
        let proxyPath = '';

        if (urlPath?.startsWith('/https-proxy/')) {
            isHttps = true;
            proxyPath = urlPath.substring('/https-proxy/'.length);
        } else if (urlPath?.startsWith('/proxy/')) {
            isHttps = false;
            proxyPath = urlPath.substring('/proxy/'.length);
        } else {
            return null;
        }

        // 解析 host:port/path
        const slashIndex = proxyPath.indexOf('/');
        const hostPortPart = slashIndex >= 0 ? proxyPath.substring(0, slashIndex) : proxyPath;
        const pathPart = slashIndex >= 0 ? proxyPath.substring(slashIndex) : '/';

        // 解析 host:port
        const colonIndex = hostPortPart.lastIndexOf(':');
        let host: string;
        let port: number;

        if (colonIndex >= 0) {
            host = hostPortPart.substring(0, colonIndex);
            const portStr = hostPortPart.substring(colonIndex + 1);
            // 验证端口是否为数字
            if (/^\d+$/.test(portStr)) {
                port = parseInt(portStr);
            } else {
                // 如果不是数字，可能是IPv6地址或域名的一部分
                host = hostPortPart;
                port = 80; // 默认HTTP端口
            }
        } else {
            host = hostPortPart;
            port = 80; // 默认HTTP端口
        }

        // 验证主机名和端口
        if (!host || (port && (port < 1 || port > 65535))) {
            return null;
        }

        return {
            host,
            port,
            path: pathPart || '/',
            originalUrl: requestUrl,
            isHttps
        };
    }

    /**
     * 构建目标URL
     */
    public static buildTargetUrl(routeInfo: RouteProxyInfo, originalUrl: string): string {
        const originalQuery = parseUrl(originalUrl).query || '';
        const protocol = routeInfo.isHttps ? 'https' : 'http';
        return `${protocol}://${routeInfo.host}:${routeInfo.port}${routeInfo.path}${originalQuery ? '?' + originalQuery : ''}`;
    }
}