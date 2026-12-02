#!/usr/bin/env sh
cd "$(dirname "$0")"
export WEBKIT_DISABLE_DMABUF_RENDERER=1
ARCH=$(uname -m)
BIN=./sprint-de-fogo-linux_x64
[ "$ARCH" = aarch64 ] && BIN=./sprint-de-fogo-linux_arm64
[ "$ARCH" = armv7l ] && BIN=./sprint-de-fogo-linux_armhf
chmod +x "$BIN" 2>/dev/null || true
if ldconfig -p 2>/dev/null | grep -q 'libwebkit2gtk-4.[01]'; then
  exec "$BIN" "$@"
fi
for b in google-chrome google-chrome-stable chromium chromium-browser microsoft-edge brave-browser; do
  if command -v "$b" >/dev/null 2>&1; then
    exec "$BIN" --mode=chrome "$@"
  fi
done
if command -v xdg-open >/dev/null 2>&1; then
  exec "$BIN" --mode=browser "$@"
fi
echo "Erro: WebKitGTK (libwebkit2gtk-4.1-0) e navegador Linux nao encontrados."
echo "Instale com: sudo apt update && sudo apt install -y libwebkit2gtk-4.1-0"
exit 1
