# 多IP代理服务器架构文档

## 项目结构

```
src/
├── types/                    # 类型定义
│   └── index.ts             # 所有接口和类型定义
├── utils/                    # 工具类
│   ├── CookieManager.ts     # Cookie管理器
│   ├── Logger.ts            # 日志管理器
│   ├── UrlParser.ts         # URL解析器
│   ├── NetworkManager.ts    # 网络接口管理器
│   └── HeaderProcessor.ts   # HTTP头部处理器
├── handlers/                 # 请求处理器
│   ├── RouteProxyHandler.ts # 路由代理处理器
│   ├── HomePageHandler.ts   # 主页处理器
│   └── CookieApiHandler.ts  # Cookie API处理器
├── MultiIPProxyServer.ts    # 主代理服务器类
├── index.ts                 # 统一导出入口
├── cli.ts                   # CLI入口
└── multi-ip-proxy.ts        # 原始文件（保留）
```

## 架构设计

### 分层架构

1. **表示层 (Handlers)**
   - 处理HTTP请求和响应
   - 负责具体的业务逻辑处理
   - 与底层服务解耦

2. **业务逻辑层 (Utils)**
   - Cookie管理、日志记录、URL解析等
   - 提供可复用的工具功能
   - 单一职责原则

3. **数据层 (Types)**
   - 定义所有数据结构和接口
   - 类型安全保障
   - 统一的类型定义

4. **控制层 (MultiIPProxyServer)**
   - 协调各个组件
   - 管理服务器生命周期
   - 统一的入口点

### 核心组件

#### 1. MultiIPProxyServer (主控制器)
- 负责服务器的启动和停止
- 协调各个处理器
- 管理网络接口和连接

#### 2. RouteProxyHandler (路由代理处理器)
- 处理HTTP/HTTPS路由代理请求
- 流式数据传输
- 错误处理和响应管理

#### 3. CookieManager (Cookie管理器)
- 单例模式，全局Cookie存储
- Cookie持久保存（禁用自动过期清理）
- 跨请求会话保持
- 支持手动清理管理

#### 4. HeaderProcessor (头部处理器)
- 请求头和响应头的处理
- CORS头部自动添加
- 安全头部过滤

#### 5. Logger (日志管理器)
- 统一的日志格式
- 多级别日志支持
- 美化的输出格式

## 设计原则

### 1. 单一职责原则 (SRP)
每个类只负责一个功能：
- CookieManager只管理Cookie
- Logger只处理日志
- UrlParser只解析URL

### 2. 开闭原则 (OCP)
对扩展开放，对修改关闭：
- 新增处理器不需要修改现有代码
- 工具类可以独立扩展

### 3. 依赖倒置原则 (DIP)
高层模块不依赖低层模块：
- MultiIPProxyServer依赖抽象接口
- 通过构造函数注入依赖

### 4. 单例模式
CookieManager使用单例模式：
- 全局唯一的Cookie存储
- 线程安全的数据访问

## 数据流

```
HTTP请求 → MultiIPProxyServer → Handler → Utils → 响应
    ↓
类型检查 → 日志记录 → Cookie管理 → 头部处理 → 流式传输
```

## 扩展性

### 添加新的处理器
1. 在handlers目录创建新处理器
2. 实现统一的处理接口
3. 在主控制器中注册

### 添加新的工具类
1. 在utils目录创建新工具类
2. 实现具体功能
3. 导出供其他模块使用

### 修改类型定义
1. 在types/index.ts中添加新类型
2. 更新相关接口
3. 保持向后兼容

## 优势

1. **可维护性**: 代码结构清晰，职责分明
2. **可扩展性**: 易于添加新功能
3. **可测试性**: 每个组件可独立测试
4. **可读性**: 代码组织良好，易于理解
5. **类型安全**: TypeScript提供完整类型检查

## 使用示例

```typescript
import { MultiIPProxyServer, Logger } from './index';

// 创建服务器实例
const server = new MultiIPProxyServer({
    port: 9900,
    logLevel: 'info'
});

// 启动服务器
await server.startAll();
```

## 部署建议

1. 使用TypeScript编译器生成JavaScript
2. 通过process.pm或Docker进行进程管理
3. 配置日志轮转避免日志文件过大
4. 根据需要手动清理Cookie数据（已禁用自动清理）