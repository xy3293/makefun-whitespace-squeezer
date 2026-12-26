const fs = require('node:fs');

function squeeze(inp: Buffer): Uint8Array {
  const len = inp.length;
  const out = Buffer.allocUnsafe(len);
  const src = new Uint8Array(inp.buffer, inp.byteOffset, len);
  const dst = new Uint8Array(out.buffer, out.byteOffset, len);

  let i = 0;
  while (i < len && (src[i] === 32 || src[i] === 9)) i++;
  let copyStart = i;
  let outPos = 0;

  while (i < len) {
    while (i < len && src[i] > 32) i++;
    if (i >= len) break;

    const b = src[i];
    if (b === 32) {
      const nextIdx = i + 1;
      if (nextIdx < len) {
        const nb = src[nextIdx];
        if (nb > 32 || (nb !== 32 && nb !== 9 && nb !== 10)) {
          i += 2;
          continue;
        }
      }
    } else if (b === 10) {
      i++;
      if (i < len && (src[i] === 32 || src[i] === 9)) {
        const n = i - copyStart;
        if (n < 64) {
          for (let k = copyStart; k < i; k++) dst[outPos++] = src[k];
        } else {
          dst.set(src.subarray(copyStart, i), outPos);
          outPos += n;
        }
        i++;
        while (i < len && (src[i] === 32 || src[i] === 9)) i++;
        copyStart = i;
      }
      continue;
    } else if (b !== 9) {
      i++;
      continue;
    }

    const n = i - copyStart;
    if (n > 0) {
      if (n < 64) {
        for (let k = copyStart; k < i; k++) dst[outPos++] = src[k];
      } else {
        dst.set(src.subarray(copyStart, i), outPos);
        outPos += n;
      }
    }
    i++;
    while (i < len && (src[i] === 32 || src[i] === 9)) i++;
    if (i < len && src[i] !== 10) {
      dst[outPos++] = 32;
      copyStart = i;
      i++;
    } else {
      copyStart = i;
    }
  }

  if (copyStart === 0 && outPos === 0) return inp;

  const rem = len - copyStart;
  if (rem > 0) {
    if (rem < 64) {
      for (let k = copyStart; k < len; k++) dst[outPos++] = src[k];
    } else {
      dst.set(src.subarray(copyStart, len), outPos);
      outPos += rem;
    }
  }
  return dst.subarray(0, outPos);
}

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const files = fs.readdirSync(inDir);
const inName =
  files.length === 1 ? files[0] : (files.find((f: string) => f.endsWith('.in')) ?? files[0]);
const outPath = `${outDir}/${inName.slice(0, -3)}.out`;
const inp = fs.readFileSync(`${inDir}/${inName}`);
fs.writeFileSync(outPath, inp.length === 0 ? inp : squeeze(inp));
