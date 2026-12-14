import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR || "./data/uploads");
const MAX_BYTES = 10 * 1024 * 1024;
const NAME = /^[a-z0-9-]+\.(webp|pdf)$/;

export class UploadError extends Error {}
type Area = "public" | "private";

async function store(area: Area, ext: string, data: Buffer) {
  const name = `${Date.now().toString(36)}-${randomBytes(12).toString("hex")}.${ext}`;
  await mkdir(path.join(ROOT, area), { recursive: true });
  await writeFile(path.join(ROOT, area, name), data);
  return name;
}

// Images are decoded and re-encoded, which rejects disguised files and strips location data.
async function toWebp(file: File, size: number) {
  if (file.size > MAX_BYTES) throw new UploadError(`${file.name} is larger than 10 MB.`);
  try {
    return await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 80_000_000 })
      .rotate()
      .resize({ width: size, height: size, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 86 })
      .toBuffer();
  } catch {
    throw new UploadError(`${file.name} is not an image we can read. Use JPG, PNG or WebP.`);
  }
}

export const savePublicImage = async (file: File) => `/media/${await store("public", "webp", await toWebp(file, 2000))}`;

export async function saveCustomerFile(file: File) {
  if (file.size > MAX_BYTES) throw new UploadError(`${file.name} is larger than 10 MB.`);
  const head = Buffer.from(await file.slice(0, 5).arrayBuffer()).toString("latin1");
  if (head === "%PDF-") return store("private", "pdf", Buffer.from(await file.arrayBuffer()));
  return store("private", "webp", await toWebp(file, 2400));
}

export async function readStored(area: Area, name: string) {
  if (!NAME.test(name)) return null;
  try {
    return { data: await readFile(path.join(ROOT, area, name)), type: name.endsWith(".pdf") ? "application/pdf" : "image/webp" };
  } catch {
    return null;
  }
}

export async function deletePublicImage(url: string) {
  const name = url.replace(/^\/media\//, "");
  if (url.startsWith("/media/") && NAME.test(name)) await unlink(path.join(ROOT, "public", name)).catch(() => {});
}

export const filesFrom = (form: FormData, key: string) => form.getAll(key).filter((f): f is File => f instanceof File && f.size > 0);
