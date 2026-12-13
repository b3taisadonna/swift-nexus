#!/usr/bin/env bash
# SecureVPN Pro - WireGuard server setup for a fresh Debian or Ubuntu server.
#
# Usage:
#   sudo bash wg-server-setup.sh          # first client, named "phone"
#   sudo bash wg-server-setup.sh laptop   # another client
#
# The script prints the text for "Add WireGuard config" in the app.
# It is safe to run again: an existing client keeps its keys and IP address.
set -euo pipefail

CLIENT_NAME="${1:-phone}"
WG_DIR="/etc/wireguard"
WG_IF="wg0"
LISTEN_PORT="51820"
NET_PREFIX="10.66.0"
DNS_SERVERS="1.1.1.1, 1.0.0.1"

log() {
  printf '\n== %s\n' "$*"
}

die() {
  printf 'ERROR: %s\n' "$*" >&2
  exit 1
}

if [ "$(id -u)" -ne 0 ]; then
  die "Start the script with sudo."
fi

if ! [[ "$CLIENT_NAME" =~ ^[A-Za-z0-9_-]+$ ]]; then
  die "Use only letters, numbers, - and _ in the client name."
fi

log "Check the needed programs"
MISSING=""
for program in wg wg-quick ip curl qrencode; do
  command -v "$program" >/dev/null 2>&1 || MISSING="$MISSING $program"
done
if [ -n "$MISSING" ]; then
  log "Install WireGuard"
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -q
  apt-get install -y -q wireguard wireguard-tools iptables curl qrencode
fi

log "Create the keys of the server"
mkdir -p "$WG_DIR/clients"
chmod 700 "$WG_DIR"
chmod 700 "$WG_DIR/clients"
if [ ! -f "$WG_DIR/server_private.key" ]; then
  umask 077
  wg genkey > "$WG_DIR/server_private.key"
  wg pubkey < "$WG_DIR/server_private.key" > "$WG_DIR/server_public.key"
fi
chmod 600 "$WG_DIR/server_private.key"
SERVER_PRIVATE_KEY="$(cat "$WG_DIR/server_private.key")"
SERVER_PUBLIC_KEY="$(cat "$WG_DIR/server_public.key")"

detect_interface() {
  ip -4 route show default | awk '{print $5; exit}'
}

detect_public_ip() {
  curl -4 -fsS --max-time 8 https://ifconfig.me 2>/dev/null \
    || curl -4 -fsS --max-time 8 https://api.ipify.org 2>/dev/null \
    || true
}

log "Create the server config"
if [ ! -f "$WG_DIR/$WG_IF.conf" ]; then
  OUT_IF="$(detect_interface)"
  [ -n "$OUT_IF" ] || die "Cannot find the network interface of this server."
  umask 077
  cat > "$WG_DIR/$WG_IF.conf" <<EOF
[Interface]
Address = $NET_PREFIX.1/24
ListenPort = $LISTEN_PORT
PrivateKey = $SERVER_PRIVATE_KEY
PostUp = iptables -A FORWARD -i %i -j ACCEPT; iptables -A FORWARD -o %i -j ACCEPT; iptables -t nat -A POSTROUTING -o $OUT_IF -j MASQUERADE
PostDown = iptables -D FORWARD -i %i -j ACCEPT; iptables -D FORWARD -o %i -j ACCEPT; iptables -t nat -D POSTROUTING -o $OUT_IF -j MASQUERADE
EOF
  chmod 600 "$WG_DIR/$WG_IF.conf"
  log "Allow IP forwarding"
  printf 'net.ipv4.ip_forward=1\n' > /etc/sysctl.d/99-wireguard.conf
  sysctl --system >/dev/null
  log "Open the UDP port in the firewall"
  if command -v ufw >/dev/null 2>&1 && ufw status 2>/dev/null | grep -q "Status: active"; then
    ufw allow "$LISTEN_PORT"/udp >/dev/null
  fi
elif ! grep -q "^Address = $NET_PREFIX.1/24" "$WG_DIR/$WG_IF.conf"; then
  die "The file $WG_DIR/$WG_IF.conf exists but does not look like this setup. Please check it by hand."
fi

CLIENT_CONF="$WG_DIR/clients/$CLIENT_NAME.conf"

log "Create the client '$CLIENT_NAME'"
if [ -f "$CLIENT_CONF" ]; then
  echo "The client already exists. The config is printed again."
else
  umask 077
  CLIENT_PRIVATE_KEY="$(wg genkey)"
  CLIENT_PUBLIC_KEY="$(printf '%s' "$CLIENT_PRIVATE_KEY" | wg pubkey)"

  # Take the first free address from .2 to .254.
  USED="$(grep -h '^AllowedIPs' "$WG_DIR/$WG_IF.conf" | sed -E "s#.*$NET_PREFIX\.([0-9]+)/32.*#\1#" | sort -n | tr '\n' ' ')"
  CLIENT_IP=""
  for number in $(seq 2 254); do
    case " $USED " in
      *" $number "*) ;;
      *) CLIENT_IP="$NET_PREFIX.$number"; break ;;
    esac
  done
  [ -n "$CLIENT_IP" ] || die "No free address left in $NET_PREFIX.0/24."

  cat >> "$WG_DIR/$WG_IF.conf" <<EOF

[Peer]
# $CLIENT_NAME
PublicKey = $CLIENT_PUBLIC_KEY
AllowedIPs = $CLIENT_IP/32
EOF

  PUBLIC_IP="$(detect_public_ip)"
  [ -n "$PUBLIC_IP" ] || die "Cannot find the public IP of this server. Use the IP your hoster shows you."

  cat > "$CLIENT_CONF" <<EOF
[Interface]
PrivateKey = $CLIENT_PRIVATE_KEY
Address = $CLIENT_IP/32
DNS = $DNS_SERVERS

[Peer]
PublicKey = $SERVER_PUBLIC_KEY
Endpoint = $PUBLIC_IP:$LISTEN_PORT
AllowedIPs = 0.0.0.0/0
PersistentKeepalive = 25
EOF
  chmod 600 "$CLIENT_CONF"

  log "Start the tunnel"
  if systemctl is-active --quiet "wg-quick@$WG_IF"; then
    systemctl restart "wg-quick@$WG_IF"
  else
    systemctl enable --now "wg-quick@$WG_IF"
  fi
fi

log "Check the tunnel"
sleep 1
wg show "$WG_IF" || true

log "Config for the app 'SecureVPN Pro'"
echo "Copy everything between the two lines into Add WireGuard config:"
echo "----------- cut here -----------"
cat "$CLIENT_CONF"
echo "------------ end --------------"
echo
echo "Saved on the server: $CLIENT_CONF"
echo "You can show the config again with: sudo cat $CLIENT_CONF"
if command -v qrencode >/dev/null 2>&1; then
  echo "A QR code for the WireGuard app follows:"
  qrencode -t ansiutf8 < "$CLIENT_CONF"
fi
