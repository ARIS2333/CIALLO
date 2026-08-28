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
import socket

# Windows 控制台默认是 GBK/cp1252，直接 print 中文会 UnicodeEncodeError，这里强制 UTF-8
for _stream in (sys.stdout, sys.stderr):
    try:
        _stream.reconfigure(encoding="utf-8")
    except (AttributeError, ValueError):
        pass

IS_WINDOWS = os.name == "nt"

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
    """检查端口是否被占用（跨平台，直接尝试连接）"""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.settimeout(0.5)
        return sock.connect_ex(("127.0.0.1", port)) == 0

def _pids_on_port(port):
    """返回占用指定端口的 PID 列表（跨平台）"""
    pids = set()
    try:
        if IS_WINDOWS:
            result = subprocess.run(['netstat', '-ano', '-p', 'TCP'],
                                    capture_output=True, text=True)
            for line in result.stdout.splitlines():
                parts = line.split()
                if len(parts) >= 5 and parts[0].upper() == 'TCP' \
                        and parts[1].endswith(f':{port}') and parts[3] == 'LISTENING':
                    pids.add(parts[4])
        else:
            result = subprocess.run(['lsof', '-t', '-i', f':{port}'],
                                    capture_output=True, text=True)
            pids.update(p for p in result.stdout.strip().split('\n') if p)
    except Exception as e:
        print(f"查询端口 {port} 占用进程失败: {e}")
    return [p for p in pids if p and p != '0']

def kill_processes_on_port(port):
    """杀死占用端口的进程（跨平台）"""
    for pid in _pids_on_port(port):
        try:
            if IS_WINDOWS:
                subprocess.run(['taskkill', '/F', '/PID', pid],
                               capture_output=True, text=True)
            else:
                os.kill(int(pid), signal.SIGTERM)
            print(f"已终止占用端口 {port} 的进程 PID: {pid}")
        except (ProcessLookupError, ValueError):
            print(f"进程 PID: {pid} 已不存在")
        except Exception as e:
            print(f"无法终止 PID {pid}: {e}")
    time.sleep(2)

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
            # 启动子进程；把裸 "uvicorn" 换成 "<当前解释器> -m uvicorn"，
            # 这样即使没有 activate venv 也能用到 venv 里的 uvicorn
            command = list(config["command"])
            if command and command[0] == "uvicorn":
                command = [sys.executable, "-m", "uvicorn", *command[1:]]
            process = subprocess.Popen(command)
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

