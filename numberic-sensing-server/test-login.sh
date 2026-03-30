#!/bin/bash
echo "测试登录接口..."
echo ""
echo "请求体："
echo '{"code":"test123"}'
echo ""
echo "响应："
curl -X POST http://localhost:3000/api/auth/wechat-login \
  -H 'Content-Type: application/json' \
  -d '{"code":"test123"}' \
  2>/dev/null | jq .
