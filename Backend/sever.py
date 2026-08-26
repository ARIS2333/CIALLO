#!/usr/bin/env python3
"""
总控脚本，用于一键启动所有Python服务
包括LLM服务、TTS服务和数据库服务

使用方法：
    chmod +x start_services.py
    ./start_services.py

或直接：
    python start_services.py
"""

import subprocess
import sys
import time
import signal
import os
import json

# clean up pycache
import pathlib
import shutil
for path in pathlib.Path(".").rglob("__pycache__"):
    shutil.rmtree(path)
    print("Deleted:", path)

# 从配置文件读取服务配置
def load_services_from_config():
    with open('service_config.json', 'r', encoding='utf-8') as f:
        config = json.load(f)
    
    services = {}
    for name, service_config in config['services'].items():
        services[name] = {
            "command": service_config["command"],
            "port": service_config["port"],
            "description": service_config["description"]
        }
    
    return services

def check_port_in_use(port):
    """检查端口是否被占用"""
    try:
        result = subprocess.run(['lsof', '-i', f':{port}'], 
                              capture_output=True, text=True)
        return result.stdout != ""
    except Exception:
        return False

def kill_processes_on_port(port):
    """杀死占用端口的进程"""
    try:
        # 先尝试优雅地终止进程
        result = subprocess.run(['lsof', '-t', '-i', f':{port}'], 
                              capture_output=True, text=True)
        if result.stdout:
            pids = result.stdout.strip().split('\n')
            for pid in pids:
                if pid:
                    try:
                        os.kill(int(pid), signal.SIGTERM)
                        print(f"已发送终止信号给占用端口 {port} 的进程 PID: {pid}")
                    except ProcessLookupError:
                        print(f"进程 PID: {pid} 已不存在")
            time.sleep(2)  # 等待进程终止
            
            # 再次检查是否还有进程占用端口，如果有则强制杀死
            result = subprocess.run(['lsof', '-t', '-i', f':{port}'], 
                                  capture_output=True, text=True)
            if result.stdout:
                pids = result.stdout.strip().split('\n')
                for pid in pids:
                    if pid:
                        try:
                            os.kill(int(pid), signal.SIGKILL)
                            print(f"已强制终止占用端口 {port} 的进程 PID: {pid}")
                        except ProcessLookupError:
                            print(f"进程 PID: {pid} 已不存在")
                time.sleep(1)  # 等待进程终止
    except Exception as e:
        print(f"无法终止端口 {port} 上的进程: {e}")

# Update service configuration if needed
SERVICES = load_services_from_config()

# Ensure the db service is properly configured
if 'db_service' in SERVICES:
    # Rename the service to be more generic since we're using TinyDB now
    pass

# 存储进程引用
processes = {}

def signal_handler(sig, frame):
    """处理退出信号"""
    print("\n正在关闭所有服务...")
    for name, process in processes.items():
        if process.poll() is None:  # 如果进程还在运行
            print(f"关闭 {name}...")
            process.terminate()
            try:
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                process.kill()
    print("所有服务已关闭")
    sys.exit(0)

def start_services():
    """启动所有服务"""
    # 注册信号处理器
    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)
    
    print("正在启动所有Python服务...")
    
    # 检查并清理占用端口的进程
    for name, config in SERVICES.items():
        port = config["port"]
        if check_port_in_use(port):
            print(f"端口 {port} 已被占用，正在清理...")
            kill_processes_on_port(port)
    
    # 等待一段时间确保端口已释放
    time.sleep(2)
    
    # 启动各个服务
    for name, config in SERVICES.items():
        print(f"启动 {config['description']} (端口: {config['port']})...")
        try:
            # 启动子进程
            process = subprocess.Popen(config["command"])
            processes[name] = process
            print(f"{config['description']} 已启动，PID: {process.pid}")
        except Exception as e:
            print(f"启动 {config['description']} 失败: {e}")
            return False
    
    print("\n所有服务已启动:")
    for name, config in SERVICES.items():
        print(f"  - {config['description']}: http://127.0.0.1:{config['port']}")
    
    print("\n按 Ctrl+C 可以停止所有服务")
    
    # 等待所有进程
    try:
        while True:
            time.sleep(1)
            # 检查是否有进程退出
            for name, process in processes.items():
                if process.poll() is not None:
                    print(f"错误: {name} 已退出，退出码: {process.returncode}")
                    return False
    except KeyboardInterrupt:
        pass
    
    return True

if __name__ == "__main__":
    success = start_services()
    if not success:
        sys.exit(1)

