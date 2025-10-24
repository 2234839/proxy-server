/**
 * 日志管理器 - 负责统一的日志输出
 */
export class Logger {
    private logLevel: 'info' | 'error' | 'debug';

    constructor(logLevel: 'info' | 'error' | 'debug' = 'info') {
        this.logLevel = logLevel;
    }

    /**
     * 设置日志级别
     */
    public setLogLevel(level: 'info' | 'error' | 'debug'): void {
        this.logLevel = level;
    }

    /**
     * 获取当前日志级别
     */
    public getLogLevel(): string {
        return this.logLevel;
    }

    /**
     * 输出信息日志
     */
    public info(message: string, data?: any): void {
        if (this.shouldLog('info')) {
            this.output('INFO', message, data);
        }
    }

    /**
     * 输出错误日志
     */
    public error(message: string, data?: any): void {
        if (this.shouldLog('error')) {
            this.output('ERROR', message, data);
        }
    }

    /**
     * 输出警告日志
     */
    public warn(message: string, data?: any): void {
        if (this.shouldLog('info')) {
            this.output('WARN', message, data);
        }
    }

    /**
     * 输出调试日志
     */
    public debug(message: string, data?: any): void {
        if (this.shouldLog('debug')) {
            this.output('DEBUG', message, data);
        }
    }

    /**
     * 判断是否应该输出该级别的日志
     */
    private shouldLog(level: 'info' | 'error' | 'debug'): boolean {
        const levels = ['error', 'info', 'debug'];
        const currentLevelIndex = levels.indexOf(this.logLevel);
        const messageLevelIndex = levels.indexOf(level);
        return messageLevelIndex <= currentLevelIndex;
    }

    /**
     * 输出日志
     */
    private output(level: string, message: string, data?: any): void {
        const timestamp = new Date().toISOString();
        const logMessage = `[${timestamp}] [${level}] ${message}`;

        if (data) {
            console.log(logMessage, data);
        } else {
            console.log(logMessage);
        }
    }

    /**
     * 输出分割线
     */
    public separator(char: string = '-', length: number = 50): void {
        console.log(char.repeat(length));
    }

    /**
     * 输出标题
     */
    public title(title: string): void {
        this.separator('=', 60);
        console.log(`\n📋 ${title}\n`);
        this.separator('=', 60);
    }

    /**
     * 输出章节
     */
    public section(title: string): void {
        this.separator('-', 40);
        console.log(`\n🔧 ${title}\n`);
    }
}