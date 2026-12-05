#!/bin/zsh
# Lean Lighthouse: home and configurator, mobile and desktop, one Chrome at a time, against the shared server.
SP=/private/tmp/claude-501/-Users-macbook16-Personal-Cyberpunk-Repo/25ad229c-eed8-41e8-956c-c73c4bfade48/scratchpad
export CHROME_PATH="/Users/macbook16/.cache/puppeteer/chrome/mac_arm-157.0.8103.78/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing"
LH=/Users/macbook16/.npm/_npx/8b4cb255bb85bc41/node_modules/.bin/lighthouse
mkdir -p $SP/lh
for page in index watch; do
  for ff in mobile desktop; do
    if [[ $ff == desktop ]]; then P="--preset=desktop"; else P=""; fi
    $LH "http://127.0.0.1:8140/samples/watch/$page.html" ${=P} --quiet --chrome-flags="--headless=new --use-mock-keychain --password-store=basic" \
      --only-categories=performance,accessibility,best-practices,seo --output=json --output-path=$SP/lh/$page-$ff.json > /dev/null 2>&1
    python3 -c "
import json; r=json.load(open('$SP/lh/$page-$ff.json')); c=r['categories']; a=r['audits']
print('$page $ff', ' '.join(k[:4]+'='+str(round(v['score']*100)) for k,v in c.items()), '| LCP', a['largest-contentful-paint']['displayValue'], '| CLS', a['cumulative-layout-shift']['displayValue'], '| TBT', a['total-blocking-time']['displayValue'])"
  done
done
