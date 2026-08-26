import unittest
import requests
import json
import time

# 获取配置信息
with open('service_config.json', 'r') as f:
    config = json.load(f)

TTS_SERVICE_URL = config['services']['tts_service']['url']
TTS_COMPLETE_URL = config['services']['tts_service']['complete_url']
TTS_BASE_URL = "http://127.0.0.1:8001"
TTS_MUTE_URL = f"{TTS_BASE_URL}/mute"
TTS_UNMUTE_URL = f"{TTS_BASE_URL}/unmute"
TTS_STATUS_URL = f"{TTS_BASE_URL}/status"
TTS_RESET_URL = f"{TTS_BASE_URL}/reset"

class TestTTSService(unittest.TestCase):
    def test_speak_endpoint_exists(self):
        """测试 /speak 端点是否存在"""
        try:
            response = requests.options(TTS_SERVICE_URL)
            self.assertIn(response.status_code, [200, 405])
        except requests.exceptions.ConnectionError:
            self.skipTest("无法连接到 TTS 服务，请确保服务正在运行")

    def test_complete_endpoint_exists(self):
        """测试 /complete 端点是否存在"""
        try:
            response = requests.options(TTS_COMPLETE_URL)
            self.assertIn(response.status_code, [200, 405])
        except requests.exceptions.ConnectionError:
            self.skipTest("无法连接到 TTS 服务，请确保服务正在运行")

    def test_mute_endpoint_exists(self):
        """测试 /mute 端点是否存在"""
        try:
            response = requests.options(TTS_MUTE_URL)
            self.assertIn(response.status_code, [200, 405])
        except requests.exceptions.ConnectionError:
            self.skipTest("无法连接到 TTS 服务，请确保服务正在运行")

    def test_unmute_endpoint_exists(self):
        """测试 /unmute 端点是否存在"""
        try:
            response = requests.options(TTS_UNMUTE_URL)
            self.assertIn(response.status_code, [200, 405])
        except requests.exceptions.ConnectionError:
            self.skipTest("无法连接到 TTS 服务，请确保服务正在运行")

    def test_status_endpoint_exists(self):
        """测试 /status 端点是否存在"""
        try:
            response = requests.options(TTS_STATUS_URL)
            self.assertIn(response.status_code, [200, 405])
        except requests.exceptions.ConnectionError:
            self.skipTest("无法连接到 TTS 服务，请确保服务正在运行")

    def test_reset_endpoint_exists(self):
        """测试 /reset 端点是否存在"""
        try:
            response = requests.options(TTS_RESET_URL)
            self.assertIn(response.status_code, [200, 405])
        except requests.exceptions.ConnectionError:
            self.skipTest("无法连接到 TTS 服务，请确保服务正在运行")

    def test_speak_functionality(self):
        """测试语音合成功能"""
        test_data = [
                    "床前明月光，",
                    "疑是地上霜。",
                    "举头望明月，",
                    "低头思故乡。"
                ]

        try:
            response = requests.post(
                TTS_SERVICE_URL,
                json={"data": test_data},
                timeout=30
            )
            
            # 检查状态码
            self.assertEqual(response.status_code, 200)
            
            # 解析响应
            result = response.json()
            
            # 检查返回的数据结构
            self.assertIn("message", result)
            self.assertEqual(result["message"], "success")
            
        except requests.exceptions.ConnectionError:
            self.skipTest("无法连接到 TTS 服务，请确保服务正在运行")
        except requests.exceptions.Timeout:
            self.fail("请求超时，服务可能未正确响应")

    def test_mute_functionality(self):
        """测试静音功能"""
        try:
            response = requests.post(TTS_MUTE_URL, timeout=10)
            
            # 检查状态码
            self.assertEqual(response.status_code, 200)
            
            # 解析响应
            result = response.json()
            
            # 检查返回的数据结构
            self.assertIn("message", result)
            self.assertEqual(result["message"], "Player muted successfully")
            
        except requests.exceptions.ConnectionError:
            self.skipTest("无法连接到 TTS 服务，请确保服务正在运行")
        except requests.exceptions.Timeout:
            self.fail("请求超时，服务可能未正确响应")

    def test_unmute_functionality(self):
        """测试取消静音功能"""
        try:
            response = requests.post(TTS_UNMUTE_URL, timeout=10)
            
            # 检查状态码
            self.assertEqual(response.status_code, 200)
            
            # 解析响应
            result = response.json()
            
            # 检查返回的数据结构
            self.assertIn("message", result)
            self.assertEqual(result["message"], "Player unmuted successfully")
            
        except requests.exceptions.ConnectionError:
            self.skipTest("无法连接到 TTS 服务，请确保服务正在运行")
        except requests.exceptions.Timeout:
            self.fail("请求超时，服务可能未正确响应")

    def test_status_functionality(self):
        """测试状态查询功能"""
        try:
            response = requests.get(TTS_STATUS_URL, timeout=10)
            
            # 检查状态码
            self.assertEqual(response.status_code, 200)
            
            # 解析响应
            result = response.json()
            
            # 检查返回的数据结构
            self.assertIn("muted", result)
            self.assertIn("synthesizer_active", result)
            self.assertIsInstance(result["muted"], bool)
            self.assertIsInstance(result["synthesizer_active"], bool)
            
        except requests.exceptions.ConnectionError:
            self.skipTest("无法连接到 TTS 服务，请确保服务正在运行")
        except requests.exceptions.Timeout:
            self.fail("请求超时，服务可能未正确响应")

    def test_reset_functionality(self):
        """测试重置连接功能"""
        try:
            response = requests.post(TTS_RESET_URL, timeout=10)
            
            # 检查状态码
            self.assertEqual(response.status_code, 200)
            
            # 解析响应
            result = response.json()
            
            # 检查返回的数据结构
            self.assertIn("message", result)
            self.assertEqual(result["message"], "Connection reset successfully")
            
        except requests.exceptions.ConnectionError:
            self.skipTest("无法连接到 TTS 服务，请确保服务正在运行")
        except requests.exceptions.Timeout:
            self.fail("请求超时，服务可能未正确响应")

    def test_complete_functionality(self):
        """测试完成语音合成的功能"""
        try:
            response = requests.post(TTS_COMPLETE_URL, timeout=10)
            
            # 检查状态码
            self.assertEqual(response.status_code, 200)
            
            # 解析响应
            result = response.json()
            
            # 检查返回的数据结构
            self.assertIn("message", result)
            self.assertEqual(result["message"], "completed")
            
        except requests.exceptions.ConnectionError:
            self.skipTest("无法连接到 TTS 服务，请确保服务正在运行")
        except requests.exceptions.Timeout:
            self.fail("请求超时，服务可能未正确响应")

if __name__ == '__main__':
    unittest.main()