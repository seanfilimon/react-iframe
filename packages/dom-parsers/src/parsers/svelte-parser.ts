import {
  FrameworkParser,
  ParseResult,
  EditOperation,
  Framework,
} from "../types";
import { hasDependency, hasFile } from "../utils";

export class SvelteParser implements FrameworkParser {
  name: Framework = "svelte";

  async detect(rootPath: string): Promise<boolean> {
    // Check for svelte dependency
    const hasSvelte = await hasDependency(rootPath, "svelte");
    if (hasSvelte) return true;

    // Check for svelte config file
    const hasConfig = await hasFile(rootPath, "svelte.config.js");

    return hasConfig;
  }

  async parse(rootPath: string, entryFile?: string): Promise<ParseResult> {
    console.log(`Parsing Svelte project at ${rootPath}`);

    return {
      framework: "svelte",
      entryFile,
      filesProcessed: [],
      tree: null,
    };
  }

  async applyEdit(rootPath: string, operation: EditOperation): Promise<void> {
    console.log(`Applying edit to Svelte project at ${rootPath}`, operation);
  }
}
