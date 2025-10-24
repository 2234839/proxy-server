# Multi-IP Proxy Server

🌐 **A powerful Node.js proxy server that enables cross-domain access and VPN service tunneling without installing VPN software on your development machine.**

---

**Language Switch**: [🇨🇳 中文](README.md) | [🇺🇸 English](README.en.md)

## 🎯 Problem Solved

**Your Scenario**: You need to access services that require VPN software (such as corporate internal services), but you don't want to install VPN software on your development machine.

**Our Solution**:
1. Run the VPN software in a virtual machine
2. Deploy this proxy server in the VM
3. Access the services through simple proxy prefixes on your development machine

This way, your development machine stays clean while still accessing VPN-restricted services!

## ✨ Key Features

- 🌐 **Multi-IP Binding** - Automatically discovers and binds to all available network interfaces
- 🔄 **HTTP/HTTPS Support** - Supports both HTTP and HTTPS proxy with automatic SSL certificate bypass
- 🍪 **Smart Cookie Management** - Automatic session maintenance with persistent storage (auto-cleanup disabled)
- ⚡ **Streaming Transfer** - High-performance streaming data transfer
- 🔓 **CORS Auto-Handling** - Automatic cross-origin request processing
- 🛠️ **Management API** - Built-in cookie management and monitoring APIs
- 📦 **Binary Distribution** - Standalone executable support with Bun

## 🚀 Quick Start

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd docs/proxy-server

# Install dependencies (Bun recommended)
bun install

# or with npm
npm install
```

### Running the Server

```bash
# Development mode (with hot reload)
bun run dev

# Production mode
bun start

# or with npm
npm run dev
npm start
```

### Building Single-File Binaries

Use Bun to package the entire application into single executable files:

```bash
# Build single-file binaries for all platforms
bun run build

# Build for specific platform
bun run build:windows    # Windows (multi-ip-proxy.exe)
bun run build:linux      # Linux (multi-ip-proxy-linux)
bun run build:macos      # macOS (multi-ip-proxy-macos)

# Clean build artifacts
bun run clean
```

**Build Artifacts**:
- 📦 **Windows**: `bin/multi-ip-proxy.exe` - Single executable file, no Node.js required
- 🐧 **Linux**: `bin/multi-ip-proxy-linux` - Single executable file, no Node.js required
- 🍎 **macOS**: `bin/multi-ip-proxy-macos` - Single executable file, no Node.js required

## 📖 Usage Examples

### Basic Proxy Pattern

```bash
# HTTP Proxy
http://localhost:9900/proxy/target-host:port/api-path

# HTTPS Proxy (with SSL certificate bypass)
http://localhost:9900/https-proxy/target-host:port/api-path
```

### Real-World Example

Access internal API through proxy:

```bash
# Original URL (requires VPN on your machine)
https://internal.company.com:8443/api/users

# Through proxy (no VPN needed on development machine!)
http://localhost:9900/https-proxy/internal.company.com:8443/api/users
```

### With Authentication

```bash
curl "http://localhost:9900/https-proxy/internal.company.com:8443/api/users" \
  -H "Authorization: Bearer your-token" \
  -H "Content-Type: application/json"
```

## 🔧 Configuration

### Command Line Options

```bash
Options:
  -p, --port <number>     Server port (default: 9900)
  -h, --host <string>     Target host (default: localhost)
  -t, --target-port <number> Target port (default: 3000)
  -l, --log-level <level> Log level: info|error|debug (default: info)
  --help                  Show help
  --version               Show version
```

### Configuration File

Create `proxy-config.js`:

```javascript
const PROXY_CONFIG = {
    proxyHost: 'localhost',  // Your proxy server address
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

## 🛠️ Management APIs

### Cookie Management

**Note**: Cookie manager has auto-cleanup disabled. Cookies are persisted until manually cleared.

```bash
# List all cookies (including expired ones)
curl http://localhost:9900/proxy-cookies?action=list

# Clear all cookies
curl http://localhost:9900/proxy-cookies?action=clear

# Clean expired cookies (currently disabled)
curl http://localhost:9900/proxy-cookies?action=cleanup
```

### Server Status

Visit `http://localhost:9900/` to see:
- Server information
- Available IP addresses
- Usage examples
- Cookie management interface

## 🏗️ Architecture

```
src/
├── types/           # Type definitions
├── utils/           # Utility classes (Logger, CookieManager, etc.)
├── handlers/        # Request handlers (RouteProxy, HomePage, etc.)
├── MultiIPProxyServer.ts  # Main server class
└── index.ts         # Entry point
```

## 🌍 Use Cases

### 1. Development Without VPN
**Problem**: Your company requires VPN software to access internal services, but you don't want to install it on your main development machine.

**Solution**:
- Run VPN software in a virtual machine
- Deploy this proxy server in the VM
- Access services through proxy from your development machine

### 2. Cross-Origin API Access
**Problem**: Your frontend needs to access APIs from different domains, causing CORS issues.

**Solution**: Use this proxy to automatically handle CORS and maintain session state.

### 3. Internal Service Proxy
**Problem**: You need to access services in different network segments.

**Solution**: Deploy this proxy to bridge network segments securely.

## 🔒 Security Features

- ✅ SSL certificate validation bypass for HTTPS services
- ✅ Automatic CORS header injection
- ✅ Secure cookie handling with persistent storage (auto-cleanup disabled)
- ✅ Request header filtering
- ✅ Comprehensive error handling and logging

## 📊 Monitoring & Logging

The server provides:
- 📝 Real-time request/response logging
- 🍪 Cookie usage statistics
- 🔌 Connection status monitoring
- ❌ Error tracking and reporting

### Log Example

```
[2024-01-01T12:00:00.000Z] [INFO] 路由代理请求 - 客户端: 192.168.1.100, 方法: GET, 协议: https, 目标: https://internal.company.com:8443/api/users
[2024-01-01T12:00:01.000Z] [INFO] 代理成功 - 状态: 200, 内容类型: application/json, 目标: internal.company.com:8443
[2024-01-01T12:00:02.000Z] [INFO] 存储Cookie - 目标: internal.company.com:443, 数量: 2, 过期时间: 2024-01-01T14:00:00.000Z
```

## 🔄 Automatic Releases

This project supports GitHub Actions for automated releases and Bun single-file binary builds:

- 🚀 **Auto Trigger**: Automatic releases based on Git tags
- 📦 **Bun Single-File Packaging**: Automated standalone executable builds, no Node.js required
- 🏷️ **Multi-Platform Support**: Windows, Linux, macOS single-file binaries
- 🏷️ **Version Management**: Semantic versioning
- 📋 **Release Assets**: Automatic upload of build artifacts to GitHub Release

### Creating a Release

```bash
# Create version tag
git tag v2.0.1

# Push tag to trigger automatic release
git push origin v2.0.1
```

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙋‍♂️ Support

If you have any questions or need help:

- 🐛 Open an issue on GitHub
- 📖 Check the [Architecture](ARCHITECTURE.md) documentation
- 💡 Review the examples in the source code
- 📧 Contact the maintainers

---

**⚠️ Important Note**: This tool is designed for legitimate development and testing purposes. Ensure you have proper authorization before accessing any services through this proxy.