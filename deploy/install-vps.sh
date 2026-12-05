#!/usr/bin/env bash
# =====================================================================
#  Installation de Salle de Jeux sur un VPS Ubuntu ou Debian (Infomaniak…).
#  Installe Node.js, le site, le HTTPS (Caddy), le pare-feu, le démarrage
#  automatique, et la commande « maj-site » pour les mises à jour.
#  Relançable sans risque : ce qui est déjà fait n'est pas refait.
#  Lancer avec :  sudo bash install-vps.sh
# =====================================================================
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Lancez avec : sudo bash $0"; exit 1; }

APP=/opt/salle-de-jeux; DATA=/var/lib/salle-de-jeux; ENVF=/etc/salle-de-jeux.env
KEY=/root/.ssh/salle_deploy; SVC=salle-de-jeux
export DEBIAN_FRONTEND=noninteractive

echo "== 1/8 Mises à jour du système"
apt-get update -q
apt-get upgrade -yq
apt-get install -yq curl git ufw gnupg ca-certificates debian-keyring debian-archive-keyring apt-transport-https unattended-upgrades

echo "== 2/8 Node.js 22"
if ! node -v 2>/dev/null | grep -q '^v2[2-9]'; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -yq nodejs
fi
node -v

echo "== 3/8 Caddy (HTTPS automatique)"
if ! command -v caddy >/dev/null; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -q && apt-get install -yq caddy
fi

echo "== 4/8 Code du site depuis GitHub"
id salle >/dev/null 2>&1 || useradd --system --home "$APP" --shell /usr/sbin/nologin salle
if [ ! -d "$APP/.git" ]; then
  read -rp "Dépôt GitHub du SITE (ex. Mathzoff/salle-de-jeux) : " REPO
  mkdir -p /root/.ssh; [ -f "$KEY" ] || ssh-keygen -t ed25519 -f "$KEY" -N "" -C "vps-salle-de-jeux" -q
  ssh-keyscan -t ed25519 github.com >> /root/.ssh/known_hosts 2>/dev/null
  echo; echo "Ajoutez cette clé sur GitHub : dépôt $REPO > Settings > Deploy keys > Add deploy key"
  echo "(titre : VPS, NE cochez PAS « Allow write access »)"; echo; cat "$KEY.pub"; echo
  read -rp "Appuyez sur Entrée une fois la clé ajoutée… " _
  GIT_SSH_COMMAND="ssh -i $KEY" git clone "git@github.com:$REPO.git" "$APP"
  git -C "$APP" config core.sshCommand "ssh -i $KEY"
fi
git config --global --add safe.directory "$APP"
(cd "$APP" && npm install --omit=dev --no-audit --no-fund)
mkdir -p "$DATA"; chown -R salle: "$APP" "$DATA"

echo "== 5/8 Réglages (fichier $ENVF)"
if [ ! -f "$ENVF" ]; then
  read -rp "Pseudo(s) admin, séparés par des virgules [Mathzoff] : " ADM; ADM=${ADM:-Mathzoff}
  echo "Sauvegarde GitHub (recommandé, copie hors du VPS). Laissez vide pour ne pas l'activer."
  read -rp "  Dépôt de SAUVEGARDE (ex. Mathzoff/salle-de-jeux-sauvegarde) : " BREPO
  BTOK=""; [ -n "$BREPO" ] && { read -rsp "  Jeton GitHub (invisible quand vous tapez) : " BTOK; echo; }
  umask 077
  cat > "$ENVF" <<EOF
NODE_ENV=production
PORT=3000
DATA_DIR=$DATA
ADMINS=$ADM
BACKUP_GITHUB_REPO=$BREPO
BACKUP_GITHUB_TOKEN=$BTOK
BACKUP_INTERVAL=3600
EOF
  chmod 600 "$ENVF"
fi

echo "== 6/8 Démarrage automatique"
cat > /etc/systemd/system/$SVC.service <<EOF
[Unit]
Description=Salle de Jeux
After=network-online.target
Wants=network-online.target

[Service]
User=salle
WorkingDirectory=$APP
EnvironmentFile=$ENVF
ExecStart=/usr/bin/node boot.js
Restart=always
RestartSec=3
TimeoutStopSec=20

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable $SVC >/dev/null
systemctl restart $SVC

echo "== 7/8 Adresse du site et HTTPS"
if [ ! -f /etc/caddy/.salle ]; then
  IP=$(hostname -I | tr ' ' '\n' | grep -E '^[0-9]+(\.[0-9]+){3}$' | grep -vE '^(10|127|192\.168|172\.(1[6-9]|2[0-9]|3[01]))\.' | head -1)
  echo "Avec un nom de domaine, faites d'abord pointer son enregistrement A vers $IP."
  read -rp "Nom de domaine (ex. salledejeux.fr), ou vide pour ${IP//./-}.sslip.io : " DOMAIN
  DOMAIN=${DOMAIN:-${IP//./-}.sslip.io}
  cat > /etc/caddy/Caddyfile <<EOF
$DOMAIN {
	encode zstd gzip
	reverse_proxy 127.0.0.1:3000
}
EOF
  echo "$DOMAIN" > /etc/caddy/.salle
fi
systemctl reload caddy || systemctl restart caddy

echo "== 8/8 Pare-feu et commande de mise à jour"
ufw allow OpenSSH >/dev/null; ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null
ufw --force enable >/dev/null
cat > /usr/local/bin/maj-site <<EOF
#!/usr/bin/env bash
# Met le site à jour depuis GitHub puis le redémarre.
set -e
cd $APP
git pull --ff-only
npm install --omit=dev --no-audit --no-fund
chown -R salle: $APP
systemctl restart $SVC
sleep 2; systemctl is-active $SVC && echo "Site à jour et relancé."
EOF
chmod 755 /usr/local/bin/maj-site

sleep 3
echo
if systemctl is-active --quiet $SVC; then echo "✅ Le site tourne : https://$(cat /etc/caddy/.salle)"
else echo "❌ Le site ne démarre pas. Voir : journalctl -u $SVC -n 50"; fi
echo "Mises à jour du site : sudo maj-site   ·   Journaux : journalctl -u $SVC -f"
