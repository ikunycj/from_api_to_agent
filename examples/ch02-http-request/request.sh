#!/usr/bin/env bash
set -eu

: "${OPENAI_BASE_URL:?请设置含 /v1 的服务基址}"
: "${OPENAI_MODEL:?请设置模型名}"
: "${OPENAI_API_KEY:?请设置服务密钥}"

base="${OPENAI_BASE_URL%/}"
if [[ "$base" != https://* && ! "$base" =~ ^http://(localhost|127[.]0[.]0[.]1|\[::1\])(:[0-9]+)?/v1$ ]]; then
  echo '请使用可信的 HTTPS 服务地址，只有本机回环地址可使用 HTTP。' >&2
  exit 1
fi

question="${1:-请推荐三个搜索词，帮助我查找从大模型 API 开始教人构建 Agent 的开源课程。}"
# curl 8.3+ 在进程内读取密钥，并将模型名和问题转义为 JSON 字符串。
curl --disable --globoff --silent --show-error --include --fail-with-body --max-time 60 \
  --variable %OPENAI_API_KEY --variable %OPENAI_MODEL --variable "question=$question" \
  --expand-header 'Authorization: Bearer {{OPENAI_API_KEY}}' \
  --header 'Content-Type: application/json' \
  --expand-data '{
    "model": "{{OPENAI_MODEL:json}}",
    "messages": [{"role": "user", "content": "{{question:json}}"}]
  }' \
  --url "$base/chat/completions"
