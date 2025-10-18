import { networkInterfaces } from 'os';
import { NetworkInterface } from '../types';
import { Logger } from './Logger';

/**
 * 网络接口管理器 - 负责网络接口的发现和管理
 */
export class NetworkManager {
    private logger: Logger;

    constructor(logger: Logger) {
        this.logger = logger;
    }

    /**
     * 获取所有可用的网络接口IP地址
     */
    public getAvailableIPs(): NetworkInterface[] {
        const interfaces = networkInterfaces();
        const availableIPs: NetworkInterface[] = [];

        Object.keys(interfaces).forEach(interfaceName => {
            const interfaceInfo = interfaces[interfaceName];
            if (interfaceInfo) {
                interfaceInfo.forEach(iface => {
                    // 跳过内部地址和非IPv4地址
                    if (!iface.internal && iface.family === 'IPv4') {
                        availableIPs.push({
                            interface: interfaceName,
                            ip: iface.address,
                            netmask: iface.netmask || '',
                            mac: iface.mac || ''
                        });
                    }
                });
            }
        });

        // 添加 0.0.0.0 (绑定所有IP)
        availableIPs.unshift({
            interface: 'ALL',
            ip: '0.0.0.0',
            netmask: '0.0.0.0',
            mac: '00:00:00:00:00:00'
        });

        this.logger.info(`发现 ${availableIPs.length} 个可用IP地址`);
        return availableIPs;
    }

    /**
     * 输出所有IP地址和端口信息
     */
    public logIPs(availableIPs: NetworkInterface[], port: number): void {
        this.logger.title('可访问的IP地址和端口');

        availableIPs.forEach((item, index) => {
            console.log(`${index + 1}. 接口: ${item.interface}`);
            console.log(`   IP: ${item.ip}`);
            console.log(`   端口: ${port}`);
            console.log(`   完整地址: http://${item.ip}:${port}`);
            console.log(`   MAC地址: ${item.mac}`);
            console.log(`   子网掩码: ${item.netmask}`);
            console.log('---');
        });

        this.logger.section('测试访问URL');
        availableIPs.forEach(item => {
            if (item.ip !== '0.0.0.0') {
                console.log(`http://${item.ip}:${port}`);
            }
        });

        this.logger.section('路由代理示例');
        let firstIP = '';
        availableIPs.forEach(item => {
            if (item.ip !== '0.0.0.0' && !firstIP) {
                firstIP = item.ip;
                console.log(`# 代理到Google搜索: http://${item.ip}:${port}/proxy/google.com:80/search?q=test`);
                console.log(`# 代理到API服务:   http://${item.ip}:${port}/proxy/jsonplaceholder.typicode.com:80/posts`);
            }
        });
        console.log('\n' + '='.repeat(50) + '\n');
    }

    /**
     * 生成服务器启动信息
     */
    public generateStartupInfo(availableIPs: NetworkInterface[], port: number): string[] {
        const messages: string[] = [];
        availableIPs.forEach((item, index) => {
            if (item.ip !== '0.0.0.0') {
                messages.push(`  ${index}. http://${item.ip}:${port}`);
            }
        });
        return messages;
    }
}