import {
  FrameworkParser,
  ParseResult,
  EditOperation,
  Framework,
} from "../types";
import { hasDependency, hasFile } from "../utils";

export class NextJsParser implements FrameworkParser {
  name: Framework = "nextjs";

  async detect(rootPath: string): Promise<boolean> {
    // Check for next dependency
    const hasNextDep = await hasDependency(rootPath, "next");
    if (hasNextDep) return true;

    // Check for config files
    const hasConfigJs = await hasFile(rootPath, "next.config.js");
    const hasConfigMjs = await hasFile(rootPath, "next.config.mjs");
    const hasConfigTs = await hasFile(rootPath, "next.config.ts");

    return hasConfigJs || hasConfigMjs || hasConfigTs;
  }

  async parse(rootPath: string, entryFile?: string): Promise<ParseResult> {
    console.log(`Parsing Next.js project at ${rootPath}`);
    // Next.js parsing would involve looking at app/ or pages/ directory structure
    // as well as component ASTs.

    return {
      framework: "nextjs",
      entryFile,
      filesProcessed: [],
      tree: null,
    };
  }

  async applyEdit(rootPath: string, operation: EditOperation): Promise<void> {
    console.log(`Applying edit to Next.js project at ${rootPath}`, operation);
  }
}
