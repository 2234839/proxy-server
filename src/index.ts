// 导出重构后的代理服务器类
export { MultiIPProxyServer } from './MultiIPProxyServer';
export type { ProxyOptions, NetworkInterface, RouteProxyInfo, ServerStatus, CookieInfo } from './types';

// 导出工具类
export { Logger } from './utils/Logger';
export { CookieManager } from './utils/CookieManager';
export { UrlParser } from './utils/UrlParser';
export { NetworkManager } from './utils/NetworkManager';
export { HeaderProcessor } from './utils/HeaderProcessor';

// 导出处理器
export { RouteProxyHandler } from './handlers/RouteProxyHandler';
export { HomePageHandler } from './handlers/HomePageHandler';
export { CookieApiHandler } from './handlers/CookieApiHandler';

// 默认导出主类
import { MultiIPProxyServer as MainServer } from './MultiIPProxyServer';
export default MainServer;