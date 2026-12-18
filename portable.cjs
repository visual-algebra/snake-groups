// Generate the single-file edition from the same sources used by index.html.
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname,name),'utf8');
const scripts = [];
const html = read('index.html')
  .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, file) => '<style>\n'+read(file)+'</style>')
  .replace(/^[ \t]*<script defer src="([^"]+)"><\/script>\r?\n/gm, (_, file) => {
    scripts.push('<script>\n'+read(file)+'</script>');
    return '';
  })
  .replace('</body>', () => scripts.join('\n')+'\n</body>');
const dir = path.join(__dirname,'dist');
fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(path.join(dir,'Snakes and ouroboroi.html'),html);
