# 多IP代理服务器

🌐 **强大的Node.js代理服务器，实现跨域访问和VPN服务隧道，无需在开发机上安装VPN软件。**

---

**语言切换**：[🇨🇳 中文](README.md) | [🇺🇸 English](README.en.md)

## 🎯 解决的问题

**您的场景**：需要访问需要VPN软件的服务（如企业内部服务），但不想在开发机上安装VPN软件。

**我们的解决方案**：
1. 在虚拟机中运行VPN软件
2. 在虚拟机中部署此代理服务器
3. 在开发机上通过简单的代理前缀访问服务

这样，您的开发机保持干净，同时还能访问需要VPN的服务！

## ✨ 核心特性

- 🌐 **多IP绑定** - 自动发现并绑定所有可用网络接口
- 🔄 **HTTP/HTTPS支持** - 支持HTTP和HTTPS代理，自动绕过SSL证书验证
- 🍪 **智能Cookie管理** - 自动会话维护，Cookie持久保存（禁用自动清理）
- ⚡ **流式传输** - 高性能流式数据传输
- 🔓 **自动CORS处理** - 自动跨域请求处理
- 🛠️ **管理API** - 内置Cookie管理和监控API
- 📦 **二进制分发** - 支持Bun打包的独立可执行文件

## 🚀 快速开始

### 安装

```bash
# 克隆仓库
git clone <repository-url>
# 安装依赖（推荐使用Bun）
bun install

# 或使用npm
npm install
```

### 运行服务器

```bash
# 开发模式（支持热重载）
bun run dev

# 生产模式
bun start

# 或使用npm
npm run dev
npm start
```

### 构建单文件二进制

使用Bun将整个应用打包为单个可执行文件：

```bash
# 构建所有平台的单文件二进制
bun run build

# 构建特定平台
bun run build:windows    # Windows (multi-ip-proxy.exe)
bun run build:linux      # Linux (multi-ip-proxy-linux)
bun run build:macos      # macOS (multi-ip-proxy-macos)

# 清理构建产物
bun run clean
```

**构建产物说明**：
- 📦 **Windows**: `bin/multi-ip-proxy.exe` - 单个可执行文件，无需Node.js环境
- 🐧 **Linux**: `bin/multi-ip-proxy-linux` - 单个可执行文件，无需Node.js环境
- 🍎 **macOS**: `bin/multi-ip-proxy-macos` - 单个可执行文件，无需Node.js环境

## 📖 使用示例

### 基本代理模式

```bash
# HTTP代理
http://localhost:9900/proxy/目标主机:端口/接口路径

# HTTPS代理（自动绕过SSL证书验证）
http://localhost:9900/https-proxy/目标主机:端口/接口路径
```

### 实际应用示例

通过代理访问内部API：

```bash
# 原始URL（需要在您的机器上安装VPN）
https://internal.company.com:8443/api/users

# 通过代理访问（开发机上无需VPN！）
http://localhost:9900/https-proxy/internal.company.com:8443/api/users
```

### 带认证的请求

```bash
curl "http://localhost:9900/https-proxy/internal.company.com:8443/api/users" \
  -H "Authorization: Bearer your-token" \
  -H "Content-Type: application/json"
```

## 🔧 配置选项

### 命令行参数

```bash
选项:
  -p, --port <number>     服务器端口（默认：9900）
  -h, --host <string>     目标主机（默认：localhost）
  -t, --target-port <number> 目标端口（默认：3000）
  -l, --log-level <level> 日志级别：info|error|debug（默认：info）
  --help                  显示帮助
  --version               显示版本
```

### 配置文件

创建 `proxy-config.js`：

```javascript
const PROXY_CONFIG = {
    proxyHost: 'localhost',  // 您的代理服务器地址
    proxyPort: 9900,

    apiMappings: [
        {
            proxyPath: '/api/v1/users',
            targetHost: 'internal-api.company.com',
            targetPort: 443,
            targetPath: '/api/v1/users'
        }
    ]
};
```

## 🛠️ 管理API

