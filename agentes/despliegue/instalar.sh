#!/usr/bin/env bash
# Instala o actualiza los agentes de Montlac en un VPS con Ubuntu 24.04 o posterior.
#   bash instalar.sh agentes.montlac.com
# Se puede repetir sin riesgo: no toca las claves ni los datos ya guardados.
set -euo pipefail
export HOME="${HOME:-/root}" DEBIAN_FRONTEND=noninteractive

DOMINIO="${1:?Uso: instalar.sh dominio, por ejemplo agentes.montlac.com}"
RAMA="${RAMA:-claude/gifted-meitner-vzuo05}"
REPO="${REPO:-https://github.com/SRMJL8823/Montlac.git}"
CODIGO=/opt/montlac; APP=$CODIGO/agentes; DATOS=/var/lib/montlac; ENTORNO=$DATOS/.env

[ "$(id -u)" = 0 ] || { echo "Ejecútalo como root."; exit 1; }
[[ "$DOMINIO" =~ ^[a-z0-9.-]+\.[a-z]{2,}$ ]] || { echo "Dominio no válido: $DOMINIO"; exit 1; }

echo "== Programas del sistema"
apt-get -o DPkg::Lock::Timeout=600 update -q
apt-get -o DPkg::Lock::Timeout=600 install -yq ca-certificates curl git xz-utils ufw caddy nano

echo "== Node.js 22"
if ! /opt/node/bin/node -e 'process.exit(+(process.versions.node.split(".").slice(0,2).join(".") < 22.13))' 2>/dev/null; then
  case "$(uname -m)" in x86_64) A=x64;; aarch64) A=arm64;; *) echo "Procesador no soportado"; exit 1;; esac
  T=$(mktemp -d); U=https://nodejs.org/dist/latest-v22.x
  curl -fsSL "$U/SHASUMS256.txt" -o "$T/sumas"
  F=$(grep -oE "node-v[0-9.]+-linux-$A\.tar\.xz" "$T/sumas" | head -1)
  curl -fsSL "$U/$F" -o "$T/$F"
  (cd "$T" && grep " $F\$" sumas | sha256sum -c -)
  rm -rf /opt/node; mkdir -p /opt/node; tar -xJf "$T/$F" -C /opt/node --strip-components=1; rm -rf "$T"
fi
export PATH=/opt/node/bin:$PATH

echo "== Código"
if [ -d "$CODIGO/.git" ]; then git -C "$CODIGO" fetch -q --depth 1 origin "$RAMA" && git -C "$CODIGO" checkout -qf FETCH_HEAD
else git clone -q --depth 1 -b "$RAMA" "$REPO" "$CODIGO"; fi
(cd "$APP" && npm ci --omit=dev --no-audit --no-fund --loglevel=error)

echo "== Datos y configuración"
id montlac >/dev/null 2>&1 || useradd --system --home-dir "$DATOS" --shell /usr/sbin/nologin montlac
install -d -m 750 -o montlac -g montlac "$DATOS" "$DATOS/copias"
[ -f "$DATOS/conocimiento.md" ] || install -m 640 -o montlac -g montlac "$APP/conocimiento.md" "$DATOS/conocimiento.md"
if [ ! -f "$ENTORNO" ]; then
  CLAVE=$(head -c 256 /dev/urandom | base64 | tr -dc 'a-zA-Z0-9' | cut -c1-24)
  VERIF=$(head -c 256 /dev/urandom | base64 | tr -dc 'a-zA-Z0-9' | cut -c1-32)
  (umask 077; cat > "$ENTORNO" <<X
PANEL_USUARIO='montlac'
PANEL_CLAVE='$CLAVE'
META_VERIFY_TOKEN='$VERIF'
X
  )
fi
fijar() { sed -i "/^$1=/d" "$ENTORNO"; echo "$1='$2'" >> "$ENTORNO"; }
fijar URL_PUBLICA "https://$DOMINIO"; fijar DATOS_DIR "$DATOS"; fijar HOST 127.0.0.1; fijar PORT 3000
chown montlac:montlac "$ENTORNO"; chmod 600 "$ENTORNO"
install -m 755 "$APP/despliegue/montlac" /usr/local/bin/montlac

echo "== Servicio"
cat > /etc/systemd/system/montlac.service <<X
[Unit]
Description=Agentes de Montlac
After=network-online.target
Wants=network-online.target
[Service]
User=montlac
WorkingDirectory=$APP
ExecStart=/opt/node/bin/node --env-file=$ENTORNO src/servidor.js
Restart=always
RestartSec=3
TimeoutStopSec=30
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
ReadWritePaths=$DATOS
[Install]
WantedBy=multi-user.target
X
cat > /etc/systemd/system/montlac-copia.service <<X
[Unit]
Description=Copia diaria de la base de Montlac
[Service]
Type=oneshot
ExecStart=/usr/local/bin/montlac copia
X
cat > /etc/systemd/system/montlac-copia.timer <<X
[Unit]
Description=Copia diaria de la base de Montlac
[Timer]
OnCalendar=*-*-* 08:00:00 UTC
Persistent=true
[Install]
WantedBy=timers.target
X

echo "== Web segura y cortafuegos"
if [ -f /etc/caddy/Caddyfile ] && ! grep -q "Agentes de Montlac" /etc/caddy/Caddyfile; then cp /etc/caddy/Caddyfile /etc/caddy/Caddyfile.original; fi
cat > /etc/caddy/Caddyfile <<X
# Agentes de Montlac
$DOMINIO {
	encode gzip
	header Strict-Transport-Security "max-age=31536000"
	reverse_proxy 127.0.0.1:3000
}
X
caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1 || { echo "Caddyfile no válido"; exit 1; }
ufw allow 22/tcp >/dev/null; ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null; ufw --force enable >/dev/null

systemctl daemon-reload
systemctl enable -q montlac caddy montlac-copia.timer
systemctl start montlac-copia.timer
systemctl restart montlac caddy
for _ in $(seq 20); do curl -fs http://127.0.0.1:3000/salud >/dev/null && break; sleep 1; done
curl -fsS http://127.0.0.1:3000/salud >/dev/null || { echo "El servicio no arrancó. Revisa: montlac registro"; exit 1; }
echo; echo "Instalación completa. Falta poner las claves: montlac configurar"
