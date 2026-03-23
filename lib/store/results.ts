import fs from "node:fs";
import path from "node:path";
import type { ClassificationResult } from "@/lib/schema/classification";

const DATA_DIR = process.env.DATA_DIR ?? "./data/classifications";

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export async function saveResult(result: ClassificationResult): Promise<void> {
  ensureDir();
  const filePath = path.join(DATA_DIR, `${result.id}.json`);
  fs.writeFileSync(filePath, JSON.stringify(result, null, 2), "utf-8");
}

export async function getResultById(
  id: string
): Promise<ClassificationResult | null> {
  const filePath = path.join(DATA_DIR, `${id}.json`);
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, "utf-8");
  return JSON.parse(raw) as ClassificationResult;
}

export async function listResults(options?: {
  limit?: number;
}): Promise<ClassificationResult[]> {
  ensureDir();
  const files = fs
    .readdirSync(DATA_DIR)
    .filter((f) => f.endsWith(".json"))
    .map((f) => {
      const filePath = path.join(DATA_DIR, f);
      const stat = fs.statSync(filePath);
      return { filePath, mtime: stat.mtimeMs };
    })
    .sort((a, b) => b.mtime - a.mtime)
    .slice(0, options?.limit ?? 50);

  return files.map((f) => {
    const raw = fs.readFileSync(f.filePath, "utf-8");
    return JSON.parse(raw) as ClassificationResult;
  });
}
