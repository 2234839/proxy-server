import { IncomingMessage, ServerResponse } from 'http';
import { NetworkInterface } from '../types';
import { Logger } from '../utils/Logger';

/**
 * 主页处理器 - 负责处理主页显示
 */
export class HomePageHandler {
    private logger: Logger;
    private availableIPs: NetworkInterface[];
    private port: number;

    constructor(logger: Logger, availableIPs: NetworkInterface[], port: number) {
        this.logger = logger;
        this.availableIPs = availableIPs;
        this.port = port;
    }

    /**
     * 处理主页请求
     */
    public handleHomePage(req: IncomingMessage, res: ServerResponse): void {
        const clientIP = req.socket.remoteAddress || 'unknown';
        this.logger.info(`主页访问 - 客户端: ${clientIP}`);

        const html = this.generateHomePageHTML();
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(html);
    }

    /**
     * 生成主页HTML
     */
    private generateHomePageHTML(): string {
        return `
<!DOCTYPE html>
<html>
<head>
    <title>多IP代理服务器</title>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            margin: 40px;
            background-color: #f5f7fa;
            color: #333;
        }
        .header {
            color: #2c3e50;
            border-bottom: 3px solid #3498db;
            padding-bottom: 15px;
            text-align: center;
        }
        .section {
            margin: 30px 0;
            background: white;
            padding: 25px;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .example {
            background: #f8f9fa;
            padding: 15px;
            border-left: 4px solid #3498db;
            margin: 15px 0;
            border-radius: 4px;
        }
        .url {
            font-family: 'Courier New', monospace;
            background: #e8f4f8;
            padding: 8px 12px;
            border-radius: 4px;
            display: inline-block;
            margin: 5px 0;
        }
        .note {
            background: #fff3cd;
            padding: 15px;
            border-left: 4px solid #ffc107;
            border-radius: 4px;
        }
        .success {
            background: #d4edda;
            padding: 15px;
            border-left: 4px solid #28a745;
            border-radius: 4px;
        }
        .ip-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 15px;
            margin: 20px 0;
        }
        .ip-card {
            background: #f8f9fa;
            padding: 15px;
            border-radius: 6px;
            border: 1px solid #dee2e6;
        }
        .ip-card strong {
            color: #495057;
            display: block;
            margin-bottom: 8px;
        }
        .btn {
            display: inline-block;
            padding: 8px 16px;
            background: #3498db;
            color: white;
            text-decoration: none;
            border-radius: 4px;
            margin-top: 8px;
        }
        .btn:hover {
            background: #2980b9;
        }
    </style>
</head>
<body>
    <h1 class="header">🌐 多IP绑定代理服务器</h1>

    <div class="section">
        <h2>📊 服务器信息</h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px;">
            <div><strong>监听端口:</strong> <span style="color: #27ae60;">${this.port}</span></div>
            <div><strong>可用IP地址:</strong> <span style="color: #27ae60;">${this.availableIPs.length} 个</span></div>
        </div>
    </div>

    <div class="section">
        <h2>🚀 路由代理模式</h2>
        <p>支持HTTP和HTTPS两种代理格式，自动处理跨域请求：</p>
        <div class="example">
            <h3>HTTP代理格式：</h3>
            <code>/proxy/域名:端口/路径</code>
            <h3>HTTPS代理格式：</h3>
            <code>/https-proxy/域名:端口/路径</code> (自动忽略证书错误)
        </div>

        <h3>📝 HTTP代理示例：</h3>
        <div class="example">
            <a href="/proxy/jsonplaceholder.typicode.com:80/posts" target="_blank" class="btn">
                🔄 JSONPlaceholder API
            </a>
            <p>代理到公共JSON API服务</p>
        </div>

        <div class="example">
            <a href="/proxy/httpbin.org:80/ip" target="_blank" class="btn">
                🌐 HTTPBin测试服务
            </a>
            <p>代理到HTTP测试服务，获取客户端IP</p>
        </div>

        <h3>🔒 HTTPS代理示例：</h3>
        <div class="example">
            <a href="/https-proxy/httpbin.org:443/ip" target="_blank" class="btn">
                🔒 HTTPS HTTPBin服务
            </a>
            <p>代理到HTTPS测试服务（自动忽略证书）</p>
        </div>

        <div class="example">
            <span class="url">/https-proxy/YOUR_TARGET_HOST:PORT/auth/test/loginTest?userId=test</span>
            <p>代理到内网HTTPS服务（自动忽略证书错误）</p>
        </div>
    </div>

    <div class="section">
        <h2>📋 可用IP地址</h2>
        <div class="ip-grid">
            ${this.availableIPs.map(item => `
                <div class="ip-card">
                    <strong>🖥️ ${item.interface}</strong>
                    <div class="url">${item.ip}:${this.port}</div>
                    ${item.ip !== '0.0.0.0' ? `
                        <a href="http://${item.ip}:${this.port}" target="_blank" class="btn">
                            🔗 访问此IP
                        </a>
                    ` : '<span style="color: #6c757d;">监听所有接口</span>'}
                </div>
            `).join('')}
        </div>
    </div>

    <div class="section">
        <h2>🛠️ 管理功能</h2>
        <div class="ip-grid">
            <div class="example">
                <h4>🍪 Cookie管理</h4>
                <a href="/proxy-cookies?action=list" target="_blank" class="btn">📋 查看Cookie</a>
                <a href="/proxy-cookies?action=cleanup" class="btn">🧹 清理过期</a>
                <a href="/proxy-cookies?action=clear" class="btn">🗑️ 清除全部</a>
            </div>
        </div>
    </div>

    <div class="success">
        <strong>✅ 功能特点：</strong>
        <ul>
            <li>✨ 自动跨域处理 - 无需配置CORS</li>
            <li>🍪 智能Cookie管理 - 自动维护会话状态</li>
            <li>🔒 HTTPS证书忽略 - 支持内网HTTPS服务</li>
            <li>🌐 多IP绑定 - 同时监听所有网络接口</li>
            <li>⚡ 流式传输 - 高性能数据转发</li>
        </ul>
    </div>

    <div class="note">
        <strong>💡 提示：</strong> 此代理服务器可以代理到任何HTTP/HTTPS服务。请确保你有权限访问目标服务器。对于HTTPS服务，代理会自动忽略证书验证错误。
    </div>

    <div style="text-align: center; margin-top: 40px; color: #6c757d;">
        <small>多IP代理服务器 v2.0 - 高性能跨域代理解决方案</small>
    </div>
</body>
</html>`;
    }
}