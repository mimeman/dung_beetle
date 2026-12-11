cd "$(dirname "$0")" && npx esbuild game.js --bundle --minify --format=iife --outfile=bundle.js --log-level=warning && python3 -c "
s=open('index.src.html').read();b=open('bundle.js').read().replace('</script','<\\\\/script')
open('쇠똥구리_재미검증.html','w').write(s.replace('/*BUNDLE*/',b))"
