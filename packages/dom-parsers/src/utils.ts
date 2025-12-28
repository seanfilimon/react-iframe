import { access, readFile } from 'fs/promises';
import * as path from 'path';

/**
 * Checks if a specific file exists in the given directory.
 * @param rootPath The root directory to check in
 * @param fileName The name of the file (can include subpaths)
 */
export async function hasFile(rootPath: string, fileName: string): Promise<boolean> {
  try {
    await access(path.join(rootPath, fileName));
    return true;
  } catch {
    return false;
  }
}

/**
 * Reads and parses the package.json file from the given directory.
 * Returns null if the file doesn't exist or is invalid JSON.
 */
export async function readPackageJson(rootPath: string): Promise<any | null> {
  try {
    const content = await readFile(path.join(rootPath, 'package.json'), 'utf-8');
    return JSON.parse(content);
  } catch {
    return null;
  }
}

/**
 * Checks if a specific dependency (dependency or devDependency) is present in package.json.
 */
export async function hasDependency(rootPath: string, depName: string): Promise<boolean> {
  const pkg = await readPackageJson(rootPath);
  if (!pkg) return false;

  const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };
  return !!allDeps[depName];
}

/**
 * Checks if any of the provided dependencies are present in package.json.
 */
export async function hasAnyDependency(rootPath: string, depNames: string[]): Promise<boolean> {
  const pkg = await readPackageJson(rootPath);
  if (!pkg) return false;

  const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };
  return depNames.some(name => !!allDeps[name]);
}
