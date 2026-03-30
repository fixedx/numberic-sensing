#!/bin/bash
# 微信回调测试脚本

echo "======================================"
echo "测试微信回调接口"
echo "======================================"
echo ""

# 测试数据（模拟微信回调格式）
read -r -d '' CALLBACK_DATA << 'EOF'
{
  "id": "test-callback-id-123",
  "create_time": "2026-01-03T15:30:00+08:00",
  "event_type": "FUND_TRANSFER.SUCCESS",
  "resource_type": "encrypt-resource",
  "resource": {
    "algorithm": "AEAD_AES_256_GCM",
    "ciphertext": "test-encrypted-data",
    "nonce": "test-nonce-123",
    "associated_data": "transfer"
  },
  "summary": "转账成功"
}
EOF

echo "📦 发送回调请求到: http://localhost:3000/api/withdraw/callback/wechat"
echo ""
echo "请求体:"
echo "$CALLBACK_DATA" | jq .
echo ""
echo "响应:"
echo ""

curl -X POST http://localhost:3000/api/withdraw/callback/wechat \
  -H 'Content-Type: application/json' \
  -H 'Wechatpay-Signature: test-signature-for-debugging' \
  -H 'Wechatpay-Timestamp: 1704268200' \
  -H 'Wechatpay-Nonce: test-nonce-123' \
  -H 'Wechatpay-Serial: test-serial-no' \
  -d "$CALLBACK_DATA" \
  -v

echo ""
echo ""
echo "======================================"
echo "提示：查看终端日志中的详细回调处理信息"
echo "======================================"
