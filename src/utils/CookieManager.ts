import { CookieInfo } from '../types';

/**
 * Cookie管理器 - 负责Cookie的存储、检索和清理
 */
export class CookieManager {
    private static instance: CookieManager;
    private cookieStore = new Map<string, CookieInfo>();
    private cleanupInterval!: NodeJS.Timeout;

    private constructor() {
        // 禁用自动清理Cookie - 用户要求不自动清理
        // this.cleanupInterval = setInterval(() => {
        //     this.cleanExpiredCookies();
        // }, 5 * 60 * 1000);
    }

    /**
     * 获取Cookie管理器单例
     */
    public static getInstance(): CookieManager {
        if (!CookieManager.instance) {
            CookieManager.instance = new CookieManager();
        }
        return CookieManager.instance;
    }

    /**
     * 存储Cookie
     */
    public setCookie(key: string, cookieInfo: CookieInfo): void {
        this.cookieStore.set(key, cookieInfo);
    }

    /**
     * 获取Cookie（不检查过期时间）
     */
    public getCookie(key: string): string | null {
        const cookieInfo = this.cookieStore.get(key);
        if (!cookieInfo) {
            return null;
        }

        // 禁用过期检查 - 用户要求不自动清理
        // const now = Date.now();
        // if (cookieInfo.expires && cookieInfo.expires < now) {
        //     // Cookie已过期，删除
        //     this.cookieStore.delete(key);
        //     return null;
        // }

        return cookieInfo.value;
    }

    /**
     * 解析Set-Cookie头部并存储
     */
    public parseAndStoreCookies(cookies: string[], targetHost: string, targetPort: number): void {
        const cookieKey = `${targetHost}:${targetPort}`;
        let allCookies = '';
        let latestExpires: number | undefined;

        cookies.forEach(cookie => {
            const cookieParts = cookie.split(';');
            const cookieNameValue = cookieParts[0].trim();
            allCookies += cookieNameValue + '; ';

            // 解析过期时间
            for (let i = 1; i < cookieParts.length; i++) {
                const part = cookieParts[i].trim().toLowerCase();
                if (part.startsWith('expires=')) {
                    const expiresStr = part.substring(8);
                    try {
                        const expiresDate = new Date(expiresStr);
                        latestExpires = Math.max(latestExpires || 0, expiresDate.getTime());
                    } catch (e) {
                        // 忽略无效的过期时间
                    }
                }
            }
        });

        if (allCookies) {
            allCookies = allCookies.slice(0, -2); // 移除最后的 '; '
            const cookieInfo: CookieInfo = {
                value: allCookies,
                expires: latestExpires
            };
            this.setCookie(cookieKey, cookieInfo);
            console.log(`[COOKIE] 存储Cookie - 目标: ${cookieKey}, 数量: ${cookies.length}, 过期时间: ${latestExpires ? new Date(latestExpires).toISOString() : '无'}`);
        }
    }

    /**
     * 清理过期的Cookie（已禁用）
     */
    public cleanExpiredCookies(): number {
        // 禁用自动清理 - 用户要求不自动清理
        console.log(`[COOKIE] 自动清理功能已禁用`);
        return 0;

        // 原清理逻辑已禁用：
        // const now = Date.now();
        // let cleanedCount = 0;
        //
        // for (const [key, cookieInfo] of this.cookieStore.entries()) {
        //     if (cookieInfo.expires && cookieInfo.expires < now) {
        //         this.cookieStore.delete(key);
        //         cleanedCount++;
        //     }
        // }
        //
        // if (cleanedCount > 0) {
        //     console.log(`[COOKIE] 清理了 ${cleanedCount} 个过期Cookie`);
        // }
        //
        // return cleanedCount;
    }

    /**
     * 获取所有Cookie信息
     */
    public getAllCookies(): Record<string, { value: string; expires: string | null; expired: boolean }> {
        const cookies: Record<string, { value: string; expires: string | null; expired: boolean }> = {};
        const now = Date.now();

        for (const [key, cookieInfo] of this.cookieStore.entries()) {
            const isExpired = cookieInfo.expires !== undefined && cookieInfo.expires < now;
            cookies[key] = {
                value: cookieInfo.value.substring(0, 50) + '...',
                expires: cookieInfo.expires ? new Date(cookieInfo.expires).toISOString() : null,
                expired: isExpired
            };
        }

        return cookies;
    }

    /**
     * 清除所有Cookie
     */
    public clearAllCookies(): number {
        const count = this.cookieStore.size;
        this.cookieStore.clear();
        return count;
    }

    /**
     * 获取Cookie存储数量
     */
    public getCookieCount(): number {
        return this.cookieStore.size;
    }

    /**
     * 销毁管理器（清理定时器）
     */
    public destroy(): void {
        if (this.cleanupInterval) {
            clearInterval(this.cleanupInterval);
        }
    }
}