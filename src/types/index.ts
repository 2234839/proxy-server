/**
 * 代理服务器配置选项
 */
export interface ProxyOptions {
    port?: number;
    targetHost?: string;
    targetPort?: number;
    logLevel?: 'info' | 'error' | 'debug';
}

/**
 * 网络接口信息
 */
export interface NetworkInterface {
    interface: string;
    ip: string;
    netmask: string;
    mac: string;
}

/**
 * 路由代理信息
 */
export interface RouteProxyInfo {
    host: string;
    port: number;
    path: string;
    originalUrl: string;
    isHttps?: boolean;
}

/**
 * 服务器状态信息
 */
export interface ServerStatus {
    totalIPs: number;
    activeServers: number;
    port: number;
    targetHost: string;
    targetPort: number;
    availableIPs: NetworkInterface[];
}

/**
 * Cookie信息接口
 */
export interface CookieInfo {
    value: string;
    expires?: number;
    secure?: boolean;
    httpOnly?: boolean;
    sameSite?: string;
}

/**
 * 错误信息接口
 */
export interface ErrorInfo {
    clientIP: string;
    target: string;
    protocol?: string;
    error: string;
    errorCode?: string;
}