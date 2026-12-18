// Produce cached web sizes only. Original uploads remain the publishing source.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {execFileSync} = require('node:child_process');

module.exports = function preparePhotos(listings, copies) {
  const sizes = {};
  const dir = 'properties/photos';
  fs.mkdirSync(dir, {recursive:true});
  const jobs = new Map();
  for (const listing of listings) {
    const gallery = listing.gallery || [];
    for (const src of [listing.image, ...gallery]) {
      const file = copies[src] || src;
      if (typeof file !== 'string' || !/^[\w .()/-]+\.(jpe?g|png|webp)$/i.test(file)
          || path.isAbsolute(file) || file.split('/').includes('..') || !fs.existsSync(file)) continue;
      const bytes = fs.statSync(file).size;
      if (bytes < 32000 || (!gallery.length && bytes < 240000)) continue;
      jobs.set(file, {thumb: Boolean(gallery.length || jobs.get(file)?.thumb), large: bytes >= 240000});
    }
  }
  for (const [file, job] of jobs) {
    const hash = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0,20);
    const entry = {};
    for (const [kind, width, quality] of [['thumb',256,80],['large',1600,85]]) {
      if (!job[kind]) continue;
      const dest = dir + '/' + hash + '-' + width + '.jpg';
      if (!fs.existsSync(dest)) {
        try {
          execFileSync('convert', [path.resolve(file)+'[0]', '-auto-orient', '-resize', width+'x'+width+'>',
            '-colorspace', 'sRGB', '-strip', '-quality', String(quality), '-interlace', 'Plane', dest],
            {timeout:20000, env:{...process.env,MAGICK_THREAD_LIMIT:'2'}});
        } catch (err) {
          fs.rmSync(dest,{force:true});
          console.warn('Keeping original photo:',file,err.code || err.status);
          continue;
        }
      }
      if (fs.statSync(dest).size < fs.statSync(file).size) entry[kind] = '/' + dest;
    }
    if (entry.thumb || entry.large) sizes[file] = entry;
  }
  return sizes;
};