### Cookie管理

**注意**：Cookie管理器已禁用自动清理功能，Cookie将持久保存直到手动清除。

```bash
# 列出所有Cookie（包括过期的Cookie）
curl http://localhost:9900/proxy-cookies?action=list

# 清除所有Cookie
curl http://localhost:9900/proxy-cookies?action=clear

# 清理过期Cookie（当前已禁用自动清理）
curl http://localhost:9900/proxy-cookies?action=cleanup
```

### 服务器状态

访问 `http://localhost:9900/` 查看：
- 服务器信息
- 可用IP地址
- 使用示例
- Cookie管理界面

## 🏗️ 架构设计

```
src/
├── types/           # 类型定义
├── utils/           # 工具类（Logger、CookieManager等）
├── handlers/        # 请求处理器（RouteProxy、HomePage等）
├── MultiIPProxyServer.ts  # 主服务器类
└── index.ts         # 入口文件
```

## 🌍 使用场景

### 1. 无需VPN的开发环境
**问题**：公司要求安装VPN软件访问内部服务，但您不想在主开发机上安装。

**解决方案**：
- 在虚拟机中运行VPN软件
- 在虚拟机中部署此代理服务器
- 从开发机通过代理访问服务

### 2. 跨域API访问
**问题**：前端需要访问不同域名的API，导致CORS问题。

**解决方案**：使用此代理自动处理CORS并维护会话状态。

### 3. 内网服务代理
**问题**：需要访问不同网段的内部服务。

**解决方案**：部署此代理安全地桥接网段。

## 🔒 安全特性

- ✅ HTTPS服务SSL证书验证绕过
- ✅ 自动CORS头部注入
- ✅ 安全的Cookie处理，持久保存（禁用自动过期清理）
- ✅ 请求头过滤
- ✅ 全面的错误处理和日志记录

## 📊 监控与日志

服务器提供：
- 📝 实时请求/响应日志
- 🍪 Cookie使用统计
- 🔌 连接状态监控
- ❌ 错误跟踪和报告

### 日志示例

```
[2024-01-01T12:00:00.000Z] [INFO] 路由代理请求 - 客户端: 192.168.1.100, 方法: GET, 协议: https, 目标: https://internal.company.com:8443/api/users
[2024-01-01T12:00:01.000Z] [INFO] 代理成功 - 状态: 200, 内容类型: application/json, 目标: internal.company.com:8443
[2024-01-01T12:00:02.000Z] [INFO] 存储Cookie - 目标: internal.company.com:443, 数量: 2, 过期时间: 2024-01-01T14:00:00.000Z
```

## 🔄 自动发版

本项目支持GitHub Actions自动发版和Bun单文件二进制构建：

- 🚀 **自动触发**：基于Git标签创建自动发版
- 📦 **Bun单文件打包**：自动构建独立的可执行文件，无需Node.js环境
- 🏷️ **多平台支持**：Windows、Linux、macOS单文件二进制
- 🏷️ **版本管理**：语义化版本控制
- 📋 **Release Assets**：自动上传构建产物到GitHub Release

### 创建发版

```bash
# 创建带版本号的标签
git tag v2.0.1

# 推送标签触发自动发版
git push origin v2.0.1
```

## 🤝 贡献指南

1. Fork此仓库
2. 创建您的功能分支（`git checkout -b feature/amazing-feature`）
3. 提交您的更改（`git commit -m 'Add amazing feature'`）
4. 推送到分支（`git push origin feature/amazing-feature`）
5. 打开Pull Request

## 📄 许可证

本项目基于MIT许可证 - 详见 [LICENSE](LICENSE) 文件。

## 🙋‍♂️ 获取帮助

如有任何问题或需要帮助：

- 🐛 在GitHub上提交issue
- 📖 查看 [架构文档](ARCHITECTURE.md)
- 💡 查看源代码中的示例
- 📧 联系维护者

---

**⚠️ 重要提示**：此工具设计用于合法的开发和测试目的。在通过此代理访问任何服务之前，请确保您拥有适当的授权。