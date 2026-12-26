#!/bin/bash
# aspetta l'APK del LAB compilato da GitHub, lo firma QUI (chiave in /home/claude/firma, mai nel repository) e lo manda nella Release "app-lab"
set -e; R=https://github.com/kenzobengy/SPOS.git; F=/home/claude/firma; O=$(git -C "$(dirname "$0")" remote get-url origin)
SHA=${1:-$(git -C "$(dirname "$0")" rev-parse HEAD)}; W=$(mktemp -d)
for i in $(seq 1 50); do
  rm -rf $W/a; git clone -q --depth 1 -b apk-lab-da-firmare "$O" $W/a 2>/dev/null && [ "$(cat $W/a/commit.txt)" = "$SHA" ] && break; [ $i = 50 ] && { echo "APK non arrivato"; exit 1; }; sleep 10
done
V=$(cat $W/a/versione.txt); N=SuperPeppe_LAB_v$V.apk; mkdir -p $W/b/.github/workflows
java -jar $W/a/apksigner.jar sign --ks $F/superpeppe.p12 --ks-type PKCS12 --ks-key-alias superpeppe --ks-pass file:$F/password.txt --out $W/b/$N $W/a/lab.apk 2>&1 | grep -v JAVA_TOOL || true
java -jar $W/a/apksigner.jar verify --print-certs $W/b/$N 2>/dev/null | grep SHA-256
echo "{\"v\":$V,\"file\":\"$N\",\"size\":$(stat -c %s $W/b/$N)}" > $W/b/lab.json; cat $W/b/lab.json
cat > $W/b/.github/workflows/lab-release.yml <<'Y'
name: APK del LAB nella Release
on: { push: { branches: [apk-lab-firmato] } }
permissions: { contents: write }
jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - env: { GH_TOKEN: '${{ github.token }}' }
        run: |
          gh release create app-lab --prerelease --target main --title "Super Peppe LAB (Android)" --notes "Versione di prova: si aggiorna da sola quando esce una versione nuova" 2>/dev/null || true
          cp SuperPeppe_LAB_v*.apk SuperPeppe_LAB.apk
          gh release upload app-lab SuperPeppe_LAB_v*.apk SuperPeppe_LAB.apk --clobber
          gh release upload app-lab lab.json --clobber
Y
cp $W/b/$N /tmp/; cd $W/b; git init -q -b apk-lab-firmato; git config user.name Claude; git config user.email noreply@anthropic.com; git add -A; git commit -qm "LAB v$V firmato"; git push -qf "$O" apk-lab-firmato
echo "inviato $N"
