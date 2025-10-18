import { IncomingMessage, ServerResponse } from 'http';
import { parse as parseUrl } from 'url';
import { CookieManager } from '../utils/CookieManager';
import { Logger } from '../utils/Logger';

/**
 * Cookie API处理器 - 负责处理Cookie管理API
 */
export class CookieApiHandler {
    private cookieManager: CookieManager;
    private logger: Logger;

    constructor(logger: Logger) {
        this.cookieManager = CookieManager.getInstance();
        this.logger = logger;
    }

    /**
     * 处理Cookie管理请求
     */
    public handleCookieManagement(req: IncomingMessage, res: ServerResponse): void {
        const url = parseUrl(req.url || '', true);
        const action = url.query.action as string;

        this.logger.info(`Cookie管理API请求 - 操作: ${action}`);

        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });

        try {
            switch (action) {
                case 'list':
                    this.handleListCookies(res);
                    break;
                case 'clear':
                    this.handleClearCookies(res);
                    break;
                case 'cleanup':
                    this.handleCleanupCookies(res);
                    break;
                default:
                    this.handleInvalidAction(res);
                    break;
            }
        } catch (error) {
            this.handleError(res, error as Error);
        }
    }

    /**
     * 处理列出Cookie请求
     */
    private handleListCookies(res: ServerResponse): void {
        const cookies = this.cookieManager.getAllCookies();
        const response = {
            success: true,
            count: this.cookieManager.getCookieCount(),
            cookies,
            timestamp: new Date().toISOString()
        };

        res.end(JSON.stringify(response, null, 2));
        this.logger.info(`返回Cookie列表 - 总数: ${response.count}`);
    }

    /**
     * 处理清除所有Cookie请求
     */
    private handleClearCookies(res: ServerResponse): void {
        const count = this.cookieManager.clearAllCookies();
        const response = {
            success: true,
            message: `已清除 ${count} 个Cookie`,
            clearedCount: count,
            timestamp: new Date().toISOString()
        };

        res.end(JSON.stringify(response, null, 2));
        this.logger.info(`清除所有Cookie - 数量: ${count}`);
    }

    /**
     * 处理清理过期Cookie请求
     */
    private handleCleanupCookies(res: ServerResponse): void {
        const cleanedCount = this.cookieManager.cleanExpiredCookies();
        const response = {
            success: true,
            message: '已清理过期Cookie',
            cleanedCount,
            remainingCount: this.cookieManager.getCookieCount(),
            timestamp: new Date().toISOString()
        };

        res.end(JSON.stringify(response, null, 2));
        this.logger.info(`清理过期Cookie - 清理数量: ${cleanedCount}, 剩余数量: ${response.remainingCount}`);
    }

    /**
     * 处理无效操作请求
     */
    private handleInvalidAction(res: ServerResponse): void {
        const response = {
            success: false,
            message: '无效的操作。支持的操作: list, clear, cleanup',
            supportedActions: ['list', 'clear', 'cleanup'],
            timestamp: new Date().toISOString()
        };

        res.end(JSON.stringify(response, null, 2));
        this.logger.warn(`无效的Cookie操作请求`);
    }

    /**
     * 处理错误情况
     */
    private handleError(res: ServerResponse, error: Error): void {
        const response = {
            success: false,
            message: '服务器内部错误',
            error: error.message,
            timestamp: new Date().toISOString()
        };

        res.end(JSON.stringify(response, null, 2));
        this.logger.error(`Cookie API错误: ${error.message}`);
    }
}