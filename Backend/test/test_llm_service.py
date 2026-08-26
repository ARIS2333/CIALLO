import unittest
import requests
import time
import json
import os

# 获取配置信息
with open('service_config.json', 'r') as f:
    config = json.load(f)

LLM_SERVICE_URL = config['services']['llm_service']['url']

class TestLLMService(unittest.TestCase):
    def test_chat_endpoint_exists(self):
        """测试 /chat 端点是否存在"""
        try:
            response = requests.options(LLM_SERVICE_URL)
            # OPTIONS 请求应该成功
            self.assertIn(response.status_code, [200, 405])
        except requests.exceptions.ConnectionError:
            self.skipTest("无法连接到 LLM 服务，请确保服务正在运行")

    def test_chat_functionality(self):
        """测试聊天功能"""
        # 准备测试数据
        test_content = [
            {"role": "user", "content": "你好"}
        ]
        
        try:
            # 发送POST请求
            response = requests.post(
                LLM_SERVICE_URL,
                json={
                    "content": test_content,
                    "model": "glm-4.5"
                },
                stream=True,
                timeout=30
            )
            
            # 检查状态码
            self.assertEqual(response.status_code, 200)
            
            # 检查是否返回了内容
            content_received = False
            for chunk in response.iter_content(chunk_size=1024):
                if chunk:
                    content_received = True
                    print(chunk.decode('utf-8'))    
                    # break
            
            self.assertTrue(content_received, "应该返回聊天内容")
            
        except requests.exceptions.ConnectionError:
            self.skipTest("无法连接到 LLM 服务，请确保服务正在运行")
        except requests.exceptions.Timeout:
            self.fail("请求超时，服务可能未正确响应")

if __name__ == '__main__':
    unittest.main()