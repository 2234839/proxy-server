#!/usr/bin/env bun

/**
 * 多IP绑定代理服务器 - CLI入口文件 (TypeScript版本)
 * 适用于Bun打包成二进制文件
 */

import { MultiIPProxyServer } from './MultiIPProxyServer.js';

/**
 * 命令行选项接口
 */
interface CLIOptions {
    port: number;
    targetHost: string;
    targetPort: number;
    logLevel: string;
    help: boolean;
    version: boolean;
}

/**
 * 解析命令行参数
 */
function parseArgs(): CLIOptions {
    const args = process.argv.slice(2);
    const options: CLIOptions = {
        port: 9900,
        targetHost: 'localhost',
        targetPort: 3000,
        logLevel: 'info',
        help: false,
        version: false
    };

    for (let i = 0; i < args.length; i++) {
        const arg = args[i];

        switch (arg) {
            case '-p':
            case '--port':
                options.port = parseInt(args[++i]) || 9900;
                break;
            case '-h':
            case '--host':
                options.targetHost = args[++i] || 'localhost';
                break;
            case '-t':
            case '--target-port':
                options.targetPort = parseInt(args[++i]) || 3000;
                break;
            case '-l':
            case '--log-level':
                options.logLevel = args[++i] || 'info';
                break;
            case '--help':
            case '-H':
                options.help = true;
                break;
            case '--version':
            case '-v':
                options.version = true;
                break;
            default:
                // 如果是数字，当作端口处理
                if (/^\d+$/.test(arg) && !(options as any).portSpecified) {
                    options.port = parseInt(arg);
                    (options as any).portSpecified = true;
                } else if (!(options as any).targetHostSpecified && !/^-/.test(arg)) {
                    options.targetHost = arg;
                    (options as any).targetHostSpecified = true;
                } else if (/^\d+$/.test(arg) && !(options as any).targetPortSpecified) {
                    options.targetPort = parseInt(arg);
                    (options as any).targetPortSpecified = true;
                }
        }
    }

    return options;
}

/**
 * 显示帮助信息
 */
function showHelp(): void {
    console.log(`
多IP绑定代理服务器 v1.0.0

用法:
  multi-ip-proxy [选项] [端口] [目标主机] [目标端口]
  multi-ip-proxy [选项]

选项:
  -p, --port <端口>          代理服务器监听端口 (默认: 9900)
  -h, --host <主机>          目标服务器主机地址 (默认: localhost)
  -t, --target-port <端口>   目标服务器端口 (默认: 3000)
  -l, --log-level <级别>     日志级别: info, error, debug (默认: info)
  -H, --help                 显示此帮助信息
  -v, --version              显示版本信息

示例:
  multi-ip-proxy                           # 使用默认配置
  multi-ip-proxy 9900 localhost 3000       # 指定端口和目标
  multi-ip-proxy -p 8888 -h example.com    # 使用选项参数
  multi-ip-proxy --port 9999 --log-level debug  # 调试模式

功能特性:
  🔍 自动发现所有网络接口IP地址
  🌐 在所有IP地址上同时启动代理服务
  📊 输出详细的IP和端口访问信息
  🔄 支持HTTP和HTTPS流量代理
  📝 记录所有客户端访问和代理请求
  🎯 路由代理模式 - 通过/proxy/域名:端口/路径代理任意服务
  📱 Web管理界面 - 访问根路径查看使用说明

路由代理示例:
  /proxy/google.com:80/search?q=test
  /proxy/jsonplaceholder.typicode.com:80/posts
  /proxy/192.168.1.100:3000/api/users

更多信息请访问: https://github.com/your-repo/multi-ip-proxy
`);
}

/**
 * 显示版本信息
 */
function showVersion(): void {
    console.log('多IP绑定代理服务器 v1.0.0');
    console.log('Built with Bun & TypeScript');
}

/**
 * 启动代理服务器
 */
async function startServer(options: CLIOptions): Promise<void> {
    try {
        const proxy = new MultiIPProxyServer({
            port: options.port,
            targetHost: options.targetHost,
            targetPort: options.targetPort,
            logLevel: options.logLevel as any
        });

        // 设置优雅关闭
        const shutdown = async (): Promise<void> => {
            console.log('\n🛑 正在关闭代理服务器...');
            await proxy.stopAll();
            console.log('✅ 代理服务器已关闭');
            process.exit(0);
        };

        process.on('SIGINT', shutdown);
        process.on('SIGTERM', shutdown);

        // 启动服务器
        const successCount = await proxy.startAll();

        if (successCount > 0) {
            console.log(`\n🚀 代理服务器启动成功！`);
            console.log(`📊 成功绑定 ${successCount} 个IP地址`);
            console.log(`🎯 目标服务器: ${options.targetHost}:${options.targetPort}`);
            console.log(`📝 日志级别: ${options.logLevel}`);
            console.log('\n按 Ctrl+C 停止服务器\n');
        } else {
            console.error('❌ 代理服务器启动失败');
            process.exit(1);
        }

    } catch (error) {
        console.error('❌ 启动失败:', (error as Error).message);
        process.exit(1);
    }
}

/**
 * 主函数
 */
async function main(): Promise<void> {
    const options = parseArgs();

    if (options.help) {
        showHelp();
        return;
    }

    if (options.version) {
        showVersion();
        return;
    }

    // 验证端口参数
    if (options.port < 1 || options.port > 65535) {
        console.error('❌ 错误: 端口必须在 1-65535 范围内');
        process.exit(1);
    }

    if (options.targetPort < 1 || options.targetPort > 65535) {
        console.error('❌ 错误: 目标端口必须在 1-65535 范围内');
        process.exit(1);
    }

    // 验证日志级别
    const validLogLevels = ['info', 'error', 'debug'];
    if (!validLogLevels.includes(options.logLevel)) {
        console.error(`❌ 错误: 无效的日志级别 "${options.logLevel}"`);
        console.error(`有效级别: ${validLogLevels.join(', ')}`);
        process.exit(1);
    }

    await startServer(options);
}

// 运行主函数
if (import.meta.main) {
    main().catch(error => {
        console.error('❌ 未处理的错误:', error);
        process.exit(1);
    });
}