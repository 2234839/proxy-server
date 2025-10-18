# 多阶段构建 - 构建阶段
FROM oven/bun:latest AS builder

WORKDIR /app

# 复制依赖文件
COPY package.json bun.lockb* ./
COPY tsconfig.json ./

# 安装依赖
RUN bun install --frozen-lockfile

# 复制源代码
COPY src/ ./src/

# 构建应用
RUN bun run compile

# 生产阶段
FROM node:18-alpine AS production

# 安装必要的系统依赖
RUN apk add --no-cache \
    ca-certificates \
    tzdata \
    && update-ca-certificates

# 设置时区
ENV TZ=Asia/Shanghai

# 创建非root用户
RUN addgroup -g 1001 -S nodejs && \
    adduser -S proxyserver -u 1001

WORKDIR /app

# 从构建阶段复制构建产物
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package.json ./

# 创建日志目录
RUN mkdir -p /app/logs && \
    chown -R proxyserver:nodejs /app

# 切换到非root用户
USER proxyserver

# 暴露端口
EXPOSE 9900

# 设置环境变量
ENV NODE_ENV=production
ENV PORT=9900

# 健康检查
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD node -e "require('http').get('http://localhost:9900/', (res) => { process.exit(res.statusCode === 200 ? 0 : 1) })"

# 启动命令
CMD ["node", "dist/index.js"]